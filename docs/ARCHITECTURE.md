# Architecture

Vision Zero Monitor is a static-first, open-source platform monitoring Europe's road
safety progress, legislation, policy commitments, and progress towards Vision Zero
(see [SCOPE.md](SCOPE.md)). It has no backend server, database, API keys or paid services.

Sections 1–7 describe the live system (road safety statistics and the 2030 benchmark).
Section 8 describes the legislation and policy-commitment pillars.

The project was created as “EU Road Safety Vision Zero Observatory” and renamed to
Vision Zero Monitor on 2026-10-15; the old repository URL redirects to the new one.

## 1. Repository assessment (2026-10-14)

| Item | Finding |
| --- | --- |
| Existing code | None. The repository contained only a one-line `README.md`. |
| Default branch | `main` |
| Package manager | None present; **npm** chosen (ships with Node, lockfile `package-lock.json`). |
| Framework | None present; recommended stack adopted (React + TypeScript + Vite + Recharts). |
| Python | None present; pipeline written for Python ≥ 3.11 (CI uses 3.12). |
| CI / workflows | None present; three workflows added (`ci.yml`, `update-data.yml`, `deploy.yml`). |
| License | None present; MIT added for code. Data remain under Eurostat reuse terms. |
| Data files | None present; real Eurostat data generated and committed. |

## 2. System diagram

```
 Eurostat dissemination API (JSON-stat 2.0, no key)
   ├─ tran_sf_roadus   road deaths (counts) + by road user, age and sex, CARE via DG MOVE
   ├─ tran_sf_roadve   road deaths by mode of transport
   ├─ tran_sf_roadro   road deaths by type of road
   ├─ demo_gind        average population (rate denominator)
   └─ sdg_11_40        cross-check only (counts + flagged rates)
          │
          ▼
 GitHub Actions: update-data.yml  (Mon 06:00 UTC + manual)
          │
          ▼
 scripts/data_pipeline/fetch.py      HTTP GET, retries, size limit, raw JSON-stat
          │
          ▼
 scripts/data_pipeline/jsonstat.py   JSON-stat → flat cells (value + flag)
 scripts/data_pipeline/transform.py  normalize, explicit nulls, derived rates, status mapping
          │
          ▼
 scripts/data_pipeline/validate.py   JSON Schema + statistical invariants
                                     + cross-source checks + revision/coverage diff
          │ (hard failure → stop, keep previous files)
          ▼
 scripts/data_pipeline/export.py     write to temp dir → atomic replace of public/data/*
          │
          ▼
 git commit (only if content changed) → branch → pull request → CI → merge into main
          │
          ▼
 deploy.yml (workflow_call)          npm ci → test → vite build → GitHub Pages
          │
          ▼
 Public static dashboard  (React; reads ./data/*.json at runtime)
          │  only when the latest reference year changed
          ▼
 release.yml (workflow_call)         version bump → pull request → CI → merge → tag + release → Zenodo DOI
```

The legislation register runs as a separate, independent step in the same workflow:

```
 Publications Office Cellar SPARQL endpoint (EUR-Lex metadata, no key)
          │
          ▼
 scripts/legislation/queries.py   SPARQL: discover acts → details → relations → proposals
 scripts/legislation/sparql.py    HTTP POST, retries, JSON results → rows
 scripts/legislation/build.py     register: acts, lifecycle dates, relations, proposal status
 scripts/legislation/validate.py  JSON Schema + register rules + diff vs last published
 scripts/legislation/run.py       atomic write of public/data/legislation.json (only if changed)
```

A failure in one step never blocks or corrupts the other; each keeps its last valid files.
The legislation page loads `legislation.json` only when opened.

Ingestion, transformation, validation, export and rendering are separate
modules. The frontend never talks to Eurostat; it only reads the committed,
validated JSON files that are deployed alongside it.

## 3. Data model

The pipeline normalizes everything into a single **observation** shape (long format):

```json
{
  "geo": "NL", "geo_name": "Netherlands",
  "indicator": "road_fatalities", "period": "2024", "frequency": "annual",
  "value": 566, "unit": "persons",
  "status": "unknown", "source_flag": null,
  "source_id": "eurostat:tran_sf_roadus",
  "source_url": "https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table",
  "source_published_at": "2026-08-25T21:00:00Z",
  "retrieved_at": "2026-10-14T18:30:00Z"
}
```

Uniqueness key: `(geo, indicator, period, frequency)`.

Entities (generated JSON files in `public/data/`):

