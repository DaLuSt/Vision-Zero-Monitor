# Implementation plan

Vision Zero Monitor (formerly “EU Road Safety Vision Zero Observatory”, renamed 2026-10-15).
Scope and pillars: [SCOPE.md](SCOPE.md).

Status legend: ✅ done in this repository · ⏳ requires a repository owner action · 🔜 planned

## Milestone 1 — Repository and source assessment ✅

* ✅ Repository assessment (see ARCHITECTURE.md §1).
* ✅ Architecture document, source inventory (DATA_SOURCES.md), methodology (METHODOLOGY.md).
* Acceptance: documents exist and describe actual, verified endpoints.

## Milestone 2 — Real data ingestion ✅

* ✅ Eurostat JSON-stat fetcher with retries and response size limit.
* ✅ JSON-stat parser, normalization into the observation model, explicit nulls.
* ✅ Derived rate per million from counts + Eurostat average population.
* ✅ JSON Schemas (`schemas/`) + statistical validation + cross-source checks.
* ✅ Revision and coverage diff against the previous committed dataset.
* ✅ Pytest suite using saved real API responses (no network).
* Acceptance: `python -m scripts.data_pipeline.run` produces validated files from the live API; `pytest` passes offline.

## Milestone 3 — First dashboard ✅

* ✅ Header with refresh date, reference period, status, links.
* ✅ KPI cards (latest deaths, YoY, rate, change vs 2019, progress to 2030 benchmark).
* ✅ EU trend chart (count/rate toggle, 2019 baseline, 2030 benchmark, linear benchmark path, provisional markers, data table alternative).
* ✅ Sortable country table with reference-year/completeness warnings.
* ✅ Country detail page.
* ✅ Data freshness panel.
* ✅ Data explorer with filters and CSV export.
* ✅ Methodology and sources pages; loading, empty, error states.

## Milestone 4 — Automation and deployment ✅ / ⏳

