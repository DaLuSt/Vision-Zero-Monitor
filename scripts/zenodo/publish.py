"""Publish the data files of a release as a new version of one Zenodo dataset record.

The first run creates the record; later runs add a version to it, found by its title among the
token owner's own uploads. A version that is already published is left alone, so a run can be repeated
safely, and a draft left by a failed run is reused. A published record cannot be deleted, so
everything is checked on the draft before it is published.

Usage (ZENODO_TOKEN in the environment, scopes deposit:write and deposit:actions):
    python -m scripts.zenodo.publish --source DIR --tag vX.Y.Z --date YYYY-MM-DD [--draft-only | --build-only]
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

import requests

from .bundle import TITLE, Bundle, BundleError, build

BASE = "https://zenodo.org/api/"
SOFTWARE_CONCEPT = "23437733"
USER_AGENT = "VisionZeroMonitor-release/1.0 (+https://github.com/DaLuSt/Vision-Zero-Monitor)"
RETRY_STATUS = (429, 500, 502, 503, 504)
RETRY_WAITS = (5, 15, 30, 60)  # seconds
TAG = re.compile(r"^v(\d+)\.(\d+)\.(\d+)$")


class ZenodoError(Exception):
    pass


def _key(version: str) -> tuple[int, ...]:
    if not TAG.match("v" + version):
        raise ZenodoError(f"unexpected version {version!r} on Zenodo")
    return tuple(map(int, version.split(".")))


class Zenodo:
    def __init__(self, token: str, session: Any = None) -> None:
        self.http = session or requests.Session()
        self.headers = {"Authorization": f"Bearer {token}", "User-Agent": USER_AGENT}

    def call(self, method: str, url: str, expected: tuple[int, ...] = (200,), **kwargs: Any) -> Any:
        url = url if url.startswith("https://") else BASE + url
        if not url.startswith(BASE):  # links come from responses: never send the token anywhere else
            raise ZenodoError(f"refusing to call {url}")
        # Zenodo is sometimes briefly unavailable. Repeating a GET, PUT or DELETE is harmless; a POST
        # (create, new version, publish) may have worked in spite of the error, so it is never repeated
        # here. Running the workflow again sorts that out: it looks at what is on Zenodo first.
        waits = RETRY_WAITS if method != "POST" else ()
        for wait in (*waits, None):
            try:
                r = self.http.request(method, url, headers=self.headers, timeout=120, allow_redirects=False, **kwargs)
                problem = f"HTTP {r.status_code} {r.text[:500]}"
                if r.status_code in expected:
                    return r.json() if r.content else None
                if r.status_code not in RETRY_STATUS:
                    break
            except requests.RequestException as exc:
                problem = str(exc)
            if wait is not None:
                print(f"{method} {url}: {problem[:80]!r}; trying again in {wait} s", file=sys.stderr)
                time.sleep(wait)
        raise ZenodoError(f"{method} {url}: {problem}")

    def own_records(self) -> list[dict[str, Any]]:
        found: list[dict[str, Any]] = []
        for page in range(1, 51):
            batch = self.call("GET", "deposit/depositions",
                              params={"all_versions": "true", "size": 100, "page": page})
            found += batch
            if len(batch) < 100:
                break
        return [d for d in found if d["metadata"].get("title") == TITLE
                and d["metadata"].get("upload_type") == "dataset"]


def publish(api: Zenodo, bundle: Bundle, draft_only: bool = False) -> dict[str, Any]:
    version = bundle.metadata["version"]
    records = api.own_records()
    published = [d for d in records if d["submitted"]]
    drafts = [d for d in records if not d["submitted"]]
    for d in published:
        if d["metadata"].get("version") == version:
            print(f"Version {version} is already on Zenodo: {d['doi']}")
            return d
    if published:
        latest = max(published, key=lambda d: _key(d["metadata"]["version"]))
        if _key(version) < _key(latest["metadata"]["version"]):
            raise ZenodoError(f"Zenodo already has the newer version {latest['metadata']['version']}")
        if len({d["conceptrecid"] for d in published}) > 1:
            raise ZenodoError("more than one published dataset record has this title; merge or rename one first")
        made = api.call("POST", f"deposit/depositions/{latest['id']}/actions/newversion", (200, 201))
        draft = api.call("GET", made["links"]["latest_draft"])
    elif drafts:
        draft = api.call("GET", f"deposit/depositions/{drafts[0]['id']}")
    else:
        draft = api.call("POST", "deposit/depositions", (201,), json={"metadata": bundle.metadata})
    if draft["submitted"]:
        raise ZenodoError(f"expected a draft, but {draft['id']} is published")

    url = f"deposit/depositions/{draft['id']}"
    for old in draft.get("files", []):
        api.call("DELETE", f"{url}/files/{old['id']}", (204, 404))  # 404: already gone
    api.call("PUT", url, json={"metadata": bundle.metadata})
    sums = {}
    for path in (bundle.archive, bundle.readme):
        content = path.read_bytes()
        sums[path.name] = hashlib.md5(content).hexdigest()  # Zenodo's own checksum type
        api.call("PUT", f"{draft['links']['bucket']}/{path.name}", (200, 201), data=content)

    check = api.call("GET", url)
    stored = {f["filename"]: f["checksum"].removeprefix("md5:") for f in check["files"]}
    if stored != sums:
        raise ZenodoError(f"files on the draft differ from ours: {stored} instead of {sums}")
    for field in ("title", "upload_type", "version", "license", "publication_date"):
        if check["metadata"].get(field) != bundle.metadata[field]:
            raise ZenodoError(f"{field} on the draft is {check['metadata'].get(field)!r}, not {bundle.metadata[field]!r}")
    if draft_only:
        print(f"Draft {draft['id']} is ready and checked; not published")
        return check
    done = api.call("POST", f"{url}/actions/publish", (202,))
    print(f"Published version {version}: {done['doi']}")
    return done


def software_doi(version: str, attempts: int = 10, wait: float = 30) -> str:
    """DOI of this release's software record. Zenodo makes it some time after the GitHub release."""
    for attempt in range(attempts):
        if attempt:
            time.sleep(wait)
        try:
            r = requests.get(f"{BASE}records", timeout=60, headers={"User-Agent": USER_AGENT}, params={
                "q": f"conceptrecid:{SOFTWARE_CONCEPT}", "all_versions": "true", "size": 25, "sort": "mostrecent"})
            r.raise_for_status()
            for hit in r.json()["hits"]["hits"]:
                if hit["metadata"].get("version") == f"v{version}":
                    return hit["doi"]
        except requests.RequestException as exc:
            print(f"Zenodo search failed: {exc}", file=sys.stderr)
    raise ZenodoError(f"no software record of v{version} on Zenodo yet; run this again later")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", type=Path, required=True, help="checkout of the release tag")
    ap.add_argument("--tag", required=True)
    ap.add_argument("--date", required=True, help="day the release was published")
    ap.add_argument("--out", type=Path, help="keep the files here")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--draft-only", action="store_true", help="prepare and check the draft, do not publish it")
    mode.add_argument("--build-only", action="store_true", help="only make the files")
    args = ap.parse_args(argv)
    try:
        if not TAG.match(args.tag):
            raise ZenodoError(f"{args.tag!r} is not a release tag vX.Y.Z")
        version = args.tag[1:]
        token = os.environ.get("ZENODO_TOKEN", "").strip()
        if not token and not args.build_only:
            raise ZenodoError("ZENODO_TOKEN is not set")
        out = args.out or Path(tempfile.mkdtemp())
        bundle = build(args.source, version, args.date, software_doi(version), out)
        print(f"Made {bundle.archive.name} ({bundle.archive.stat().st_size:,} bytes)")
        if not args.build_only:
            publish(Zenodo(token), bundle, args.draft_only)
    except (BundleError, ZenodoError, requests.RequestException) as exc:
        print(f"ERROR {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