| File | Content |
| --- | --- |
| `observations.json` | All observations (EU27_2020 + 27 Member States + Iceland, Liechtenstein, Norway and Switzerland, all available years, 3 indicators). Missing values are explicit `null` with `status: "missing"`. |
| `breakdowns.json` | Deaths by road user, mode of transport, age group, sex and type of road: compact columnar series (values aligned to a shared `periods` list) with category mapping and per-year EU coverage. Loaded optionally; the rest of the site works without it. |
| `countries.json` | Country codes (Eurostat geo codes, e.g. `EL` for Greece), ISO 3166-1 alpha-2 (`GR`), names, and `eu_member`: `true` for the 27 Member States, `false` for Iceland, Liechtenstein, Norway and Switzerland. `eu_member` is the only marker of EU membership; anything that is about the EU must use it. |
| `indicators.json` | Indicator definitions, units, derivation. |
| `metadata.json` | Schema version, `generated_at`, sources (URLs, dataset ids, publication + retrieval timestamps), targets, coverage, validation results, revision summary. |
| `latest.json` | Concise summary: latest EU figures, baseline, target, per-country latest values (with `eu_member`). EU figures, coverage and the benchmark are EU-27 only. |
| `pipeline_status.json` | Outcome of the last recorded pipeline run (written on success *and* failure). |
| `legislation.json` | EU road safety acts and Commission proposals with their lifecycle and relations (section 8). |
| `commitments.json` | Policy commitments with quotes, targets and calculated outcomes (section 8). |
| `preliminary.json` | The Commission's road deaths for the year after Eurostat's latest, as a separate provisional series. |

