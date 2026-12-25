import csv
import io
import json

import pytest

from scripts.open_data.build import DEFAULT_DATA, ROOT, build, cell
from scripts.open_data.tables import TABLES

SCHEMA_BASE = "https://dalust.github.io/Vision-Zero-Monitor/schemas/"


@pytest.fixture(scope="module")
def files():
    return build(DEFAULT_DATA)


def rows(text):
    return list(csv.DictReader(io.StringIO(text)))


def published(name):
    return json.loads((DEFAULT_DATA / f"{name}.json").read_text(encoding="utf-8"))


def test_committed_csv_files_match_the_json(files):
    on_disk = {f"csv/{p.name}" for p in (DEFAULT_DATA / "csv").iterdir()} | {"catalog.jsonld"}
    assert on_disk == set(files)
    for name, text in files.items():
        assert (DEFAULT_DATA / name).read_bytes().decode("utf-8") == text, f"{name}: run python -m scripts.open_data.build"


def test_missing_is_empty_and_zero_stays_zero():
    assert (cell(None), cell(0), cell(False), cell(["a", "b"]), cell([])) == ("", "0", "false", "a|b", "")


@pytest.mark.parametrize("table", TABLES, ids=lambda t: t.name)
def test_rows_are_unique_and_columns_known(table, files):
    data = rows(files[f"csv/{table.name}.csv"])
    keys = [tuple(r[k] for k in table.key) for r in data]
    assert data and len(set(keys)) == len(keys)
    # Every described column holds something in at least one row, so no column name is a typo.
    # These may be empty at any time, depending on the sources.
    optional = {"note", "status_note", "source_flag", "replaces", "replaced_by",
                # Only pending proposals have these; the test below covers them.
                "procedure", "latest_key_step", "latest_key_step_date"}
    for name, _, description in table.columns:
        assert description
        assert name in optional or any(r[name] for r in data), name


def test_proposals_show_their_latest_key_step():
    table = next(t for t in TABLES if t.name == "legislation_proposals")
    steps = [{"date": "2025-04-24", "label": "First"}, {"date": "2026-12-16", "label": "Last"}]
    pending = {"celex": "a", "procedure": {"reference": "2025/0097", "key_steps": steps}}
    out = list(table.rows({"legislation": {"proposals": [pending, {"celex": "b", "procedure": None}, {"celex": "c"}]}}))
    columns = ("procedure", "latest_key_step", "latest_key_step_date")
    assert [tuple(r[c] for c in columns) for r in out] == [
        ("2025/0097", "Last", "2026-12-16"), (None, None, None), (None, None, None)]


def test_observations_keep_every_value(files):
    source = published("observations")["observations"]
    data = rows(files["csv/observations.csv"])
    assert len(data) == len(source)
    for o, r in zip(source, data):
        assert (r["geo"], r["period"], r["status"]) == (o["geo"], o["period"], o["status"])
        assert (float(r["value"]) if r["value"] else None) == o["value"]


def test_breakdowns_and_legislation_keep_every_row(files):
    b, law = published("breakdowns"), published("legislation")
    data = rows(files["csv/breakdowns.csv"])
    assert len(data) == len(b["series"]) * len(b["periods"])
    flat = [v for s in b["series"] for v in s["values"]]
    assert [int(r["value"]) if r["value"] else None for r in data] == flat
    assert len(rows(files["csv/legislation_acts.csv"])) == len(law["acts"])
    assert len(rows(files["csv/legislation_proposals.csv"])) == len(law["proposals"])


COLUMNS_BEFORE_EU_MEMBER = {
    "observations": "geo geo_name indicator period frequency value unit status source_flag status_note source_id "
                    "source_url source_published_at retrieved_at",
    "breakdowns": "geo dimension category category_label period value unit status eu_members_reporting source_id",
}


@pytest.mark.parametrize("name", COLUMNS_BEFORE_EU_MEMBER)
def test_eu_member_is_the_last_column(name, files):
    text = files[f"csv/{name}.csv"]
    assert text.splitlines()[0].split(",") == [*COLUMNS_BEFORE_EU_MEMBER[name].split(), "eu_member"]
    seen = {(r["geo"], r["eu_member"]) for r in rows(text)}
    want = {(c["geo"], cell(c["eu_member"])) for c in published("countries")["countries"]}
    assert seen == want | {("EU27_2020", "")}
    assert {v for _, v in seen} == {"true", "false", ""}


def test_every_target_is_listed(files):
    want = {(c["id"], t["id"]) for c in published("commitments")["commitments"] for t in c["targets"]}
    assert {(r["commitment_id"], r["target_id"]) for r in rows(files["csv/commitment_targets.csv"])} == want


def test_schema_ids_are_public_addresses():
    for path in (ROOT / "schemas").glob("*.json"):
        assert json.loads(path.read_text(encoding="utf-8"))["$id"] == SCHEMA_BASE + path.name


def test_catalogue_describes_every_file_with_working_addresses(files):
    """Offline part of the DCAT-AP check; the full SHACL validation is described in ARCHITECTURE.md."""
    cat = json.loads(files["catalog.jsonld"])
    datasets = cat["dcat:dataset"]
    assert len({d["@id"] for d in datasets}) == len(datasets) == 4
    downloads = set()
    for d in datasets:
        for required in ("dct:title", "dct:description", "dct:publisher", "dcat:theme", "dct:modified", "dcat:distribution"):
            assert d[required], required
        for dist in d["dcat:distribution"]:
            assert dist["dct:license"]["@id"].endswith("licence/CC_BY_4_0")
            path = dist["dcat:downloadURL"]["@id"].removeprefix(SCHEMA_BASE.removesuffix("schemas/"))
            assert (ROOT / "public" / path).is_file(), path
            downloads.add(path)
            schema = dist["dct:conformsTo"]["@id"].removeprefix(SCHEMA_BASE.removesuffix("schemas/"))
            assert (ROOT / schema).is_file() or (ROOT / "public" / schema).is_file(), schema
    assert {p for p in downloads if p.endswith(".csv")} == {f"data/csv/{t.name}.csv" for t in TABLES}


def test_catalogue_periods_and_sources_follow_the_data(files):
    by_id = {d["@id"].split("#dataset-")[1]: d for d in json.loads(files["catalog.jsonld"])["dcat:dataset"]}
    years = [o["period"] for o in published("observations")["observations"]]
    span = by_id["statistics"]["dct:temporal"]
    assert (span["dcat:startDate"]["@value"], span["dcat:endDate"]["@value"]) == (f"{min(years)}-01-01", f"{max(years)}-12-31")
    source = published("preliminary")["source"]["url"]
    assert by_id["preliminary"]["prov:wasDerivedFrom"] == [{"@id": source}]


def test_catalogue_names_the_places_covered(files):
    datasets = json.loads(files["catalog.jsonld"])["dcat:dataset"]
    base = "http://publications.europa.eu/resource/authority/country/"
    places = {d["@id"].split("#dataset-")[1]: d["dct:spatial"] for d in datasets}
    for name in ("statistics", "preliminary"):
        assert [p["@id"].removeprefix(base) for p in places.pop(name)] == ["EUR", "ISL", "LIE", "NOR", "CHE"]
    assert len(places) == 2 and all(p["@id"] == base + "EUR" for p in places.values())
