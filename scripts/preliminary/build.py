"""Build public/data/preliminary.json: the European Commission's preliminary road deaths.

The Commission publishes road deaths for a year before Eurostat does, in an HTML table on a
news page (CARE data where already validated, national figures otherwise). They are curated
by hand in data/curated/preliminary_fatalities.json, for the EU, its Member States and the other
countries of countries.json, and published as a separate series with
status "provisional": they are never merged into observations.json and never used in charts,
rankings or target calculations. Once Eurostat publishes the same year, the file is marked
"superseded" and the site stops showing it.

Usage:
    python -m scripts.preliminary.build [--observations FILE] [--output DIR]
    python -m scripts.preliminary.build --verify   # compare the curated values with the source table

Exit status 0 when the file was updated or is unchanged (or, with --verify, every value
matches), 1 otherwise. On failure the previously published file is left untouched.
"""

from __future__ import annotations

import argparse
import html
import logging
import os
import re
import sys
from pathlib import Path
from typing import Callable

from ..commitments.build import content_hash, index_observations, write_atomic
from ..data_pipeline.export import read_json
from ..data_pipeline.fetch import utc_now_iso
from ..data_pipeline.validate import issue, validate_schema

log = logging.getLogger("preliminary")
ROOT = Path(__file__).resolve().parents[2]
CURATED = ROOT / "data" / "curated" / "preliminary_fatalities.json"
DEFAULT_OUTPUT = ROOT / "public" / "data"
FILENAME = "preliminary.json"
SCHEMA_VERSION = "1.0.0"
EU = "EU27_2020"


class PreliminaryFailed(RuntimeError):
    pass


def _official(observations: dict, geo: str, year: int) -> float | None:
    o = index_observations(observations).get((geo, "road_fatalities", year))
    return o["value"] if o and o.get("value") is not None else None


def eurostat_latest_period(observations: dict) -> str | None:
    years = [int(o["period"]) for o in observations.get("observations", [])
             if o.get("geo") == EU and o.get("indicator") == "road_fatalities" and o.get("value") is not None]
    return str(max(years)) if years else None


def check(curated: dict, observations: dict, countries: dict, today: str) -> list[dict]:
    """Rules on the curated file. Errors block publication."""
    issues = validate_schema("preliminary_curated", curated)
    if issues:
        return issues
    members = {c["geo"] for c in countries.get("countries", []) if c["eu_member"]}
    known = {c["geo"] for c in countries.get("countries", [])} | {EU}
    values = curated["values"]
    for g in sorted(set(values) | set(curated["validated_in_care"]) | set(curated["notes"])):
        if g not in known:
            issues.append(issue("error", "geo", f"{g} is not a country on this site"))
    if EU not in values:
        issues.append(issue("error", "geo", "no EU-27 total"))
    if curated["reviewed_at"] > today:
        issues.append(issue("error", "review_date", f"reviewed_at {curated['reviewed_at']} is in the future"))
    latest = eurostat_latest_period(observations)
    if latest is not None and int(curated["period"]) <= int(latest) - 1:
        issues.append(issue("error", "period", f"period {curated['period']} is older than Eurostat's latest year {latest}"))
    # The EU total covers Member States only; figures of other countries are never part of it.
    if EU in values and members <= set(values):
        total, eu = sum(values[g] for g in members), values[EU]
        if abs(total - eu) > max(5, 0.005 * eu):
            issues.append(issue("error", "total", f"figures of the Member States add up to {total}, EU total is {eu}"))
    return issues


def build(curated: dict, observations: dict, generated_at: str) -> dict:
    period = curated["period"]
    latest = eurostat_latest_period(observations)
    previous = int(period) - 1
    rows = []
    for geo, value in sorted(curated["values"].items(), key=lambda kv: (kv[0] != EU, kv[0])):
        prev = _official(observations, geo, previous)
        rows.append({
            "geo": geo,
            "value": value,
            "validated_in_care": None if geo == EU else geo in curated["validated_in_care"],
            "note": curated["notes"].get(geo),
            "previous_period": str(previous) if prev is not None else None,
            "previous_value": prev,
            "change_pct": round((value - prev) / prev * 100, 1) if prev else None,
        })
    return {
        "schema_version": SCHEMA_VERSION,
        "generated_at": generated_at,
        "reviewed_at": curated["reviewed_at"],
        "indicator": "preliminary_fatalities",
        "period": period,
        "status": "provisional",
        "superseded": latest is not None and int(latest) >= int(period),
        "eurostat_latest_period": latest,
        "source": {**curated["source"], "source_id": f"ec:dgmove_preliminary_{period}"},
        "values": rows,
    }


