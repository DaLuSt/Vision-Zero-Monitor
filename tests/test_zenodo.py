"""The Zenodo data record: what goes in the archive, and which calls publish it. No network."""

import hashlib
import json
import shutil
import zipfile

import pytest

from scripts.open_data.build import DOI as DATA_DOI
from scripts.release.prepare import ROOT, current_version
from scripts.zenodo.bundle import TITLE, BundleError, build
from scripts.zenodo.publish import BASE, Zenodo, ZenodoError, publish

DOI = "10.5281/zenodo.1"


@pytest.fixture(scope="module")
def bundle(tmp_path_factory):
    return build(ROOT, current_version(), "2026-12-23", DOI, tmp_path_factory.mktemp("zenodo"))


def test_archive_holds_the_published_files(bundle):
    with zipfile.ZipFile(bundle.archive) as z:
        files = {n.split("/", 1)[1]: z.read(n) for n in z.namelist()}
    for name in ("observations", "commitments", "legislation"):
        assert files[f"json/{name}.json"] == (ROOT / f"public/data/{name}.json").read_bytes()
    pkg = json.loads(files["csv/datapackage.json"])
    assert pkg["id"] == f"https://doi.org/{DATA_DOI}" and pkg["version"] == current_version()
    for resource in pkg["resources"]:
        assert files[f"csv/{resource['path']}"] == (ROOT / "public/data/csv" / resource["path"]).read_bytes()
        assert f"### `{resource['path']}`" in files["README.md"].decode()
    assert "LICENSE-DATA.md" in files and files["README.md"] == bundle.readme.read_bytes()


def test_same_release_gives_the_same_archive(bundle, tmp_path):
    again = build(ROOT, current_version(), "2026-12-23", DOI, tmp_path)
    assert again.archive.read_bytes() == bundle.archive.read_bytes()


def test_record_is_an_open_dataset_linked_to_the_software(bundle):
    m = bundle.metadata
    assert (m["upload_type"], m["license"], m["access_right"]) == ("dataset", "cc-by-4.0", "open")
    related = {r["identifier"]: r["relation"] for r in m["related_identifiers"]}
    assert related[DOI] == "isCompiledBy" and related["10.2908/tran_sf_roadus"] == "isDerivedFrom"
    assert "10.2908/sdg_11_40" not in related  # only a cross-check


def test_coverage_names_the_countries_of_the_release(bundle):
    countries = json.loads((ROOT / "public/data/countries.json").read_text(encoding="utf-8"))["countries"]
    names = ", ".join(c["name"] for c in countries if not c["eu_member"])
    sentence = f"the EU-27 total, the 27 Member States and 4 countries that are not EU Member States ({names})"
    assert f"- **Coverage:** {sentence}, " in bundle.readme.read_text(encoding="utf-8")
    assert f"The files cover {sentence} from " in bundle.metadata["description"]


def test_older_release_without_other_countries_keeps_its_sentence(tmp_path):
    root = tmp_path / "root"
    for path in ("public/data", "schemas", "docs"):
        shutil.copytree(ROOT / path, root / path)
    for name in ("CITATION.cff", "LICENSE-DATA.md", ".zenodo.json"):
        shutil.copy(ROOT / name, root / name)
    file = root / "public/data/countries.json"
    doc = json.loads(file.read_text(encoding="utf-8"))
    doc["countries"] = [c for c in doc["countries"] if c["eu_member"]]
    file.write_text(json.dumps(doc), encoding="utf-8")
    schema = root / "schemas/countries.schema.json"  # an older release comes with its own schema
    schema.write_text(schema.read_text(encoding="utf-8").replace("31", "27"), encoding="utf-8")
    old = build(root, current_version(), "2026-12-23", DOI, tmp_path / "out")
    assert "- **Coverage:** the EU-27 total and the 27 Member States, " in old.readme.read_text(encoding="utf-8")
    assert "The files cover the EU-27 total and the 27 Member States from " in old.metadata["description"]


def test_wrong_checkout_is_refused(tmp_path):
    with pytest.raises(BundleError, match="is not version"):
        build(ROOT, "99.0.0", "2026-12-23", DOI, tmp_path)


class Response:
    def __init__(self, status, body=None):
        self.status_code, self._body = status, body
        self.content = b"" if body is None else b"x"
        self.text = str(body)

    def json(self):
        return self._body


