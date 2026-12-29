"""Check every quote in data/curated/commitments.json against the official document.

Downloads each source document, extracts its text and confirms that the quote occurs
in it word for word: the same characters in the same order, ignoring all whitespace (PDF text
extraction both inserts spaces inside words and drops them between words), quote-mark style and
line-break hyphenation.
Official translations of quotes in other languages are checked the same way against the
issuer's own translated document; translations made for this site are labelled and not checked.
Run this before changing the curated file and record the date in "reviewed_at".

Some official sites refuse automated requests from GitHub's servers, where the monthly check
runs. For such a source, a hand check recorded in data/curated/manual_source_checks.json
stands in for the download for MANUAL_CHECK_DAYS: the quote is reported as MANUAL and does not
fail the run. It applies only when the source cannot be fetched; a fetched document that lacks
the quote always fails. A site that answers a PDF address with a web page (a maintenance notice,
for example) counts as not fetched: that says nothing about the quote.

Usage:
    python -m scripts.commitments.verify_sources [--cache DIR]

Needs network access and `pdftotext` (poppler-utils) for PDF documents. Not part of CI:
the documents are fetched from external sites that may rate-limit automated access.
Exit status 0 when every quote was found, 1 otherwise.
"""

from __future__ import annotations

import argparse
import hashlib
import html
import re
import ssl
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

from .build import CURATED

MANUAL_CHECKS = CURATED.parent / "manual_source_checks.json"
MANUAL_CHECK_DAYS = 92

UA = "Mozilla/5.0 (compatible; VisionZeroMonitor-verify/1.0; +https://github.com/DaLuSt/Vision-Zero-Monitor)"
CELEX_URL = re.compile(r"uri=CELEX:([0-9A-Z()]+)")
OP_PUBLICATION = re.compile(r"op\.europa\.eu/.+/publication/([0-9a-f-]{36})")
UNDOCS = re.compile(r"undocs\.org/(.+)$")
# Public intermediate certificates that some official sites fail to send (see the file headers).
# They are added to the default trust store to complete the chain; verification stays on.
EXTRA_CERTS = sorted((Path(__file__).parent / "certs").glob("*.pem"))


def _ssl_context() -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    for cert in EXTRA_CERTS:
        ctx.load_verify_locations(cafile=str(cert))
    return ctx


SSL_CONTEXT = _ssl_context()


def _get(url: str, accept: str = "*/*") -> tuple[int, bytes, str]:
    req = urllib.request.Request(url, headers={"Accept": accept, "Accept-Language": "eng", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=90, context=SSL_CONTEXT) as r:  # noqa: S310 (fixed, reviewed URLs)
            return r.status, r.read(), r.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers.get("Content-Type", "")


def _cellar(resource: str) -> bytes:
    """Fetch an EU document from the Publications Office (Cellar) by content negotiation."""
    for accept in ("application/xhtml+xml", "application/pdf"):
        status, body, ctype = _get(resource, accept)
        if status == 200:
            return body
        if status == 300:  # several files (e.g. act and annexes): fetch them all
            items = re.findall(rb'href="(http://publications\.europa\.eu/resource/cellar/[^"]+)"', body)
            return b"\n".join(_get(i.decode())[1] for i in items)
    raise RuntimeError(f"No HTML or PDF manifestation for {resource}")


def fetch(url: str) -> bytes:
    if m := CELEX_URL.search(url):
        return _cellar(f"http://publications.europa.eu/resource/celex/{m.group(1)}")
    if m := OP_PUBLICATION.search(url):
        return _cellar(f"http://publications.europa.eu/resource/cellar/{m.group(1)}")
    if m := UNDOCS.search(url):
        url = f"https://documents.un.org/api/symbol/access?s={m.group(1)}&l=en&t=pdf"
    status, body, _ = _get(url)
    if status != 200:
        raise RuntimeError(f"HTTP {status} for {url}")
    if urlsplit(url).path.lower().endswith(".pdf") and not _is_pdf(body):
        raise RuntimeError(f"a web page instead of the PDF (site in maintenance, or document moved) for {url}")
    return body


def _is_pdf(body: bytes) -> bool:
    return b"%PDF-" in body[:1024]


def to_text(body: bytes) -> str:
    if _is_pdf(body):
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(body)
            f.flush()
            return subprocess.run(["pdftotext", f.name, "-"], capture_output=True, check=True, text=True).stdout
    text = body.decode("utf-8", "replace")
    text = re.sub(r"(?is)<(script|style).*?</\1>", " ", text)
    return html.unescape(re.sub(r"(?s)<[^>]+>", " ", text))


def normalise(text: str) -> str:
    text = text.replace("­", "")  # soft hyphens
    text = re.sub(r"(\w)-\s*\n\s*(\w)", r"\1\2", text)  # words split across lines
    text = re.sub(r"[“”„\"]", '"', text)
    text = re.sub(r"[‘’']", "'", text)
    text = re.sub(r"[–—]", "-", text)
    # All whitespace (incl. thin and no-break spaces) is dropped, so "Trafikv erket", "nyttetappmål" and
    # "50 %" match their quotes; every other character must still match in order.
    return re.sub(r"[\s\u2009\u202f\u00a0]+", "", text).lower()


def recent_manual_check(url: str, checks: list[dict], today: date) -> dict | None:
    """The newest hand check of this URL if it is at most MANUAL_CHECK_DAYS old (and not in the future)."""
    dated = [(date.fromisoformat(c["checked_on"]), c) for c in checks if c["url"] == url]
    valid = [(d, c) for d, c in dated if 0 <= (today - d).days <= MANUAL_CHECK_DAYS]
    return max(valid, key=lambda x: x[0])[1] if valid else None


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cache", type=Path, help="Keep downloaded documents in this directory")
    args = parser.parse_args(argv)
    import json

    doc = json.loads(CURATED.read_text(encoding="utf-8"))
    manual = json.loads(MANUAL_CHECKS.read_text(encoding="utf-8"))["checks"] if MANUAL_CHECKS.exists() else []
    today = date.today()
    texts: dict[str, str] = {}
    failures = 0
    by_hand = 0
    checks = []
    for c in doc["commitments"]:
        for s in c["sources"]:
            checks.append((c["id"], s["reference"], s["location"], s["url"], s["quote"]))
            tr = s.get("translation")
            if tr and tr["kind"] == "official":
                checks.append((c["id"], f"{s['reference']} (official translation)", tr["location"], tr["url"], tr["text"]))
    for cid, reference, location, url, quote in checks:
        try:
            if url not in texts:
                body = fetch(url)
                if args.cache:
                    args.cache.mkdir(parents=True, exist_ok=True)
                    (args.cache / (hashlib.sha256(url.encode()).hexdigest()[:16] + ".bin")).write_bytes(body)
                texts[url] = normalise(to_text(body))
            found = normalise(quote).rstrip(".;") in texts[url]
        except (RuntimeError, OSError, subprocess.CalledProcessError) as exc:
            if hand := recent_manual_check(url, manual, today):
                print(f"MANUAL  {cid} · {reference}: unreachable here ({exc}); found by hand on {hand['checked_on']}")
                by_hand += 1
                continue
            print(f"ERROR {cid} {reference}: {exc}")
            failures += 1
            continue
        print(f"{'OK   ' if found else 'MISSING'} {cid} · {reference} · {location}")
        failures += 0 if found else 1
    if failures:
        print(f"\n{failures} problem(s).")
    elif by_hand:
        print(f"\nAll quotes found in their source documents ({by_hand} by a recent hand check).")
    else:
        print("\nAll quotes found in their source documents.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
