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
    out = DEFAULT_DATA / "csv"
    assert {p.name for p in out.iterdir()} == set(files)
    for name, text in files.items():
        assert (out / name).read_bytes().decode("utf-8") == text, f"{name}: run python -m scripts.open_data.build"


def test_missing_is_empty_and_zero_stays_zero():
    assert (cell(None), cell(0), cell(False), cell(["a", "b"]), cell([])) == ("", "0", "false", "a|b", "")


@pytest.mark.parametrize("table", TABLES, ids=lambda t: t.name)
def test_rows_are_unique_and_columns_known(table, files):
    data = rows(files[f"{table.name}.csv"])
    keys = [tuple(r[k] for k in table.key) for r in data]
    assert data and len(set(keys)) == len(keys)
    # Every described column holds something in at least one row, so no column name is a typo.
    # These may be empty at any time, depending on the sources.
    optional = {"note", "status_note", "source_flag", "replaces", "replaced_by"}
    for name, _, description in table.columns:
        assert description
        assert name in optional or any(r[name] for r in data), name


def test_observations_keep_every_value(files):
    source = published("observations")["observations"]
    data = rows(files["observations.csv"])
    assert len(data) == len(source)
    for o, r in zip(source, data):
        assert (r["geo"], r["period"], r["status"]) == (o["geo"], o["period"], o["status"])
        assert (float(r["value"]) if r["value"] else None) == o["value"]


def test_breakdowns_and_legislation_keep_every_row(files):
    b, law = published("breakdowns"), published("legislation")
    data = rows(files["breakdowns.csv"])
    assert len(data) == len(b["series"]) * len(b["periods"])
    flat = [v for s in b["series"] for v in s["values"]]
    assert [int(r["value"]) if r["value"] else None for r in data] == flat
    assert len(rows(files["legislation_acts.csv"])) == len(law["acts"])
    assert len(rows(files["legislation_proposals.csv"])) == len(law["proposals"])


def test_every_target_is_listed(files):
    want = {(c["id"], t["id"]) for c in published("commitments")["commitments"] for t in c["targets"]}
    assert {(r["commitment_id"], r["target_id"]) for r in rows(files["commitment_targets.csv"])} == want


def test_schema_ids_are_public_addresses():
    for path in (ROOT / "schemas").glob("*.json"):
        assert json.loads(path.read_text(encoding="utf-8"))["$id"] == SCHEMA_BASE + path.name
