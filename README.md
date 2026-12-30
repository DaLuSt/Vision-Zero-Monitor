# Vision Zero Monitor

**Open-source platform monitoring Europe's road safety progress, legislation, policy commitments, and progress towards Vision Zero.**

**🌐 Live site: [dalust.github.io/Vision-Zero-Monitor](https://dalust.github.io/Vision-Zero-Monitor/)**

[![Deploy to GitHub Pages](https://github.com/DaLuSt/Vision-Zero-Monitor/actions/workflows/deploy.yml/badge.svg)](https://github.com/DaLuSt/Vision-Zero-Monitor/actions/workflows/deploy.yml)
[![Update data](https://github.com/DaLuSt/Vision-Zero-Monitor/actions/workflows/update-data.yml/badge.svg)](https://github.com/DaLuSt/Vision-Zero-Monitor/actions/workflows/update-data.yml)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.23437733.svg)](https://doi.org/10.5281/zenodo.23437733)

Vision Zero is the EU's long-term ambition of moving close to zero road deaths by 2050, with an
interim objective of halving road deaths and serious injuries between 2020 and 2030.
Vision Zero Monitor brings together the evidence needed to follow that journey: what is
happening on the roads, which rules apply, and what governments have committed to. Every
figure and every claim links back to an official source.

* **Static site** (React + TypeScript + Vite + Recharts) on GitHub Pages: no backend, no API keys, no analytics.
* **Reproducible data pipeline** (Python) pulls official data every Monday, validates it, and commits versioned JSON.
* **Every figure is traceable**: each observation carries its source, status flag, publication date and retrieval date.

> Official fatality statistics are published periodically. This dashboard checks for
> updated data weekly; the underlying figures are not necessarily weekly.

## Scope and status

| Pillar | What it covers | Status |
| --- | --- | --- |
| **Road safety progress** | Official road deaths for the 27 EU Member States and for Iceland, Liechtenstein, Norway and Switzerland (not EU Member States), rates per million, trends since 1999, deaths by road user, mode of transport, age, sex and type of road | ✅ Live |
| **Progress towards Vision Zero** | 2030 fatality benchmark (−50 %) measured from 2019 as in the Commission's own monitoring, progress share and an analytical straight-line path | ✅ Live (fatalities only; serious injuries not yet covered) |
| **Legislation** | EU road safety acts and pending Commission proposals: adoption, entry into force, in-force status, transposition deadlines, amendments and repeals, linked to EUR-Lex | ✅ Live (EU acts) |
| **Policy commitments** | EU, global and national targets and declarations, quoted from the official texts and compared with the official figures | ✅ Live (EU, global and national strategies: ES, PL, DE, NL, SE, AT, HR, CZ, SI, SK, LV, EE) |

Geographic coverage of the statistics today: the **27 EU Member States, plus Iceland,
Liechtenstein, Norway and Switzerland** (not EU Member States). The last four are never part
of EU totals, ranks or targets. Extending the coverage to
candidate countries is planned where comparable official data exist. Planned
pillars follow the same rules as the statistics: official sources only, provenance on
every item, and no interpretation presented as fact. See [docs/SCOPE.md](docs/SCOPE.md).

### Live pages

[Overview](https://dalust.github.io/Vision-Zero-Monitor/) ·
[Countries](https://dalust.github.io/Vision-Zero-Monitor/#/countries) ·
[Road users](https://dalust.github.io/Vision-Zero-Monitor/#/road-users) ·
[Chart builder](https://dalust.github.io/Vision-Zero-Monitor/#/charts) ·
[Data explorer](https://dalust.github.io/Vision-Zero-Monitor/#/explorer) ·
[Legislation](https://dalust.github.io/Vision-Zero-Monitor/#/legislation) ·
[Commitments](https://dalust.github.io/Vision-Zero-Monitor/#/commitments) ·
[Methodology](https://dalust.github.io/Vision-Zero-Monitor/#/methodology) ·
[Sources](https://dalust.github.io/Vision-Zero-Monitor/#/sources) ·
[Open data files](https://dalust.github.io/Vision-Zero-Monitor/#/data)

| Question | Where |
| --- | --- |
| How many people die on EU roads? | Overview KPI cards (latest reference year, EU27) |
| How has this changed? | EU trend chart (1999→), deaths or per million inhabitants |
| What is the picture for one country? | Country pages (e.g. [Netherlands](https://dalust.github.io/Vision-Zero-Monitor/#/countries/NL)): deaths and rate with the EU comparison, who dies and, for Member States, the rank, EU commitments and the national strategy covering the country, upcoming transposition deadlines |
| Which Member States have the highest rates? | Countries: sortable table + per-country detail. Ranks are for Member States only; the other four countries are listed separately |
| Who dies: pedestrians, cyclists, motorcyclists…? | [Road users](https://dalust.github.io/Vision-Zero-Monitor/#/road-users): deaths by road user, mode of transport, age, sex and type of road, latest year and trends, per country |
| How does my country compare? | [Chart builder](https://dalust.github.io/Vision-Zero-Monitor/#/charts): graphs for the EU total and any country, for all deaths or one group (e.g. cyclists), as deaths, per million or index 2019 = 100; PNG/CSV download; shareable link |
| Is the EU on course for 2030? | 2030 benchmark (−50 %) from 2019, progress share, linear analytical path; both baselines (2019 and the stated 2020) on the commitments page |
| Which EU road safety rules apply, and what is in the pipeline? | [Legislation](https://dalust.github.io/Vision-Zero-Monitor/#/legislation): acts in force, pending Commission proposals, upcoming transposition deadlines, searchable register with links to EUR-Lex |
| What have the EU and Member States committed to, and how do the figures compare? | [Commitments](https://dalust.github.io/Vision-Zero-Monitor/#/commitments): EU, global and national targets quoted word for word, target values next to official figures, chart of EU road deaths against every measurable target |
| Where are data incomplete or uncertain? | Status badges, data freshness panel, validation warnings, data explorer + CSV |

## Data sources

| Dataset | Use |
| --- | --- |
| Eurostat [`tran_sf_roadus`](https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table) (CARE / DG MOVE) | Road deaths, EU27 + Member States + Iceland, Liechtenstein, Norway, Switzerland; deaths by road user, age and sex |
| Eurostat [`tran_sf_roadve`](https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadve/default/table) | Deaths by mode of transport |
| Eurostat [`tran_sf_roadro`](https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadro/default/table) | Deaths by type of road (urban, rural, motorway) |
| Eurostat [`demo_gind`](https://ec.europa.eu/eurostat/databrowser/view/demo_gind/default/table) (`AVG`) | Average population → rates per million |
| Eurostat [`sdg_11_40`](https://ec.europa.eu/eurostat/databrowser/view/sdg_11_40/default/table) | Independent cross-check |
| European Commission, [road safety statistics for 2025](https://transport.ec.europa.eu/news-events/news/road-safety-statistics-2025-confirm-drop-eu-road-deaths-2026-10-27_en) | Preliminary 2025 road deaths, shown separately as provisional; curated in `data/curated/preliminary_fatalities.json` |
| Official policy documents (Commission, Council, UN, national governments; listed in [DATA_SOURCES.md §7](docs/DATA_SOURCES.md)) | Policy commitments: verbatim quotes and targets, curated in `data/curated/commitments.json` |
| Publications Office of the EU, [Cellar SPARQL endpoint](https://publications.europa.eu/webapi/rdf/sparql) (EUR-Lex metadata) | Legislation register: acts indexed EuroVoc “road safety” + curated additions |

Details: [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) (including candidate sources for the
planned pillars). Definitions and calculations: [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
Design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Manual spot-check against the sources:
[docs/DATA_REVIEW_CHECKLIST.md](docs/DATA_REVIEW_CHECKLIST.md). Screen-reader review:
[docs/ACCESSIBILITY_REVIEW_CHECKLIST.md](docs/ACCESSIBILITY_REVIEW_CHECKLIST.md). Scope and roadmap:
[docs/SCOPE.md](docs/SCOPE.md). National open data on road safety (not used yet):
[docs/NATIONAL_OPEN_DATA.md](docs/NATIONAL_OPEN_DATA.md). Plan and status: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

## Requirements

* Node.js ≥ 20 (CI uses 22) and npm
* Python ≥ 3.11 (CI uses 3.12)

## Local development

```bash
# Frontend
npm ci
npm run dev            # http://localhost:5173
npm test               # Vitest unit/component tests
npm run typecheck
npm run build          # production build in dist/
npm run preview

# Optional end-to-end smoke tests (after npm run build)
npx playwright install chromium   # or set PLAYWRIGHT_CHROMIUM_PATH to an existing Chromium
npm run test:e2e
# In another browser, as CI also does (webkit is the engine of Safari):
npx playwright install firefox webkit
E2E_BROWSER=firefox npm run test:e2e
E2E_BROWSER=webkit npm run test:e2e

# Data pipeline
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.lock
python -m pytest                                   # offline, uses saved real API responses
python -m scripts.data_pipeline.run                # fetch live data → public/data/
python -m scripts.data_pipeline.run --save-raw data/raw     # also keep raw responses
python -m scripts.data_pipeline.run --from-raw tests/fixtures/eurostat_2026-10-14  # offline replay

# Legislation register (EUR-Lex metadata via SPARQL)
python -m scripts.legislation.run                  # query live → public/data/legislation.json
python -m scripts.legislation.run --from-raw tests/fixtures/legislation_2026-10-15  # offline replay

# Policy commitments (curated) → targets measured against the official figures
python -m scripts.commitments.build
python -m scripts.commitments.verify_sources       # re-check every quote (network, needs pdftotext)

# Preliminary Commission figures (curated)
python -m scripts.preliminary.build
python -m scripts.preliminary.build --verify       # compare with the Commission's table (network)
```

Both pipelines exit `0` when data were updated or unchanged and `1` on failure. On
failure existing data files are never replaced by partial or invalid output (the
statistics pipeline records the failure in `public/data/pipeline_status.json`).

## Repository layout

```
.github/workflows/   ci.yml · update-data.yml (weekly) · deploy.yml (Pages) · release.yml ·
                     verify-commitments.yml (monthly quote check)
docs/                SCOPE · ARCHITECTURE · DATA_SOURCES · METHODOLOGY · IMPLEMENTATION_PLAN ·
                     NATIONAL_OPEN_DATA · review checklists (data, accessibility)
schemas/             JSON Schemas for every public data file
scripts/data_pipeline/
  config.py          sources, geography, indicators, target, breakdown mapping, thresholds
  fetch.py           HTTP retrieval (retries, size limit)
  jsonstat.py        defensive JSON-stat parser
  transform.py       normalisation, derived rates, status mapping, summaries
  breakdowns.py      deaths by road user, mode, age, sex and road type (grouped, coverage-aware)
  validate.py        schema, statistical, cross-source and revision checks
  export.py          atomic file writes
  run.py             orchestration / CLI
scripts/legislation/ EUR-Lex metadata → legislation.json (SPARQL queries, register, validation, CLI)
scripts/commitments/ curated commitments + observations → commitments.json; quote verification
scripts/preliminary/ curated Commission figures for the next year → preliminary.json; --verify
scripts/release/     version bump for the release workflow
scripts/ci/          workflow scripts: merge through a pull request, failure and quote alerts
data/curated/        hand-curated, reviewed inputs (commitments.json, preliminary_fatalities.json,
                     manual_source_checks.json)
scripts/open_data/   CSV versions and column guide (public/data/csv/), generated from the JSON
build/               Vite plugin: dataset description (schema.org) and public schema addresses
public/data/         published, validated JSON (versioned in Git); csv/ holds the CSV versions
src/                 React app (components/, features/, lib/, types/)
tests/               pytest suite + saved Eurostat and SPARQL responses
e2e/                 Playwright smoke tests, axe accessibility scans and keyboard checks
```

## Deployment (GitHub Pages)

One-time repository settings:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Actions → General → Workflow permissions:** the workflows declare
   their own minimal `permissions:`; the data job needs `contents: write` and
   `pull-requests: write`, because it merges its commit into the protected `main` through a
   pull request (see "Data bot GitHub App" under [Releases](#releases)). The alert job needs `issues: write`
   (declared in the workflow) to open the failure issue.
3. Merge to `main`. `deploy.yml` runs on every push to `main`: it runs the Python and
   frontend tests, builds the site and deploys it.
4. Optional: **Actions → Update data → Run workflow** to trigger a refresh manually.

The build uses relative asset URLs, so the same build works at
`https://dalust.github.io/Vision-Zero-Monitor/`, on a custom domain, or under any
other repository name, without reconfiguration. A validated dataset is committed in
`public/data/`, so a first deployment works before any scheduled run. To force an
absolute base path, build with `VITE_BASE_PATH=/your/path/ npm run build`.

## How the weekly refresh works

`update-data.yml` runs every **Monday 06:00 UTC** and on demand:

1. Fetch the five Eurostat datasets and query EUR-Lex metadata for the legislation
   register (raw responses uploaded as a 30-day artifact).
2. Parse JSON-stat, normalise to observations and breakdowns, derive rates, map status flags.
3. Validate (schemas, invariants, cross-checks, revisions vs. the last published data).
4. If the content hash is unchanged → no commit; the site is only redeployed with a new
   “last checked” date.
5. If changed and valid → run the test suite, commit `public/data/` to a branch, open a
   pull request, run CI on it and merge it into `main` once CI passes
   (`scripts/ci/merge-via-pr.sh`), then call `deploy.yml`. `main` is protected by a ruleset
   that requires a pull request and the three CI checks, also for the workflows.
6. If anything fails → previous data kept, failure recorded in
   `pipeline_status.json` (committed and deployed so the site shows it), job fails red.
   The statistics, the legislation register, the commitments and the preliminary figures are
   separate steps: a failure in one does not stop the others from updating.
7. A failed refresh or deploy opens a GitHub issue labelled `data-refresh-failure`
   (or comments on the one already open); the next successful run closes it.
   Watch the repository's issues to get these alerts by email.

## Releases

Releases are made by the **Release** workflow (`.github/workflows/release.yml`); every published
release is archived on Zenodo with its own DOI, using the metadata in `.zenodo.json`.

* **By hand:** Actions → Release → Run workflow, then choose `minor`, `patch` or `major` (or type an
  exact version).
* **Automatically:** when the weekly data update finds a new reference year (for example Eurostat
  adding 2025), it makes a minor release after the site is deployed, so each data year has a citable
  version.

The workflow bumps the version in `CITATION.cff` and `package.json` (`scripts/release/prepare.py`) on
the tip of `main` and merges that commit through a pull request once the full CI suite passes on it,
like the data update. It then tags the merge commit and publishes the release with notes generated
from the merged pull requests (the workflows' own data and version pull requests are left out).

**Data record on Zenodo.** Zenodo's GitHub link archives each release as *software* (MIT). The workflow
**Publish data on Zenodo** (`.github/workflows/zenodo-data.yml`) also publishes the data files of the
release as a *dataset* (CC BY 4.0) with its own DOI. It runs after every release, however that was made, and
can be run by hand for one tag; a version that is already on Zenodo is left alone. One-time setup:

1. On Zenodo: **your account → Applications → Personal access tokens → New token**, scopes
   `deposit:write` and `deposit:actions`. The token gives access to all uploads of that account, so
   use it only here.
2. In this repository: **Settings → Secrets and variables → Actions → Secrets**: add `ZENODO_TOKEN`.

Without the secret the workflow ends with a warning and publishes nothing.

**Data bot GitHub App.** GitHub holds CI on pull requests opened with the built-in `GITHUB_TOKEN`
until someone approves it, so the data and release workflows open and merge their pull requests as
a small GitHub App owned by the repository owner when one is set up:

1. **Settings → Developer settings → GitHub Apps → New GitHub App** (on the owner's account). Any
   name, e.g. "Vision Zero Monitor data bot"; homepage: the repository URL; untick **Webhook →
   Active**. Repository permissions: **Contents: Read and write**, **Pull requests: Read and
   write**, **Actions: Read-only** (Metadata: Read-only is added automatically). "Only on this
   account". Create it.
2. On the App's page, note the **Client ID** and **Generate a private key** (a `.pem` file is
   downloaded).
3. **Install App** → this repository only.
4. In this repository: **Settings → Secrets and variables → Actions** → **Variables**: add
   `DATA_BOT_CLIENT_ID` = the Client ID; **Secrets**: add `DATA_BOT_PRIVATE_KEY` = the full contents
   of the `.pem` file. Then delete the downloaded file.

The App is not a bypass actor: its pull requests still need the three CI checks. Without the
variable, the workflows fall back to `GITHUB_TOKEN` (the setting **Settings → Actions → General →
Allow GitHub Actions to create and approve pull requests** must then be on); if GitHub holds CI on
such a pull request, the run fails with that message: approve the CI run on the pull request and
merge it once it passes. A merge made as the App also triggers `deploy.yml` by itself, so a data
update then deploys the same commit twice (one after the other); that is harmless.

## Known limitations

* Statistics are annual with a lag; the latest reference year (2024 as of Dec 2026)
  ended almost two years ago. The European Commission's figures for the following year (2025),
  published before Eurostat's, are shown separately as **preliminary** on the overview
  and country pages (curated in `data/curated/preliminary_fatalities.json`); they are
  not used in charts, rankings or target calculations.
* The statistics cover the 27 EU Member States, plus Iceland, Liechtenstein, Norway and
  Switzerland (not EU Member States). Candidate countries are not yet included.
* Small countries have few road deaths a year, so their rates and percentages can change a
  lot by chance. Eurostat gives no breakdown for the road deaths in Liechtenstein.
* Eurostat publishes no status flags for death counts, so they display as
  “No status flag” rather than “final”.
* The fatality benchmark does not cover the serious-injury half of the 2030 objective.
* Rates per million are derived from counts and average population, because Eurostat
  publishes them in `tran_sf_roadus` as whole numbers only (see DATA_SOURCES.md).
* EU breakdowns are comparable only from 2016 (by type of road from 2020: Malta did not report 2019).
* The dashboard shows when the sources were last checked successfully and the most recent
  *recorded* pipeline run; unchanged runs are not
  committed (full history is in GitHub Actions).
* The legislation register covers EU-level acts only. It shows dates and statuses as
  recorded in EUR-Lex metadata, not the stage of a proposal in Parliament or Council, and
  it does not assess Member State compliance. Its selection follows the Publications
  Office's “road safety” indexing plus a short curated list.
* Policy commitments cover EU and global documents and national strategies for Spain, Poland,
  Germany, the Netherlands, Sweden, Austria, Croatia, Czechia, Slovenia, Slovakia, Latvia
  and Estonia only so far. Serious-injury targets cannot be measured: no official EU-wide MAIS3+
  series exists yet (see [DATA_SOURCES.md](docs/DATA_SOURCES.md) §8).

## Contributing

Issues and pull requests are welcome. New data sources need a source assessment in
[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) and, for the planned pillars, must follow the
principles in [docs/SCOPE.md](docs/SCOPE.md).

## Citing

Cite the official source of a figure first (for example Eurostat `tran_sf_roadus`). To cite
this project, use [`CITATION.cff`](CITATION.cff) (GitHub: “Cite this repository”). Each GitHub
release is archived on Zenodo with a DOI: version 1.2.0 is
[10.5281/zenodo.25632251](https://doi.org/10.5281/zenodo.25632251), version 1.1.0 is
[10.5281/zenodo.25578733](https://doi.org/10.5281/zenodo.25578733), version 1.0.0 is
[10.5281/zenodo.23437734](https://doi.org/10.5281/zenodo.23437734), and
[10.5281/zenodo.23437733](https://doi.org/10.5281/zenodo.23437733) always points to the latest version.

The data files of each release also have their own record (dataset, CC BY 4.0); cite this one if you used the
data: [10.5281/zenodo.25611788](https://doi.org/10.5281/zenodo.25611788) for the latest version,
[10.5281/zenodo.25632258](https://doi.org/10.5281/zenodo.25632258) for the data of version 1.2.0 and
[10.5281/zenodo.25611789](https://doi.org/10.5281/zenodo.25611789) for version 1.1.0.

## License

Code: [MIT](LICENSE). Data files: [CC BY 4.0](LICENSE-DATA.md). The official figures and
legislation metadata in them are © European Union (Eurostat, European Commission, EUR-Lex) and
reused with acknowledgement; quoted documents keep their publishers' terms.
Vision Zero Monitor is an independent project, not affiliated with or endorsed by the
European Commission.

*Formerly “EU Road Safety Vision Zero Observatory”; the old repository URL redirects here.*