* ✅ `update-data.yml` weekly (Mon 06:00 UTC) + `workflow_dispatch`.
* ✅ `deploy.yml` GitHub Pages deployment (push to `main`, manual, reusable).
* ✅ `ci.yml` tests + build on pull requests.
* ✅ Failure alerts: failed refresh/deploy opens a `data-refresh-failure` issue; closed on recovery.
* ✅ All actions pinned to Node 24 releases (checkout v7, setup-node v7, setup-python v7, upload-artifact v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5).
* ✅ “Last checked” date on the site: every successful weekly check redeploys it, without a commit (Dec 2026).
* ✅ FAIR basics: separate data licence, schema.org description, CSV files with a column guide, public schema addresses (Dec 2026, #92–#95).
* ✅ DCAT-AP catalogue of the four datasets for open data portals (`public/data/catalog.jsonld`, Dec 2026, #101).
* ✅ Simpler site (Dec 2026, #97–#100, #112): five menu sections without a menu button, the main message as the first sentence, fewer status labels, short commitment cards, trend charts on request.
* ✅ F-UJI scores after release 1.1.0 (metrics v0.8, 23 Dec 2026): site 96.2%, DOI 88.5% (#103).
* ✅ Separate Zenodo record for the data, published automatically with every release (#102): [10.5281/zenodo.25611788](https://doi.org/10.5281/zenodo.25611788); first version 1.1.0 (24 Dec 2026).
* ✅ GitHub Pages enabled with GitHub Actions as source; first deploy succeeded 2026-10-14.
* ✅ `main` protected by a ruleset (Nov 2026): pull request and the three CI checks required, no bypass. The data and release workflows merge their commits through pull requests (`scripts/ci/merge-via-pr.sh`).
* ✅ Data bot GitHub App (Dec 2026): CI on those pull requests is no longer held for approval. Confirmed on 24 Dec 2026, when a data update merged by itself (#126, issue #26).
* ✅ First release merged (PR #1); manual **Update data** run succeeded (outcome `unchanged`).

## Milestone 5 — Quality and release 🔜

* ✅ Unit tests (pytest, vitest) and production build pass locally.
* ✅ Playwright smoke tests, run in CI on desktop and mobile viewports.
* ✅ Automated accessibility scan: axe (WCAG 2.1 A/AA) on all 12 pages, light and dark, desktop and mobile, in CI (`e2e/a11y.spec.ts`). First run found wide tables and code blocks that keyboard users could not scroll on phones; fixed (focusable, labelled scroll areas).
* ✅ Automated keyboard checks (`e2e/keyboard.spec.ts`): skip link, navigation with Tab/Enter, a visible focus indicator on every tab stop of all 12 pages, no keyboard traps, chart builder and legislation filters operable by keyboard.
* ✅ Structural review of what screen readers announce: fixed a missing page title per page, unnamed bar-chart figures, chart captions read as one word (“NetherlandsRoad deaths”) and legislation headings that repeated the citation; covered by tests.
* ✅ Stricter automated scan (29 Dec 2026): WCAG 2.2 A/AA, no sideways scrolling at 320 px, a name for every focusable chart, and tab stops behind “Show details”. It found a label that made the commitments page too wide on phones, download links that were too close together, and unnamed bar charts; fixed.
* ✅ The browser tests also run in Firefox and WebKit, the engine of Safari, at desktop size and, for WebKit, at iPhone size (30 Dec 2026). They showed that a click could get lost while the figures were still loading; fixed.
* 🔜 Manual accessibility audit with a screen reader (NVDA/VoiceOver), using [ACCESSIBILITY_REVIEW_CHECKLIST.md](ACCESSIBILITY_REVIEW_CHECKLIST.md).
* ✅ Manual review on real devices (17 Oct 2026): Android (Chrome) and desktop browsers by the maintainer, iPhone (Safari) by a second tester; no problems found.
* 🔜 Independent data-integrity review of displayed figures against Eurostat data browser ([checklist](DATA_REVIEW_CHECKLIST.md)).
* ✅ Public URL `https://dalust.github.io/Vision-Zero-Monitor/` serves the site (checked in Chromium after the rename).
* ✅ Relative asset URLs, so renames and custom domains do not require reconfiguration.
* ✅ Citation metadata (`CITATION.cff`, `.zenodo.json`); releases are archived on Zenodo with a DOI. Release 1.2.0 (25 Dec 2026): [10.5281/zenodo.25632251](https://doi.org/10.5281/zenodo.25632251); release 1.1.0 (23 Dec 2026): [10.5281/zenodo.25578733](https://doi.org/10.5281/zenodo.25578733); release 1.0.0 (17 Oct 2026): [10.5281/zenodo.23437734](https://doi.org/10.5281/zenodo.23437734); all versions: [10.5281/zenodo.23437733](https://doi.org/10.5281/zenodo.23437733).
* ✅ Release workflow: by hand, or automatically when a new reference year is published; CI on the version pull request gates every release.

## Milestone 6 — Breakdowns ✅

* ✅ Deaths by road user (`tran_sf_roadus` `pers_cat`) and by mode of transport (`tran_sf_roadve`, 27 codes → 8 groups).
* ✅ Coverage-aware EU figures (complete from 2016), unknown-share warnings, partition and pedestrian cross-checks.
* ✅ Road users page; chart builder "Who" filter (e.g. cyclists per million across countries).
* ✅ Age and sex breakdowns (`tran_sf_roadus` `age`, `sex`) and type of road (`tran_sf_roadro`), on the Road users page and in the chart builder.
* ✅ Breakdown rows in the data explorer, with filters and CSV export.

## Milestone 7 — Legislation pillar ✅ (first release)

* ✅ R1: source assessment — Publications Office Cellar SPARQL endpoint (DATA_SOURCES.md §6).
* ✅ R2: schema for legal acts, proposals and their lifecycle (`schemas/legislation.schema.json`); validation rules.
* ✅ R3: register built automatically from EuroVoc "road safety" plus three curated additions with stated reasons; weekly refresh in `update-data.yml`, independent of the statistics; failures alert via the same issue.
* ✅ R4: "Legislation" page: acts in force, pending proposals (with unclear statuses separated), upcoming transposition deadlines, filterable register with lifecycle dates and related acts, links to EUR-Lex.
* ✅ Pytest (replay of saved SPARQL responses), Vitest and Playwright tests.
* Acceptance met: every act has a CELEX identifier and EUR-Lex link; dates and statuses are as recorded by the source; no compliance judgements.
* ✅ Timeline per act.
* ✅ Progress of pending proposals in Parliament and the Council, from the same source (Dec 2026).
* 🔜 Next: national transposition measures (only as published by EUR-Lex, never as a compliance verdict).

## Milestone 8 — Policy commitments pillar ✅ (EU, global and 12 national strategies)

* ✅ R5: source assessment (DATA_SOURCES.md §7): no machine-readable register exists, so commitments are curated with verbatim quotes; 10 quotes from 8 documents verified by `scripts/commitments/verify_sources.py`.
* ✅ R6: schemas for curated input and published output; targets with indicator, reduction, baseline and target year; outcomes calculated from `observations.json` after every refresh.
* ✅ R7: "Commitments" page: quotes and links, target values next to official figures, both baselines for the 2030 target, chart of EU road deaths against every measurable target.
* ✅ Corrected the 2030 baseline wording across the site: the policy framework says 2020–2030; the Commission's monitoring (and the overview benchmark) uses 2019.
* ✅ First national road safety strategies (ES, PL, DE, NL, SE), quoted in the original language with labelled translations; official translations verified like the quotes.
* ✅ Second batch of national strategies (AT, HR, CZ, SI), reviewed 6 Nov 2026; 25 quotes verified. Finland, Denmark, Romania and Portugal searched but not added (DATA_SOURCES §7).
* ✅ Targets stated as a maximum (e.g. Slovenia: at most 50 deaths in 2030) are measured, with the stated number as the target value.
* ✅ Third batch (SK, LV, EE), reviewed 17 Nov 2026. Lithuania, Bulgaria, Hungary, Luxembourg, Greece, Cyprus and Malta searched but not added (DATA_SOURCES §7).
* ✅ Monthly quote check (`verify-commitments.yml`), with recorded hand checks for sources that refuse GitHub's servers.
* 🔜 More national strategies; serious-injury targets once MAIS3+ data are covered.
* Acceptance: each commitment cites its document; target type (binding, indicative, aspirational) is taken from the source.

## Milestone 9 — Wider coverage 🔜

* 🔜 R8: serious injuries and EU road safety KPIs, where comparable official data exist.
* ✅ R9: EFTA countries (Iceland, Liechtenstein, Norway, Switzerland) in the statistics pillar (Dec 2026).
* 🔜 R9: candidate countries in the statistics pillar.

## Milestone 10 — Country pages ✅ (first release)

* ✅ Country pages bring the pillars together: deaths and rate with the EU comparison and rank, who dies (road user, mode of transport), EU commitments covering the country and its national strategy where covered, upcoming EU transposition deadlines (dates only, no compliance verdict).
* ✅ National strategy and its target on the country page (12 countries).
* ✅ Preliminary 2025 figure (European Commission) on the overview and country pages, also for Iceland, Liechtenstein, Norway and Switzerland, separate from the Eurostat series (Dec 2026).

## Outstanding decisions

| Decision | Current assumption | Who decides |
| --- | --- | --- |
| Status of unflagged Eurostat counts | `unknown` (not silently `final`) | Maintainer / methodologist |
| Inclusion of Commission preliminary figures | Shown separately as provisional (Dec 2026); not used in charts, rankings or targets | Maintainer |
| Linear benchmark path 2019→2030 | Shown, labelled "analytical benchmark, not official forecast" | Maintainer |
| Custom domain | None; relative base path works for both | Owner |
| Legislation scope | EU-level acts indexed "road safety" + curated additions; national legislation later, if sources allow | Maintainer |
| Stale pending proposals | Flagged as "unclear status" after 5 years without a recorded outcome | Maintainer |
| Curated vs automated sources | Automate where machine-readable; otherwise reviewed, version-controlled files | Maintainer |
| Data license notice | Data files CC BY 4.0, official sources credited (`LICENSE-DATA.md`); code MIT | Owner |
