"""Pack the data files of one release for its own Zenodo record (a dataset, next to the software record).

Reads a checkout of the release tag, never the working copy of main, so the archive holds
exactly the released data. Every JSON file is validated against its schema first.
"""

from __future__ import annotations

import csv
import io
import json
import re
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import jsonschema

DATA_FILES = ("observations", "breakdowns", "preliminary", "commitments", "legislation",
              "countries", "indicators", "latest", "metadata")
DOCS = ("METHODOLOGY.md", "DATA_SOURCES.md")
SITE = "https://dalust.github.io/Vision-Zero-Monitor/"
TITLE = "Vision Zero Monitor: data on EU road safety statistics, legislation and commitments"
LICENCE_NOTE = "see LICENSE-DATA.md in the repository."


class BundleError(Exception):
    pass


@dataclass
class Bundle:
    archive: Path
    readme: Path
    metadata: dict[str, Any]


def _years(root: Path) -> tuple[int, int, list[int]]:
    data = root / "public" / "data"
    with (data / "csv" / "observations.csv").open(encoding="utf-8") as f:
        years = {int(r["period"]) for r in csv.DictReader(f)}
    with (data / "csv" / "preliminary.csv").open(encoding="utf-8") as f:
        preliminary = {int(r["period"]) for r in csv.DictReader(f) if r["superseded"] != "true"}
    return min(years), max(years), sorted(preliminary)


def _geography(root: Path) -> str:
    """Read from the release itself: an older one has only the EU-27."""
    countries = json.loads((root / "public/data/countries.json").read_text(encoding="utf-8"))["countries"]
    others = [c["name"] for c in countries if not c["eu_member"]]
    if not others:
        return "the EU-27 total and the 27 Member States"
    return ("the EU-27 total, the 27 Member States and "
            f"{len(others)} countries that are not EU Member States ({', '.join(others)})")


def _package(root: Path, version: str) -> dict[str, Any]:
    """The column guide, with the version of this archive."""
    pkg = json.loads((root / "public/data/csv/datapackage.json").read_text(encoding="utf-8"))
    if LICENCE_NOTE not in pkg["description"]:
        raise BundleError("datapackage.json no longer points to LICENSE-DATA.md")
    pkg["description"] = pkg["description"].replace(LICENCE_NOTE, "see LICENSE-DATA.md in this archive.")
    return {"name": pkg.pop("name"), "title": pkg.pop("title"), "version": version, **pkg}


def _row_count(path: Path) -> int:
    with path.open(encoding="utf-8", newline="") as f:
        return sum(1 for _ in csv.reader(f)) - 1


def _readme(root: Path, version: str, pkg: dict[str, Any], software_doi: str) -> str:
    csv_dir = root / "public/data/csv"
    meta = json.loads((root / "public/data/metadata.json").read_text(encoding="utf-8"))
    first, last, preliminary = _years(root)
    cell = lambda s: str(s).replace("|", "\\|").replace("\n", " ")  # noqa: E731
    tables = "\n".join(f"| `{r['path']}` | {_row_count(csv_dir / r['path']):,} | {r['title']}. {r['description']} |"
                       for r in pkg["resources"])
    columns = "\n\n".join(
        f"### `{r['path']}`\n\n| Column | Type | Meaning |\n| --- | --- | --- |\n"
        + "\n".join(f"| `{c['name']}` | {c['type']} | {cell(c['description'])} |" for c in r["schema"]["fields"])
        for r in pkg["resources"])
    status = "\n".join(f"- `{k}`: {v}" for k, v in meta["status_vocabulary"].items())
    years = ", ".join(map(str, preliminary))
    extra = f", plus preliminary figures for {years}" if preliminary else ""
    caution = (f"- `preliminary.csv` holds provisional figures for {years} from the European Commission. Keep them\n"
               "  apart from `observations.csv`; they can still change.\n") if preliminary else ""
    return f"""# Vision Zero Monitor: data files, version {version}

EU road safety statistics, legislation and policy commitments, compiled from official sources only.
Every statistic comes with its source and status; retrieval dates are in `json/metadata.json`.
Missing values are empty (CSV) or `null` (JSON), never zero, and this project does not fill them in.
Values that Eurostat itself estimated are marked `estimated`.

- **Coverage:** {_geography(root)}, {first}–{last}{extra}.
- **Statistics retrieved:** {meta['generated_at'][:10]}.
- **Made with:** Vision Zero Monitor, https://doi.org/{software_doi}
- **Website:** {SITE}

## Files in the archive

| Folder | Contents |
| --- | --- |
| `csv/` | {len(pkg['resources'])} tables (UTF-8, comma-separated) and `datapackage.json`, their machine-readable description (Frictionless Data Package) |
| `json/` | The files the website uses. `commitments.json` also has the quotes from the policy documents; `metadata.json` lists sources, licences and quality checks |
| `schemas/` | A JSON Schema for each file in `json/` |
| `docs/` | Methodology and data sources. Some links in these documents only work in the source repository |
| `LICENSE-DATA.md` | Full licence terms. The paths in it are those of the source repository |

| Table | Rows | Contents |
| --- | --- | --- |
{tables}

## Before you use the data

- Road deaths come from Eurostat. Rates per million inhabitants, percentages and target values are
  calculated by this project; do not present them as published by Eurostat or the Commission.
{caution}- Translations of quotes marked as unofficial are this project's own.

Status of a value:

{status}

## Licence and credit

The data files compiled by this project are licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The statistics are © European Union,
reused with acknowledgement. Quotes from documents of national governments, the United Nations and
others are not ours to license: the terms of each publisher apply.

Cite the official source of a figure first, then this dataset with the DOI on its Zenodo page:

> Source: Eurostat, dataset `tran_sf_roadus`, via Vision Zero Monitor, data files version {version}, CC BY 4.0.

## Columns

{columns}
"""


