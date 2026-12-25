"""Preliminary road deaths from the European Commission: curated-file rules, build and table parsing."""

import copy
import json
from pathlib import Path

import pytest

from scripts.data_pipeline.validate import validate_schema
from scripts.preliminary import build as b

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
OBSERVATIONS = json.loads((DATA / "observations.json").read_text(encoding="utf-8"))
COUNTRIES = json.loads((DATA / "countries.json").read_text(encoding="utf-8"))
REVIEWED = json.loads(b.CURATED.read_text(encoding="utf-8"))["reviewed_at"]
NOW = f"{REVIEWED}T06:00:00Z"


@pytest.fixture
def curated():
    return copy.deepcopy(json.loads(b.CURATED.read_text(encoding="utf-8")))


def codes(issues):
    return {i["code"] for i in issues if i["level"] == "error"}


def with_eurostat_year(year: str, geo: str = b.EU, value: float = 19000) -> dict:
    obs = copy.deepcopy(OBSERVATIONS)
    obs["observations"].append({"geo": geo, "indicator": "road_fatalities", "period": year, "value": value,
                                "status": "final"})
    return obs


def test_curated_file_is_valid(curated):
    assert b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED) == []


def test_curated_file_covers_the_eu_and_every_country(curated):
    geos = {c["geo"] for c in COUNTRIES["countries"]}
    assert set(curated["values"]) == geos | {b.EU}
    assert set(curated["validated_in_care"]) <= geos


def test_built_document_compares_with_eurostat_and_is_not_superseded(curated):
    doc = b.build(curated, OBSERVATIONS, NOW)
    assert validate_schema("preliminary", doc) == []
    assert (doc["period"], doc["status"], doc["superseded"]) == ("2025", "provisional", False)
    rows = {r["geo"]: r for r in doc["values"]}
    eu = rows[b.EU]
    # The Commission's own table gives −3 % for the EU against 2024; Eurostat's 2024 figure is the same base.
    assert (eu["value"], eu["previous_period"], eu["validated_in_care"]) == (19350, "2024", None)
    assert round(eu["change_pct"]) == -3
    assert rows["NL"]["validated_in_care"] is True and "759" in rows["NL"]["note"]
    assert rows["DE"]["validated_in_care"] is False
    # Countries outside the EU: three validated in CARE, Liechtenstein from the note below the table.
    assert {g: rows[g]["value"] for g in ("IS", "LI", "NO", "CH")} == {"IS": 10, "LI": 2, "NO": 106, "CH": 214}
    assert [rows[g]["validated_in_care"] for g in ("IS", "LI", "NO", "CH")] == [True, False, True, True]
    assert "note below its table" in rows["LI"]["note"]


def test_superseded_once_eurostat_publishes_the_year(curated):
    doc = b.build(curated, with_eurostat_year("2025"), NOW)
    assert doc["superseded"] is True and doc["eurostat_latest_period"] == "2025"


def test_period_older_than_eurostat_is_an_error(curated):
    assert "period" in codes(b.check(curated, with_eurostat_year("2026"), COUNTRIES, REVIEWED))


def test_unknown_geo_is_an_error(curated):
    curated["values"]["UK"] = 1  # not a country on this site
    assert "geo" in codes(b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED))


def test_national_figures_must_add_up_to_the_eu_total(curated):
    curated["values"]["DE"] += 500
    assert "total" in codes(b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED))


def test_countries_outside_the_eu_are_not_part_of_the_eu_total(curated):
    curated["values"]["NO"] += 5000
    assert b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED) == []
    # The check on the total also works without them.
    for geo in ("IS", "LI", "NO", "CH"):
        del curated["values"][geo]
    curated["validated_in_care"] = curated["validated_in_care"][:-3]
    del curated["notes"]["LI"]
    assert b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED) == []
    curated["values"]["DE"] += 500
    assert codes(b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED)) == {"total"}


def test_review_date_cannot_be_in_the_future(curated):
    curated["reviewed_at"] = "2099-01-01"
    assert "review_date" in codes(b.check(curated, OBSERVATIONS, COUNTRIES, REVIEWED))


def test_run_writes_then_reports_unchanged(tmp_path):
    for f in ("observations.json", "countries.json"):
        (tmp_path / f).write_text((DATA / f).read_text(encoding="utf-8"), encoding="utf-8")
    assert b.run(tmp_path, now=lambda: NOW) == "success"
    first = (tmp_path / "preliminary.json").read_bytes()
    assert b.run(tmp_path, now=lambda: f"{REVIEWED}T07:00:00Z") == "unchanged"
    assert (tmp_path / "preliminary.json").read_bytes() == first


def test_invalid_curated_file_keeps_the_previous_output(tmp_path, curated):
    for f in ("observations.json", "countries.json"):
        (tmp_path / f).write_text((DATA / f).read_text(encoding="utf-8"), encoding="utf-8")
    b.run(tmp_path, now=lambda: NOW)
    before = (tmp_path / "preliminary.json").read_bytes()
    curated["values"]["DE"] = -1
    bad = tmp_path / "curated.json"
    bad.write_text(json.dumps(curated), encoding="utf-8")
    assert b.run(tmp_path, curated_path=bad, now=lambda: NOW) == "failure"
    assert (tmp_path / "preliminary.json").read_bytes() == before


def test_published_file_is_current_and_valid(curated):
    published = json.loads((DATA / "preliminary.json").read_text(encoding="utf-8"))
    assert validate_schema("preliminary", published) == []
    rebuilt = b.build(curated, OBSERVATIONS, published["generated_at"])
    assert b.content_hash(rebuilt) == b.content_hash(published), "run python -m scripts.preliminary.build"


def test_table_values_reads_the_source_table_layout():
    # Layout of the Commission's table (header rows, country rows, then a note).
    page = """<table><tr><td></td><td>2025 data</td></tr>
      <tr><td>EU-27</td><td>19350</td><td>43</td></tr>
      <tr><td>Belgium</td><td>464</td><td>39</td></tr>
      <tr><td>Norway</td><td>106</td><td>19</td></tr>
      <tr><td>Serbia</td><td>488</td><td>75</td></tr>
      <tr><td>Source: CARE. In 2025, the overall total was 759. In Liechtenstein, there were 2 fatalities&nbsp;in 2025.</td></tr></table>"""
    assert b.table_values(page, COUNTRIES, "2025") == {b.EU: 19350, "BE": 464, "NO": 106, "LI": 2}
    assert "LI" not in b.table_values(page, COUNTRIES, "2026")
