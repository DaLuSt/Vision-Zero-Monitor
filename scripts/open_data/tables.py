"""The published CSV tables: their columns, and how each row follows from the JSON files.

One table per file, as the EU data quality guidelines recommend. Column descriptions are
published in datapackage.json and shown on the site's Data page.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Iterator

STATUS = "final, provisional, estimated, missing or unknown (the source marked nothing); see docs/METHODOLOGY.md."
GEO = "Eurostat country code (EL is Greece); EU27_2020 is the EU of 27 countries."
GEO_ALL = GEO + " IS, LI, NO and CH are not EU Member States."
EU_MEMBER = "true for EU Member States, false for Iceland, Liechtenstein, Norway and Switzerland, empty for the EU total."
LIST = "several values are separated by |"


@dataclass(frozen=True)
class Table:
    name: str
    title: str
    description: str
    columns: list[tuple[str, str, str]]  # name, Table Schema type, description
    rows: Callable[[dict[str, Any]], Iterator[dict[str, Any]]]
    key: list[str]
    sources: tuple[str, ...]


def _eu_member(d: dict) -> dict[str, bool]:
    """By country code. The EU total is not a country, so it has no entry."""
    return {c["geo"]: c["eu_member"] for c in d["countries"]["countries"]}


def _observations(d: dict) -> Iterator[dict]:
    eu_member = _eu_member(d)
    for o in d["observations"]["observations"]:
        yield {**o, "eu_member": eu_member.get(o["geo"])}


def _breakdowns(d: dict) -> Iterator[dict]:
    doc, eu_member = d["breakdowns"], _eu_member(d)
    dims = {x["id"]: x for x in doc["dimensions"]}
    for s in doc["series"]:
        dim = dims[s["dimension"]]
        label = next(c["label"] for c in dim["categories"] if c["id"] == s["category"])
        for i, period in enumerate(doc["periods"]):
            yield {
                "geo": s["geo"], "dimension": s["dimension"], "category": s["category"], "category_label": label,
                "period": period, "value": s["values"][i], "unit": dim["unit"], "status": s["statuses"][i],
                "eu_members_reporting": dim["eu_members_reporting"][i] if s["geo"] == "EU27_2020" else None,
                "source_id": dim["source_id"], "eu_member": eu_member.get(s["geo"]),
            }


def _preliminary(d: dict) -> Iterator[dict]:
    doc, eu_member = d["preliminary"], _eu_member(d)
    for v in doc["values"]:
        yield {**v, "period": doc["period"], "status": doc["status"], "superseded": doc["superseded"],
               "source_url": doc["source"]["url"], "eu_member": eu_member.get(v["geo"])}


def _targets(d: dict) -> Iterator[dict]:
    for c in d["commitments"]["commitments"]:
        primary = next((s for s in c["sources"] if s["role"] == "primary"), c["sources"][0])
        for t in c["targets"]:
            base = {
                "commitment_id": c["id"], "commitment_title": c["title"], "issuer": c["issuer"], "level": c["level"],
                "geo": c.get("geo"), "target_id": t["id"], "target": t["description"],
                "target_year": t["target_year"], "not_measured_reason": t["not_measured_reason"],
                "source_url": primary["url"],
            }
            for o in t["outcomes"] or [{"basis": None, "baseline_year": t["baseline_year"]}]:
                average = o.get("baseline_average_of") or t.get("baseline_average_of")
                yield {**base, **{k: o.get(k) for k in (
                    "basis", "baseline_year", "baseline_value", "target_value", "required_change_pct",
                    "compare_year", "compare_value", "compare_status", "change_pct")},
                    "baseline_average_of": average}


def _acts(d: dict) -> Iterator[dict]:
    for a in d["legislation"]["acts"]:
        yield {
            **a, "inclusion_reason": a["inclusion"]["reason"],
            "proposal_celex": a["proposal"]["celex"] if a["proposal"] else None,
            **{k: [x["celex"] for x in a[k]] for k in
               ("amended_by", "amends", "repealed_by", "repeals", "replaced_by", "replaces")},
        }


def _proposals(d: dict) -> Iterator[dict]:
    for p in d["legislation"]["proposals"]:
        proc = p.get("procedure") or {}
        latest = (proc.get("key_steps") or [{}])[-1]
        yield {**p, "procedure": proc.get("reference"), "latest_key_step": latest.get("label"),
               "latest_key_step_date": latest.get("date")}


TABLES: list[Table] = [
    Table("observations", "Road deaths, rates and population",
          "One row per country or EU total, indicator and year.",
          [("geo", "string", GEO_ALL),
           ("geo_name", "string", "Name of the country or EU total."),
           ("indicator", "string", "road_fatalities, population_average or road_fatalities_per_million; defined in indicators.json."),
           ("period", "year", "Reference year."),
           ("frequency", "string", "Always annual."),
           ("value", "number", "The figure; empty when missing at the source, never zero."),
           ("unit", "string", "persons, or per million inhabitants."),
           ("status", "string", STATUS),
           ("source_flag", "string", "Eurostat's own flag, if any."),
           ("status_note", "string", "Explanation of the status, if needed."),
           ("source_id", "string", "Source dataset, described in metadata.json; derived: means calculated by this project."),
           ("source_url", "string", "Page of the source, or of the calculation method."),
           ("source_published_at", "datetime", "When the source last updated the dataset (UTC)."),
           ("retrieved_at", "datetime", "When this project retrieved it (UTC)."),
           ("eu_member", "boolean", EU_MEMBER)],
          _observations, ["geo", "indicator", "period"], ("eurostat",)),
    Table("breakdowns", "Road deaths by category",
          "One row per country or EU total, breakdown, category and year: road user, vehicle, age, sex and type of road.",
          [("geo", "string", GEO_ALL),
           ("dimension", "string", "Breakdown: road_user, vehicle, age, sex or road_type."),
           ("category", "string", "Category code; its Eurostat categories are listed in breakdowns.json."),
           ("category_label", "string", "Name of the category."),
           ("period", "year", "Reference year."),
           ("value", "integer", "Persons killed; empty when missing at the source, never zero."),
           ("unit", "string", "Always persons."),
           ("status", "string", STATUS),
           ("eu_members_reporting", "integer", "EU rows only: Member States with a complete breakdown that year. EU values are comparable only at 27."),
           ("source_id", "string", "Source dataset, described in metadata.json."),
           ("eu_member", "boolean", EU_MEMBER)],
          _breakdowns, ["geo", "dimension", "category", "period"], ("eurostat",)),
    Table("preliminary", "Preliminary road deaths",
          "Provisional figures the European Commission published before Eurostat. A separate series: do not mix with observations.csv.",
          [("geo", "string", GEO_ALL),
           ("period", "year", "Reference year."),
           ("value", "integer", "Persons killed, as published by the Commission."),
           ("status", "string", "Always provisional."),
           ("validated_in_care", "boolean", "Whether the figure is validated in the EU's CARE database; empty for the EU total."),
           ("note", "string", "The Commission's note on the figure, if any."),
           ("previous_period", "year", "The year before."),
           ("previous_value", "number", "Eurostat's official figure for the year before."),
           ("change_pct", "number", "Change on that figure in percent."),
           ("superseded", "boolean", "true once Eurostat has published the year; then use observations.csv."),
           ("source_url", "string", "The Commission's announcement."),
           ("eu_member", "boolean", EU_MEMBER)],
          _preliminary, ["geo", "period"], ("commission",)),
    Table("commitment_targets", "Targets in policy commitments",
          "One row per target, and per baseline where a target is measured from more than one. Quotes are only in commitments.json.",
          [("commitment_id", "string", "Identifier of the commitment in commitments.json."),
           ("commitment_title", "string", "Title given by this project."),
           ("issuer", "string", "Who made the commitment."),
           ("level", "string", "eu, national or global."),
           ("geo", "string", "Country code, for national commitments."),
           ("target_id", "string", "Identifier of the target within the commitment."),
           ("target", "string", "The target in short."),
           ("basis", "string", "as_stated: baseline from the document; commission_monitoring: baseline used by the Commission. Empty when not measured."),
           ("baseline_year", "year", "Year the target is measured from."),
           ("baseline_average_of", "string", f"Years averaged for the baseline; {LIST}."),
           ("baseline_value", "number", "Road deaths in the baseline, from Eurostat."),
           ("target_year", "year", "Year the target is set for."),
           ("target_value", "number", "Road deaths the target amounts to; calculated."),
           ("required_change_pct", "number", "Change the target requires, in percent."),
           ("compare_year", "year", "Latest year with an official figure."),
           ("compare_value", "number", "Road deaths in that year, from Eurostat."),
           ("compare_status", "string", STATUS),
           ("change_pct", "number", "Change since the baseline, in percent. Not a judgement on whether the target will be met."),
           ("not_measured_reason", "string", "Why the target is not measured, if it is not."),
           ("source_url", "string", "The official document.")],
          _targets, ["commitment_id", "target_id", "basis"], ("documents", "eurostat")),
    Table("legislation_acts", "EU road safety legislation",
          "One row per legal act.",
          [("celex", "string", "CELEX number, the identifier in EUR-Lex."),
           ("title", "string", "Official title."),
           ("type", "string", "Code of the type of act."),
           ("type_label", "string", "Type of act."),
           ("date_adopted", "date", "Date of adoption."),
           ("entry_into_force", "string", f"Date of entry into force; {LIST}."),
           ("transposition_deadlines", "string", f"Deadlines for national law; {LIST}."),
           ("in_force", "boolean", "Whether the act is in force according to EUR-Lex; empty if not stated."),
           ("end_of_validity", "date", "Date the act ceases to apply, if set."),
           ("responsible", "string", "Responsible Commission department, if stated."),
           ("proposal_celex", "string", "CELEX number of the proposal it came from."),
           ("amends", "string", f"CELEX numbers of acts it amends; {LIST}."),
           ("amended_by", "string", f"CELEX numbers of acts amending it; {LIST}."),
           ("repeals", "string", f"CELEX numbers of acts it repeals; {LIST}."),
           ("repealed_by", "string", f"CELEX numbers of acts repealing it; {LIST}."),
           ("replaces", "string", f"CELEX numbers of acts it replaces; {LIST}."),
           ("replaced_by", "string", f"CELEX numbers of acts replacing it; {LIST}."),
           ("amendment_proposals", "string", f"CELEX numbers of proposals to amend it; {LIST}."),
           ("inclusion_reason", "string", "Why the act is in this register."),
           ("eli", "string", "European Legislation Identifier (persistent address)."),
           ("url", "string", "Page on EUR-Lex.")],
          _acts, ["celex"], ("eurlex",)),
    Table("legislation_proposals", "Commission proposals on road safety",
          "One row per proposal.",
          [("celex", "string", "CELEX number, the identifier in EUR-Lex."),
           ("reference", "string", "COM reference."),
           ("title", "string", "Official title."),
           ("type", "string", "Code of the type of proposal."),
           ("type_label", "string", "Type of proposal."),
           ("date_sent", "date", "Date the Commission sent it."),
           ("status", "string", "Status; the rules are in docs/METHODOLOGY.md."),
           ("status_note", "string", "Explanation of the status, if needed."),
           ("end_of_validity", "date", "End of validity in EUR-Lex, if set."),
           ("adopted_by", "string", f"CELEX numbers of the acts adopted from it; {LIST}."),
           ("proposes_to_amend", "string", f"CELEX numbers of the acts it would amend; {LIST}."),
           ("indexed_road_safety", "boolean", "Whether EUR-Lex indexes it under road safety."),
           ("procedure", "string", "Reference of the EU legislative procedure; pending proposals only."),
           ("latest_key_step", "string", "Latest recorded key step in Parliament, the Council or another institution."),
           ("latest_key_step_date", "date", "Date of that step."),
           ("url", "string", "Page on EUR-Lex.")],
          _proposals, ["celex"], ("eurlex",)),
]