After every update `scripts/open_data/build.py` writes the CSV versions and their column guide
(`public/data/csv/datapackage.json`, a Frictionless Data Package) from these files; a test fails
if the two differ. It also writes `public/data/catalog.jsonld`, a DCAT-AP 3 catalogue that open
data portals can read, with one dataset each for the statistics, the preliminary figures, the
commitments and the legislation register (`scripts/open_data/dcat.py`). After changing it,
validate it against the
[official SHACL shapes](https://semiceu.github.io/DCAT-AP/releases/3.0.0/shacl/dcat-ap-SHACL.ttl),
e.g. `pyshacl -s dcat-ap-SHACL.ttl -df json-ld public/data/catalog.jsonld`. `build/openData.ts` adds a schema.org `Dataset` description to the page at
build time and serves each schema at its own `$id`. Licences: [LICENSE-DATA.md](../LICENSE-DATA.md).

JSON Schemas for each file live in `schemas/` and are enforced by the pipeline
(`validate.py`) and by CI (`pytest`).

### Three dates

* `period` (reference period): the year the deaths occurred.
* `source_published_at`: Eurostat's `UPDATE_DATA` timestamp for the dataset.
* `retrieved_at`: when the pipeline downloaded the dataset.

## 4. Source assessment (summary)

See [`DATA_SOURCES.md`](DATA_SOURCES.md) for full detail.

| Source | Machine-readable | Used for |
| --- | --- | --- |
| Eurostat `tran_sf_roadus` | Yes (API) | Primary: annual road deaths, EU27 + Member States + IS, LI, NO, CH, 1999→ |
| Eurostat `tran_sf_roadve`, `tran_sf_roadro` | Yes (API) | Breakdowns by mode of transport and type of road |
| Eurostat `demo_gind` (AVG) | Yes (API) | Denominator for rates per million |
| Eurostat `sdg_11_40` | Yes (API) | Cross-check of counts and rates (warnings only) |
| DG MOVE / ERSO statistics pages | Partly (one `.xlsx`; next-year figures in an HTML table on the news page) | Next-year figures curated by hand as a separate preliminary series (`preliminary.json`) |

## 5. Deployment design

* **Hosting:** GitHub Pages via the official Actions flow
  (`configure-pages` → `upload-pages-artifact` → `deploy-pages`).
* **Base path:** relative (`./`, the Vite default here). One build works at
  `https://dalust.github.io/Vision-Zero-Monitor/`, on a custom domain, or under any
  repository name. (Builds with an absolute base broke briefly when the repository was
  renamed, because asset URLs still pointed at the old path; relative URLs prevent that.)
  `VITE_BASE_PATH` can still force an absolute base for other hosts.
* **Routing:** hash-based (`#/countries/NL`) so deep links never 404 on Pages.
* **Ordering:** data are merged into `main` first; the site is then built from
  that commit. `main` is protected by a ruleset (pull request and the three CI
  checks required, no bypass), and `GITHUB_TOKEN` cannot be a bypass actor, so the
  workflows commit to a branch and `scripts/ci/merge-via-pr.sh` opens a pull
  request, waits for the `ci.yml` run that the pull request triggers and merges once
  it passes. GitHub holds that run until someone approves it when the pull request
  is opened with `GITHUB_TOKEN`, so the workflows act as the repository's data bot
  GitHub App when one is set up (README, "Releases"); a run held anyway makes the
  workflow fail with that message, and the pull request is approved and merged by
  hand. The `update-data` workflow then calls `deploy.yml` as a reusable workflow,
  because a merge made with `GITHUB_TOKEN` triggers no deploy of its own; a merge
  made as the App does, so the same commit is then deployed twice, one run after the
  other. Merges by people trigger `deploy.yml` directly.
* **Releases:** `release.yml` (manual, or called by `update-data` after a deploy that
  brought a new reference year) bumps the version in `CITATION.cff` and
  `package.json`, merges that through a pull request once `ci.yml` passes on it, and
  tags the merge commit and publishes a GitHub release.
  Zenodo archives each release with its own DOI (metadata from `.zenodo.json`).
* **Data record:** `zenodo-data.yml` runs after every release. `scripts/zenodo/bundle.py` packs the data
  files from the release tag (JSON checked against the schemas, CSV, column guide, methodology, licence), and
  `scripts/zenodo/publish.py` adds them as a new version of one Zenodo dataset record. It checks the
  uploaded files and fields on the draft before publishing, because a published record cannot be deleted.
* **First deployment:** a real, validated dataset is committed in the repository,
  so the very first deploy works before any scheduled run.
* **Failure isolation:** the build only ever reads committed data; a failed
  pipeline run never touches `observations.json` etc.

## 6. Failure behaviour

1. Fetch errors, schema errors or hard validation failures abort the run before
   any data file is replaced.
2. Files are written to a temporary directory and moved into place with
   `os.replace` only after validation passes.
3. `pipeline_status.json` records `last_outcome: "failure"` and the error message;
   the workflow commits it so the dashboard can display the failed run, then
   exits non-zero so the run is red in GitHub Actions.
4. The workflow's `alert` job opens a GitHub issue labelled `data-refresh-failure`
   when the refresh or its deploy fails (commenting on it if already open) and
   closes it after the next successful run (`scripts/ci/refresh-alert.sh`).
5. If the regenerated data are byte-identical (ignoring retrieval timestamps),
   nothing is committed; the site is redeployed only to show the new “last checked” date.

## 7. Limitations

* Official EU road-death statistics are **annual**, published with a lag of
  roughly 18–20 months by Eurostat. Weekly runs detect updates; they do not
  produce weekly figures.
* Eurostat publishes no observation status flag for death counts. These
  values are mapped to `status: "unknown"` (see METHODOLOGY.md).
* Eurostat publishes per-million rates in `tran_sf_roadus` as whole numbers only, and
  until its November 2026 release the EU aggregate did not match its own counts (see
  DATA_SOURCES.md). Rates are therefore derived from counts and official average
  population, and cross-checked against `sdg_11_40`.
* The Commission's figures for the year after Eurostat's latest are curated by hand
  (`data/curated/preliminary_fatalities.json` → `scripts/preliminary/build.py` →
  `public/data/preliminary.json`), shown as a separate provisional series and never
  merged into `observations.json`; the weekly update marks them superseded once
  Eurostat publishes the year.
* Serious injuries (part of the 2030 target) are not covered.
* Pipeline status shown on the site is the last *recorded* outcome; runs whose
  outcome and data did not change are not committed (see METHODOLOGY.md).
* The statistics cover the EU-27 plus Iceland, Liechtenstein, Norway and Switzerland, which
  are never part of EU totals, coverage or the benchmark; preliminary figures are EU-27
  only; the legislation register covers EU-level acts only; commitments
  cover EU and global documents and 12 national strategies.

## 8. Legislation and policy commitments

### Legislation

Implemented as described in section 2 and METHODOLOGY.md ("Legislation register").

* **Data model** (`schemas/legislation.schema.json`): a `source` block (publisher,
  endpoint, selection rule, EuroVoc concept, curated additions with reasons, retrieval
  time, licence), a `summary`, `acts[]` and `proposals[]`.
  * *Act:* CELEX, title, type, adoption date, entry-into-force dates, transposition
    deadlines, in-force flag, end of validity, ELI, EUR-Lex URL, inclusion basis
    (`eurovoc` or `curated` with reason), originating proposal, and related acts
    (amended by, amends, repealed by, repeals, replaced by, replaces, pending amendment
    proposals).
  * *Proposal:* CELEX, COM reference, title, type, date sent, status
    (`adopted`/`open`/`closed_without_act`), `status_note` for doubtful statuses,
    adopting acts and acts it would amend.
* **Tests** replay saved SPARQL responses (`tests/fixtures/legislation_2026-10-15/`),
  so the suite runs offline.

### Policy commitments (implemented: EU, global and national)

Commitments are published as documents, not data, so they are curated by hand in
`data/curated/commitments.json` (schema `commitments_curated`). Each entry carries a
verbatim quote, its location and a link to the official document;
`scripts/commitments/verify_sources.py` (needs network) re-checks every quote; the workflow
`verify-commitments.yml` runs it every month and opens an issue on a problem. Sources that
refuse GitHub's servers can be checked by hand (`data/curated/manual_source_checks.json`).

```
 data/curated/commitments.json   (reviewed by hand)      public/data/observations.json
                 └──────────────┬───────────────────────────────┘
                                ▼
 scripts/commitments/build.py    rules + schema, target values and outcomes
                                ▼
 public/data/commitments.json    (schema `commitments`; rewritten only when content changes)
```

* *Commitment:* id, title, issuer, level (eu/global/national), scope, form, nature (text,
  incl. legal force), date, sources[] (role, reference, date, URL, location, quote),
  targets[].
* *Target:* indicator, reduction, baseline year, target year, measure (geo + indicator in
  `observations.json`) or a reason why it is not measured, scope note, monitoring baselines
  used by the Commission, and the calculated `outcomes[]`.
* The build runs in `update-data.yml` after the statistics step, so outcomes always use
  the latest published figures. The page loads `commitments.json` only when opened.