def run(output_dir: Path = DEFAULT_OUTPUT, curated_path: Path = CURATED, observations_path: Path | None = None,
        now: Callable[[], str] = utc_now_iso) -> str:
    target = output_dir / FILENAME
    previous = read_json(target)
    try:
        curated = read_json(curated_path)
        observations = read_json(observations_path or output_dir / "observations.json")
        countries = read_json(output_dir / "countries.json")
        if curated is None or observations is None or countries is None:
            raise PreliminaryFailed("curated file, observations.json or countries.json missing or not valid JSON")
        generated_at = now()
        issues = check(curated, observations, countries, generated_at[:10])
        if not issues:
            doc = build(curated, observations, generated_at)
            issues = validate_schema("preliminary", doc)
        for i in issues:
            (log.error if i["level"] == "error" else log.warning)("%s: %s", i["code"], i["message"])
        if any(i["level"] == "error" for i in issues):
            raise PreliminaryFailed(f"{sum(i['level'] == 'error' for i in issues)} validation error(s)")
        if previous and content_hash(previous) == content_hash(doc):
            log.info("Preliminary figures unchanged (%s)", doc["period"])
            return "unchanged"
        output_dir.mkdir(parents=True, exist_ok=True)
        write_atomic(target, doc)
        log.info("Preliminary figures for %s updated (%d values%s)", doc["period"], len(doc["values"]),
                 "; superseded by Eurostat" if doc["superseded"] else "")
        return "success"
    except (PreliminaryFailed, KeyError, TypeError, ValueError, OSError) as exc:
        log.error("Preliminary figures failed (%s): %s. Previous file kept.", type(exc).__name__, exc)
        return "failure"


def table_values(page: str, countries: dict, period: str) -> dict[str, int]:
    """Absolute numbers from the first table of the source page, keyed by this site's geo codes.

    A country without a row can be in the note below it: "In Liechtenstein, there were 2 fatalities in 2025."
    """
    tables = re.findall(r"(?is)<table.*?</table>", page)
    if not tables:
        raise PreliminaryFailed("no table on the source page")
    by_name = {c["name"]: c["geo"] for c in countries["countries"]} | {"EU-27": EU}
    out: dict[str, int] = {}
    for row in re.findall(r"(?is)<tr.*?</tr>", tables[0]):
        cells = [html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", c))).strip()
                 for c in re.findall(r"(?is)<t[hd][^>]*>(.*?)</t[hd]>", row)]
        if len(cells) >= 2 and cells[0] in by_name and re.fullmatch(r"\d+", cells[1]):
            out[by_name[cells[0]]] = int(cells[1])
    text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", page)))
    for name, value in re.findall(rf"In ([A-Z][a-z]+), there (?:were|was) (\d+) fatalit(?:ies|y) in {period}\b", text):
        if name in by_name:
            out.setdefault(by_name[name], int(value))
    return out


def verify(curated_path: Path = CURATED, countries_path: Path = DEFAULT_OUTPUT / "countries.json") -> int:
    """Compare every curated value with the source table. Returns the number of problems."""
    from ..commitments.verify_sources import fetch

    curated, countries = read_json(curated_path), read_json(countries_path)
    try:
        found = table_values(fetch(curated["source"]["url"]).decode("utf-8", "replace"), countries, curated["period"])
    except (PreliminaryFailed, RuntimeError, OSError) as exc:
        print(f"ERROR {curated['source']['url']}: {exc}")
        return 1
    problems = 0
    for geo, value in sorted(curated["values"].items()):
        ok = found.get(geo) == value
        problems += 0 if ok else 1
        print(f"{'OK   ' if ok else 'DIFF '} {geo}: curated {value}, source {found.get(geo, 'not found')}")
    print(f"\n{problems} problem(s)." if problems else "\nEvery value matches the source page.")
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--observations", type=Path, help="Defaults to <output>/observations.json")
    parser.add_argument("--verify", action="store_true", help="Compare the curated values with the source table")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    if args.verify:
        return 1 if verify(countries_path=args.output / "countries.json") else 0
    outcome_ = run(args.output, observations_path=args.observations)
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as fh:
            fh.write(f"preliminary_outcome={outcome_}\n")
    print(f"preliminary_outcome={outcome_}")
    return 1 if outcome_ == "failure" else 0


if __name__ == "__main__":
    sys.exit(main())
