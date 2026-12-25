"""Iceland, Liechtenstein, Norway and Switzerland: published next to the EU-27, never counted as part of it.

Values are pinned only against the real capture of 2026-12-24, never against public/data.
"""

import copy
import math

import pytest

from scripts.data_pipeline import config
from scripts.data_pipeline import run as run_mod
from scripts.data_pipeline.breakdowns import series_index
from scripts.data_pipeline.validate import check_breakdowns, compare_with_previous, validate_schema

NOW = "2026-12-24T21:00:00Z"
NON_EU = ["IS", "LI", "NO", "CH"]


def build(raw, previous=None):
    previous = previous or {}
    return run_mod.build_documents(raw, NOW, previous.get("observations", {}).get("observations"), None,
                                   previous.get("breakdowns"))


def without(raw, geos):
    """A copy of the responses in which Eurostat gives no value for these countries."""
    raw = copy.deepcopy(raw)
    for source in raw.values():
        p = source.payload
        axis = p["id"].index("geo")
        stride = math.prod(p["size"][axis + 1:])
        gone = {p["dimension"]["geo"]["category"]["index"][g] for g in geos}
        for part in ("value", "status"):
            p[part] = {k: v for k, v in p.get(part, {}).items() if int(k) // stride % p["size"][axis] not in gone}
    return raw


def found(issues, level):
    return [(i["code"], i["message"]) for i in issues if i["level"] == level]


@pytest.fixture(scope="module")
def built(raw_sources_2026_12):
    docs, errors, warnings = build(raw_sources_2026_12)
    assert errors == []
    return docs, warnings


@pytest.fixture(scope="module")
def docs(built):
    return built[0]


@pytest.fixture(scope="module")
def observations(docs):
    return {(o["geo"], o["indicator"], o["period"]): o for o in docs["observations"]["observations"]}


def test_official_values_of_2024(observations):
    deaths = {g: observations[(g, "road_fatalities", "2024")]["value"] for g in NON_EU}
    rates = {g: observations[(g, "road_fatalities_per_million", "2024")]["value"] for g in NON_EU}
    assert deaths == {"IS": 13, "LI": 3, "NO": 87, "CH": 250}
    assert rates == {"IS": 33.6, "LI": 74.2, "NO": 15.6, "CH": 27.8}


def test_every_observation_of_the_four_has_a_value(observations):
    values = [o["value"] for (geo, _, _), o in observations.items() if geo in NON_EU]
    assert len(values) == 312 and None not in values


def test_published_zero_stays_zero(observations):
    o = observations[("LI", "road_fatalities", "2019")]
    assert (o["value"], o["status"]) == (0, "unknown")
    assert observations[("LI", "road_fatalities_per_million", "2019")]["value"] == 0.0


def test_unknown_category_does_not_make_the_others_zero(docs):
    series, periods = series_index(docs["breakdowns"]), docs["breakdowns"]["periods"]

    def cells(geo, dimension, period):
        i = periods.index(period)
        return {c: (s["values"][i], s["statuses"][i]) for (g, d, c), s in series.items() if (g, d) == (geo, dimension)}

    gap = (None, "missing")
    assert cells("LI", "road_user", "2024") == {"DRIV": gap, "PAS": gap, "PED": gap, "UNK": (3, "unknown")}
    assert set(cells("LI", "road_user", "2023").values()) == {(0, "unknown")}
    assert gap in cells("NO", "road_type", "2012").values()
    assert gap not in cells("NO", "road_type", "2013").values()


def test_eu_figures_do_not_depend_on_the_four(raw_sources_2026_12, docs):
    other, errors, warnings = build(without(raw_sources_2026_12, NON_EU))
    assert errors == []
    assert other["latest"]["countries"][-1]["fatalities"] is None  # the cells really are gone
    for name, key in (("metadata", "coverage"), ("metadata", "targets"), ("latest", "eu"), ("latest", "coverage")):
        assert other[name][key] == docs[name][key], key
    assert docs["metadata"]["coverage"]["member_states_reporting"] == 27

    def reporting(d):
        return {x["id"]: x["eu_members_reporting"] for x in d["breakdowns"]["dimensions"]}
    assert reporting(other) == reporting(docs)
    assert max(max(v) for v in reporting(docs).values()) == 27


def test_source_that_leaves_them_out_gives_a_warning_only(raw_sources):
    # The October responses were requested without these countries.
    docs, errors, warnings = build(raw_sources)
    assert errors == []
    assert docs["metadata"]["coverage"] == {
        "period": "2024", "member_states_reporting": 27, "member_states_total": 27, "missing": []}
    assert ("coverage", "2024: no road fatality data for IS, LI, NO, CH (not EU Member States)") in found(warnings, "warning")
    gaps = [o for o in docs["observations"]["observations"] if o["geo"] in NON_EU]
    assert {(o["value"], o["status"]) for o in gaps} == {(None, "missing")}


def test_no_coverage_warning_when_all_four_report(built):
    assert "coverage" not in {code for code, _ in found(built[1], "warning")}


@pytest.mark.parametrize("lost, error", [
    (["DE", "FR", "NL"], "the EU total and Member States"),
    (["LI"], None),
    (NON_EU, "countries that are not EU Member States"),
])
def test_coverage_drop_is_judged_per_group(raw_sources_2026_12, docs, lost, error):
    new, errors, warnings = build(without(raw_sources_2026_12, lost), previous=docs)
    drops = [m for code, m in found(errors, "error") if code == "coverage_drop"]
    if error:
        assert len(drops) == 2  # observations and breakdowns
        assert all(error in m for m in drops)
        assert "removed" not in {code for code, _ in found(warnings, "warning")}
    else:
        assert errors == []
        assert "removed" in {code for code, _ in found(warnings, "warning")}


def test_first_run_with_the_four_has_nothing_to_compare(docs):
    def eu_only(rows):
        return [r for r in rows if r["geo"] not in NON_EU]
    obs = docs["observations"]["observations"]
    summary, issues = compare_with_previous(obs, eu_only(obs), NOW)
    assert (summary["changed"], summary["added"], summary["removed"]) == (0, 312, 0) and issues == []
    before = {**docs["breakdowns"], "series": eu_only(docs["breakdowns"]["series"])}
    assert found(check_breakdowns(docs["breakdowns"], obs, before), "error") == []


def test_losing_the_four_keeps_the_published_files(tmp_path, raw_sources_2026_12):
    def read():
        return {p.name: p.read_bytes() for p in tmp_path.iterdir() if p.name != "pipeline_status.json"}
    assert run_mod.run(tmp_path, fetcher=lambda: raw_sources_2026_12, now=lambda: NOW) == "success"
    before = read()
    gone = without(raw_sources_2026_12, NON_EU)
    assert run_mod.run(tmp_path, fetcher=lambda: gone, now=lambda: NOW) == "failure"
    assert read() == before


def test_country_list_order_and_membership(docs):
    countries = docs["countries"]["countries"]
    assert [c["geo"] for c in countries] == [*config.MEMBER_STATES, *NON_EU]
    assert len(countries) == 31
    assert {c["geo"] for c in countries if c["eu_member"] is True} == set(config.MEMBER_STATES)
    assert [(c["iso2"], c["name"], c["eu_member"]) for c in countries[27:]] == [
        ("IS", "Iceland", False), ("LI", "Liechtenstein", False), ("NO", "Norway", False), ("CH", "Switzerland", False)]
    assert [(c["geo"], c["eu_member"]) for c in docs["latest"]["countries"]] == [(c["geo"], c["eu_member"]) for c in countries]


@pytest.mark.parametrize("geo, eu_member", [("SE", False), ("NO", True)])  # 26 and 28 Member States
def test_schema_requires_exactly_27_member_states(docs, geo, eu_member):
    doc = copy.deepcopy(docs["countries"])
    assert validate_schema("countries", doc) == []
    next(c for c in doc["countries"] if c["geo"] == geo)["eu_member"] = eu_member
    assert validate_schema("countries", doc)


def test_changed_membership_alone_changes_the_content_hash(raw_sources_2026_12, docs, monkeypatch):
    calls = []
    real = run_mod.content_hash
    monkeypatch.setattr(run_mod, "content_hash", lambda *args: calls.append(args) or real(*args))
    build(raw_sources_2026_12)
    *data, published_config = calls[0]
    assert real(*data, published_config) == docs["metadata"]["content_hash"]
    other = copy.deepcopy(published_config)
    other["countries"][-1]["eu_member"] = True
    assert real(*data, other) != docs["metadata"]["content_hash"]