class FakeZenodo:
    """Enough of the deposit API to follow a publication from start to end."""

    def __init__(self, *records, corrupt=False):
        self.records, self.corrupt, self.calls = {r["id"]: r for r in records}, corrupt, []

    def add(self, metadata, concept, files=()):
        i = max(self.records, default=100) + 1
        self.records[i] = {"id": i, "conceptrecid": concept or str(i * 10), "submitted": False, "metadata": dict(metadata),
                           "files": list(files), "links": {"bucket": f"{BASE}files/b{i}"}}
        return self.records[i]

    def request(self, method, url, headers, timeout, allow_redirects, params=None, json=None, data=None):
        assert headers["Authorization"] == "Bearer t" and url.startswith(BASE) and not allow_redirects
        path = url.removeprefix(BASE)
        self.calls.append((method, path))
        if path == "deposit/depositions":
            return Response(200, list(self.records.values())) if method == "GET" else Response(201, self.add(json["metadata"], None))
        if path.startswith("files/b"):
            bucket, name = path.removeprefix("files/b").split("/")
            digest = "0" if self.corrupt else hashlib.md5(data).hexdigest()
            self.records[int(bucket)]["files"].append({"id": name, "filename": name, "checksum": digest})
            return Response(201, {})
        parts = path.split("/")
        rec = self.records[int(parts[2])]
        if parts[3:] == ["actions", "newversion"]:
            new = self.add(rec["metadata"], rec["conceptrecid"], [{"id": "old", "filename": "old.zip", "checksum": "1"}])
            return Response(201, {**rec, "links": {"latest_draft": f"{BASE}deposit/depositions/{new['id']}"}})
        if parts[3:] == ["actions", "publish"]:
            rec.update(submitted=True, doi=f"10.5281/zenodo.{rec['id']}")
            return Response(202, rec)
        if method == "DELETE":
            rec["files"] = [f for f in rec["files"] if f["id"] != parts[4]]
            return Response(204)
        if method == "PUT":
            rec["metadata"] = dict(json["metadata"])
        return Response(200, rec)

    def published(self):
        return [c for c in self.calls if c[1].endswith("actions/publish")]


def record(i, version, submitted=True, title=TITLE, kind="dataset", concept="7"):
    return {"id": i, "conceptrecid": concept, "submitted": submitted, "doi": f"10.5281/zenodo.{i}", "files": [],
            "metadata": {"title": title, "upload_type": kind, "version": version},
            "links": {"bucket": f"{BASE}files/b{i}"}}


def run(fake, bundle, **kwargs):
    return publish(Zenodo("t", fake), bundle, **kwargs)


def test_first_release_creates_the_record(bundle):
    fake = FakeZenodo(record(1, "v1.0.0", title="Software", kind="software"))
    done = run(fake, bundle)
    assert done["submitted"] and {f["filename"] for f in done["files"]} == {bundle.archive.name, "README.md"}
    assert not any("depositions/1" == p[8:] or "/1/" in p for _, p in fake.calls)  # the software record is untouched


def test_next_release_is_a_new_version_without_the_old_files(bundle):
    fake = FakeZenodo(record(1, "0.9.0"), record(2, "0.10.0"))
    done = run(fake, bundle)
    assert ("POST", "deposit/depositions/2/actions/newversion") in fake.calls
    assert done["conceptrecid"] == "7" and "old.zip" not in {f["filename"] for f in done["files"]}


def test_published_version_is_left_alone(bundle):
    fake = FakeZenodo(record(1, current_version()))
    assert run(fake, bundle)["id"] == 1
    assert fake.calls == [("GET", "deposit/depositions")]


def test_draft_only_then_publish_uses_one_record(bundle):
    fake = FakeZenodo()
    draft = run(fake, bundle, draft_only=True)
    assert not fake.published()
    assert run(fake, bundle)["id"] == draft["id"] and len(fake.records) == 1 and len(fake.published()) == 1


@pytest.mark.parametrize("fake", [
    FakeZenodo(corrupt=True),
    FakeZenodo(record(1, "99.0.0")),
    FakeZenodo(record(1, "0.1.0"), record(2, "0.2.0", concept="8")),
])
def test_nothing_is_published_when_something_is_wrong(bundle, fake):
    with pytest.raises(ZenodoError):
        run(fake, bundle)
    assert not fake.published()


class Flaky(FakeZenodo):
    """Answers the first `times` calls of one kind with a 504."""

    def __init__(self, method, part, times):
        super().__init__()
        self.method, self.part, self.times, self.tries = method, part, times, 0

    def request(self, method, url, **kwargs):
        if method == self.method and self.part in url:
            self.tries += 1
            if self.tries <= self.times:
                return Response(504, "<html>")
        return super().request(method, url, **kwargs)


def test_a_brief_outage_during_the_upload_is_retried(bundle, monkeypatch):
    monkeypatch.setattr("scripts.zenodo.publish.time.sleep", lambda s: None)
    assert run(Flaky("PUT", "files/b", 2), bundle)["submitted"]
    with pytest.raises(ZenodoError, match="504"):
        run(Flaky("PUT", "files/b", 99), bundle)


def test_publishing_is_never_repeated_blindly(bundle, monkeypatch):
    monkeypatch.setattr("scripts.zenodo.publish.time.sleep", lambda s: None)
    fake = Flaky("POST", "actions/publish", 1)
    with pytest.raises(ZenodoError, match="504"):
        run(fake, bundle)
    assert fake.tries == 1


def test_token_only_goes_to_zenodo():
    fake = FakeZenodo()
    with pytest.raises(ZenodoError, match="refusing"):
        Zenodo("t", fake).call("GET", "https://example.org/api/")
    assert not fake.calls
