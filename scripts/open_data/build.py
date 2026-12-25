"""Write public/data/csv/ (CSV versions of the published JSON files, and datapackage.json) and catalog.jsonld.

The CSV files are generated, never edited: the JSON files remain the source. datapackage.json
(Frictionless Data Package) describes every file and column for people and programs.
catalog.jsonld describes the datasets for open data portals (see dcat.py).
Comma-separated, UTF-8, a header row, decimal points; an empty cell means no value.

Usage:
    python -m scripts.open_data.build [--data DIR]

The output depends only on the JSON files, so an unchanged input gives unchanged files.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
from pathlib import Path
from typing import Any

from .dcat import catalogue
from .tables import TABLES, Table

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA = ROOT / "public" / "data"
INPUTS = ("observations", "breakdowns", "preliminary", "commitments", "legislation", "countries")
SITE = "https://dalust.github.io/Vision-Zero-Monitor/"
DOI = "10.5281/zenodo.25611788"  # Zenodo data record, all versions
LICENCE = {"name": "CC-BY-4.0", "title": "Creative Commons Attribution 4.0 International",
           "path": "https://creativecommons.org/licenses/by/4.0/"}
SOURCES = {
    "eurostat": {"title": "Eurostat (road accident statistics, CARE database; population)",
                 "path": "https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table"},
    "commission": {"title": "European Commission, DG Mobility and Transport",
                   "path": "https://transport.ec.europa.eu/background/road-safety-statistics-2025_en"},
    "eurlex": {"title": "Publications Office of the European Union (EUR-Lex metadata)", "path": "https://eur-lex.europa.eu/"},
    "documents": {"title": "Official policy documents, linked in each row", "path": SITE + "#/commitments"},
}


def cell(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, list):
        return "|".join(cell(v) for v in value)
    return str(value)


def render(table: Table, docs: dict[str, Any]) -> str:
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    names = [name for name, _, _ in table.columns]
    writer.writerow(names)
    for row in table.rows(docs):
        writer.writerow([cell(row.get(n)) for n in names])
    return out.getvalue()


def datapackage() -> dict[str, Any]:
    return {
        "name": "vision-zero-monitor",
        "title": "Vision Zero Monitor: EU road safety statistics, legislation and commitments",
        "id": f"https://doi.org/{DOI}",
        "homepage": SITE,
        "description": "CSV versions of the data files of Vision Zero Monitor. Cite the official source of a figure first. "
                       "Quoted documents of others keep their own terms; see LICENSE-DATA.md in the repository.",
        "licenses": [LICENCE],
        "sources": list(SOURCES.values()),
        "resources": [{
            "name": t.name, "path": f"{t.name}.csv", "title": t.title, "description": t.description,
            "profile": "tabular-data-resource", "format": "csv", "mediatype": "text/csv", "encoding": "utf-8",
            "dialect": {"delimiter": ",", "header": True},
            "sources": [SOURCES[s] for s in t.sources],
            "schema": {
                "fields": [{"name": n, "type": ty, "description": d} for n, ty, d in t.columns],
                "missingValues": [""],
                # A key column may not be empty in Table Schema; an unmeasured target has no basis.
                **({} if t.name == "commitment_targets" else {"primaryKey": t.key}),
            },
        } for t in TABLES],
    }


def build(data: Path) -> dict[str, str]:
    """Every output file as text, by path below the data directory."""
    docs = {n: json.loads((data / f"{n}.json").read_text(encoding="utf-8")) for n in INPUTS}
    files = {f"csv/{t.name}.csv": render(t, docs) for t in TABLES}
    files["csv/datapackage.json"] = json.dumps(datapackage(), ensure_ascii=False, indent=2) + "\n"
    files["catalog.jsonld"] = json.dumps(catalogue(docs), ensure_ascii=False, indent=2) + "\n"
    return files


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path, default=DEFAULT_DATA)
    data = ap.parse_args(argv).data
    files = build(data)  # all of it before writing anything
    (data / "csv").mkdir(exist_ok=True)
    for name, text in files.items():
        target = data / name
        tmp = target.with_name(f".{target.name}.tmp")
        tmp.write_text(text, encoding="utf-8", newline="")
        os.replace(tmp, target)
    print(f"Wrote {len(files)} files to {data}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