def record_metadata(root: Path, version: str, released: str, software_doi: str) -> dict[str, Any]:
    """Fields of the Zenodo record; creators and keywords are those of the software record."""
    software = json.loads((root / ".zenodo.json").read_text(encoding="utf-8"))
    meta = json.loads((root / "public/data/metadata.json").read_text(encoding="utf-8"))
    first, last, preliminary = _years(root)
    extra = (f", plus the European Commission's preliminary road deaths for {', '.join(map(str, preliminary))} "
             "as a separate series") if preliminary else ""
    datasets = sorted({s["dataset"] for s in meta["sources"] if s["publisher"].startswith("Eurostat") and s["role"] != "cross_check"})
    return {
        "title": TITLE,
        "upload_type": "dataset",
        "description": (
            "<p>EU road safety statistics, legislation and policy commitments, compiled from official sources only: "
            "Eurostat, the European Commission, EUR-Lex and official policy documents. The files cover "
            f"{_geography(root)} from {first} to {last}{extra}.</p>"
            "<p>The archive contains CSV tables with a machine-readable description of every column, the same data as "
            "JSON files with their schemas, the quotes from the policy documents, and the methodology. Every statistic "
            "comes with its source and status. Missing values stay empty and are not filled in.</p>"
            "<p>Rates, percentages and target values are calculated by this project and are not published by Eurostat "
            "or the Commission. Cite the official source of a figure first.</p>"
            "<p><strong>Licence:</strong> the data files compiled by this project are CC BY 4.0. Statistics © European "
            "Union, reused with acknowledgement. Quotes from documents of national governments, the United Nations and "
            "others keep the terms of their publishers; see LICENSE-DATA.md in the archive.</p>"),
        "creators": software["creators"],
        "keywords": software["keywords"],
        "access_right": "open",
        "license": "cc-by-4.0",
        "publication_date": released,
        "version": version,
        "language": "eng",
        "related_identifiers": [
            {"identifier": software_doi, "relation": "isCompiledBy", "resource_type": "software"},
            *({"identifier": f"10.2908/{d}", "relation": "isDerivedFrom", "resource_type": "dataset"} for d in datasets),
            {"identifier": SITE, "relation": "isDocumentedBy", "resource_type": "other"},
        ],
    }


def build(root: Path, version: str, released: str, software_doi: str, out: Path) -> Bundle:
    cff = (root / "CITATION.cff").read_text(encoding="utf-8")
    if not re.search(rf"^version: {re.escape(version)}$", cff, flags=re.M):
        raise BundleError(f"the checkout in {root} is not version {version}")
    data = root / "public" / "data"
    files: dict[str, bytes] = {}
    for name in DATA_FILES:
        schema = (root / "schemas" / f"{name}.schema.json").read_bytes()
        content = (data / f"{name}.json").read_bytes()
        try:
            jsonschema.validate(json.loads(content), json.loads(schema))
        except jsonschema.ValidationError as exc:
            raise BundleError(f"{name}.json does not match its schema: {exc.message}") from exc
        files[f"json/{name}.json"], files[f"schemas/{name}.schema.json"] = content, schema
    pkg = _package(root, version)
    for resource in pkg["resources"]:
        files[f"csv/{resource['path']}"] = (data / "csv" / resource["path"]).read_bytes()
    files["csv/datapackage.json"] = (json.dumps(pkg, ensure_ascii=False, indent=1) + "\n").encode()
    files["LICENSE-DATA.md"] = (root / "LICENSE-DATA.md").read_bytes()
    for doc in DOCS:
        files[f"docs/{doc}"] = (root / "docs" / doc).read_bytes()
    files["README.md"] = _readme(root, version, pkg, software_doi).encode()

    out.mkdir(parents=True, exist_ok=True)
    name = f"vision-zero-monitor-data-{version}"
    archive, readme = out / f"{name}.zip", out / "README.md"
    readme.write_bytes(files["README.md"])
    stamp = tuple(map(int, released.split("-"))) + (0, 0, 0)
    with zipfile.ZipFile(archive, "w") as z:
        for path in sorted(files):  # fixed order and dates: the same release gives the same archive
            info = zipfile.ZipInfo(f"{name}/{path}", stamp)
            info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(info, files[path])
    return Bundle(archive, readme, record_metadata(root, version, released, software_doi))
