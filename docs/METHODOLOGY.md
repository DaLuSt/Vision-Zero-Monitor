# Methodology and data dictionary

Methods used by Vision Zero Monitor for its pillars: road safety statistics, the 2030
benchmark, the [legislation register](#legislation-register) and
[policy commitments](#policy-commitments) (see [SCOPE.md](SCOPE.md)).

## Road fatality

A person killed immediately or dying within **30 days** as a result of a road
traffic accident, excluding suicides (Eurostat/CARE definition). Countries that do
not apply the 30-day rule use correction coefficients in the official data; this
project applies no further corrections.

## Preliminary figures

The European Commission publishes road deaths for a year (for example 2025) months before
Eurostat does. These are shown separately as **preliminary**, with status `provisional`,
on the overview and the country pages: the figure, whether it is validated in the CARE
database or still a national figure, and its change on Eurostat's figure for the year
before ((preliminary − official) ÷ official × 100). The Commission also gives them for Iceland,
Liechtenstein, Norway and Switzerland; these are not part of its EU total. The figures are kept in their own file
(`preliminary.json`), never merged into the official series, and never used in charts,
rankings, the key figures or target calculations. Once Eurostat publishes the year, the file
is marked superseded and the site shows only the official figure; for one country the site already
does so when its own official figure is there. Source and checks:
DATA_SOURCES.md §5.

## Frequency

> Official fatality statistics are published periodically. This dashboard checks
> for updated data weekly; the underlying figures are not necessarily weekly.

All current observations are **annual** (`frequency: "annual"`). No weekly, monthly
or interpolated values are produced. No live counter is shown. A future official
sub-annual series would be added as a separate `frequency` with its own provenance.

## Three dates

| Field | Meaning |
| --- | --- |
| `period` | Reference period: the calendar year in which the deaths occurred. |
| `source_published_at` | Eurostat `UPDATE_DATA` timestamp of the dataset (UTC). For derived rates: the later of the two inputs. |
| `retrieved_at` | When the pipeline downloaded the dataset (UTC). |

The dashboard never presents `retrieved_at` as the date of the deaths.

## Observation status vocabulary

| Status | Rule |
| --- | --- |
| `final` | Source explicitly marks the value final. *Eurostat has no such flag, so this is currently never assigned.* |
| `provisional` | Eurostat flag contains `p` (and not `e`). |
| `estimated` | Eurostat flag contains `e` (e.g. `e`, `ep`, `bep`). |
| `missing` | No value published (`value: null`). |
| `unknown` | A value is published without a flag, or only with flags that do not concern finality (e.g. `b` break in series). |

The original flag is preserved in `source_flag`. Labels are in
`metadata.json → sources[].status_flag_labels`. The UI shows `unknown` as
“No status flag” with the explanation that the value is not marked provisional or
estimated, but finality cannot be established and revisions remain possible.

## Indicators

| Id | Unit | Definition |
| --- | --- | --- |
| `road_fatalities` | persons | `tran_sf_roadus`, `sex=T, age=TOTAL, pers_cat=TOTAL, unit=NR`. Integer. |
| `population_average` | persons | `demo_gind`, `indic_de=AVG`. |
| `road_fatalities_per_million` | per million inhabitants | Derived, see below. |

### Rates per million inhabitants

```
rate = road_fatalities / population_average * 1,000,000   (rounded to 1 decimal)
status(rate) = most cautious of status(deaths), status(population)
               order: missing < estimated < provisional < unknown < final
```

Eurostat's own `P_MHAB` values in `tran_sf_roadus` are not used because they are
whole numbers with a slightly different denominator, and the EU27 aggregate did not match the
counts until Eurostat's November 2026 release (see DATA_SOURCES.md). The derived rate is
checked against `sdg_11_40` (`RT` per 100,000 × 10) every run.

## Summary indicators

```
yoy_change_abs      = deaths[t] - deaths[t-1]                  (null if either is missing)
yoy_change_percent  = (deaths[t] - deaths[t-1]) / deaths[t-1] * 100
change_percent      = ((current_value - baseline_value) / baseline_value) * 100
target_2030         = baseline_2019_fatalities * 0.5           (kept fractional, e.g. 11378.5)
progress_fraction   = (baseline - current) / (baseline - target_2030)
benchmark_path[y]   = baseline + (y - 2019)/(2030 - 2019) * (target_2030 - baseline)
```

* The latest period is the latest year with a non-null EU27 value.
* Country comparisons use each country's own latest year; the table warns when
  these differ.
* The EU figure is always Eurostat's official `EU27_2020` aggregate, never a sum
  computed here. Validation compares it with the sum of Member States (warning if
  different, error if it looks double-counted).
* Status of a comparison = most cautious status of the two observations compared.

## Countries outside the EU

Iceland, Liechtenstein, Norway and Switzerland are not EU Member States
(`eu_member: false` in `countries.json`). Their figures come from the same Eurostat datasets
and follow the same rules for rates, statuses, missing values and breakdowns.

| | Applied to these four countries? |
| --- | --- |
| Road deaths, rates, breakdowns, change on the year before, change since 2019 | Yes. The change since 2019 is only a comparison of two years, not a target |
| EU total (`EU27_2020`) | No. It is Eurostat's own total of the 27 Member States |
| Rank and lowest or highest rate among countries | No. These are for the 27 Member States |
| Coverage of the latest year (27 of 27) and `eu_members_reporting` | No |
| EU 2030 benchmark, EU commitments and EU deadlines | Not shown on their pages |
| Preliminary figures of the Commission | Yes, on their own pages. They are not part of the EU total |

Iceland, Liechtenstein and Norway are in the European Economic Area, so some EU law on road
safety can also apply there. This site does not show which acts.

## Small numbers

The site shows a caution for every country, in or outside the EU, that had **fewer than 50 road
deaths** in its latest year. With so few deaths, one or two crashes can change the rate, the
shares and the percentages a lot. At 50 deaths a year, chance alone changes the number by about
14 % (1 ÷ √50); with fewer deaths this is more. The limit of 50 is our own choice, not a rule
of Eurostat. The figures themselves are not changed or hidden.

## Breakdowns

`public/data/breakdowns.json` splits road deaths five ways. Each split adds up to the total.

**By road user** (`tran_sf_roadus`, `pers_cat`): Drivers and riders (`DRIV`, includes cyclists
and motorcyclists), Passengers (`PAS`), Pedestrians (`PED`), Unknown (`UNK`).

**By mode of transport** (`tran_sf_roadve`, `vehicle`), 27 source codes grouped into 8:

| Category | Eurostat codes |
| --- | --- |
| Car occupants | `CAR` |
| Motorcyclists | `MOTO_LE125`, `MOTO_GT125`, `MOTO_NSP`, `MOTO_2WH` |
| Moped riders | `MOP` |
| Cyclists | `BIKE`, `EPAC` (e-bikes) |
| Goods vehicles and tractors | `VEH_GD`, `VG_LE3P5`, `VG_GT3P5`, `TRC`, `TRC_AGR` |
| Buses and coaches | `BUS_TOT`, `BUS_MIN`, `BUS`, `BUS_TRO`, `MCO` |
| Pedestrians | `OTH` |
| Other and unknown | `QUA_LE50`, `QUA_GT50`, `MCMOB` (e-scooters), `MTZ_OTH`, `NMTZ_OTH`, `ANI_RD`, `TRM_LR`, `UNK` |

**By age group** (`tran_sf_roadus`, `age`, with `sex=T`, `pers_cat=TOTAL`): Eurostat's bands are kept
as they are, one category per code: Under 15 (`Y_LT15`), 15–17 (`Y15-17`), 18–24 (`Y18-24`),
25–49 (`Y25-49`), 50–64 (`Y50-64`), 65 and over (`Y_GE65`), Unknown (`UNK`). Category ids use `_`
instead of `-` (e.g. `Y15_17`). The bands differ in width (3 to 25 years and open-ended), so counts
are compared over time and between countries, not between bands. Charts keep the age order
(`"ordinal": true` in the file) instead of sorting by size.

**By sex** (`tran_sf_roadus`, `sex`, with `age=TOTAL`, `pers_cat=TOTAL`): Male (`M`), Female (`F`),
Unknown (`UNK`). The total code in this dimension is `T`, not `TOTAL`.

**By type of road** (`tran_sf_roadro`, `tra_infr`): Urban roads (`RD_URB`), Rural roads (`RD_RUR`),
Motorways (`MWAY`), Unknown (`UNK`). Eurostat's definitions (ESMS): urban = inside an urban area and
not a motorway; rural = outside an urban area and not a motorway; motorway = a motorway, outside or
inside an urban area or in an unknown area; unknown = neither the area nor the road type recorded.
The road-type total equals `tran_sf_roadus` road deaths in every country-year checked (2010–2024).

Rules:

* A category is missing for a year if any of its source codes is missing.
* Shares are computed only for years in which every category has a value, so they add to 100 %.
* **EU coverage:** `eu_members_reporting` records, per year, how many Member States report the
  breakdown. EU breakdown values are shown only for years with all 27 (from 2016; for type of road
  from 2020, because Malta did not report it for 2019); earlier EU aggregates
  count non-reporting countries' deaths as unknown and are not comparable.
  Published values remain in the file and in CSV exports, with the coverage column.
  `eu_members_reporting` counts the EU-27 only, not Iceland, Liechtenstein, Norway or Switzerland.
* **Liechtenstein:** in the data of December 2026, Eurostat records all its road deaths as unknown
  in every split and gives no value for the other categories. These cells are `null` / `missing`,
  never 0, because the category of the deaths is not known. The site shows no breakdown for a
  country as long as that is the case.
* A year with 0 deaths has no breakdown to show, also when every category has the value 0.
* A warning is shown when more than 10 % of a country's deaths are "unknown"/"other and unknown"
  (in every dimension; for age, sex and type of road the EU unknown share is below 1 % from 2016).
* Rates per million for a category use the same average population and rounding as the
  headline rate; they are computed in the browser from the published counts.
* Validation: categories vs total (warning above max(2, 1 %)), road-user pedestrians vs vehicle
  pedestrians (warning above max(2, 2 %)), structural checks and coverage collapse (errors).

## Charts

The chart builder (`#/charts`) plots the EU total and any country, for all road deaths
or one breakdown category (e.g. cyclists), with three measures:

* **Deaths**: `road_fatalities` as published.
* **Per million inhabitants**: `road_fatalities_per_million` (see above).
* **Index (2019 = 100)**: `deaths[y] / deaths[2019] * 100` per geography, so trends of very
  different sizes share one axis. If a geography has no 2019 value its index is not
  shown. The status of an index value is the most cautious of the year and the 2019 base.

Rules: one y-axis per chart, starting at zero; gaps are not bridged; provisional or
estimated values use hollow diamond markers; a combined chart shows at most 8 lines
(the validated categorical palette, colours fixed per geography while the selection
changes), larger selections switch to one chart per geography; every chart has a
legend (2+ lines), a text summary and a data table. PNG exports include title,
measure, years, legend and source; CSV exports contain exactly the plotted values with
their status. The selection is stored in the URL so a chart can be shared.

## 2030 target and Vision Zero

The EU Road Safety Policy Framework 2021–2030 (SWD(2019) 283, section 3.2) sets the
objective of reducing road deaths **and serious injuries** by 50 % “between 2020 and
2030”, as a step towards Vision Zero — close to zero road deaths by 2050. The European
Commission's own progress charts measure the road-death target from **2019** (its 2025
road safety statistics show the 2030 target as 11 400 deaths, half of the 22 800 recorded
in 2019), and the overview page does the same. The commitments page shows the target
against both baselines (see “Policy commitments” below). This dashboard tracks only the
fatality component. The straight-line path from 2019 to 2030 is an **analytical
benchmark**, not an official trajectory or forecast; no claim of being “on track”
or “off track” is made from a single year. Comparisons involving provisional
values may change when final data are published.

## Missing data

* Missing = `null`, never `0`. No interpolation, no carry-forward.
* Charts break the line at gaps (`connectNulls=false`); tables say “Not available”.
* Coverage of the latest year (Member States with data) is reported in
  `metadata.json → coverage` and on the dashboard. It counts the EU-27 only. A gap for
  Iceland, Liechtenstein, Norway or Switzerland gives a validation warning.

## Revisions

Official data are revised. Each run compares new values with the previously
published dataset (`metadata.json → revisions`):

* revisions of road deaths > 5 % → warning;
* fewer non-null values by > 10 % for the EU total and the Member States together →
  **error** (not published);
* fewer non-null values by > 50 % for Iceland, Liechtenstein, Norway and Switzerland together →
  **error**. This group has its own rule, so that it cannot hide a loss of Member States, and a
  gap in one small country does not stop the update. Both rules also apply to the breakdowns;
* latest EU reference year moves backwards → **error**;
* removed values → warning.

Previous versions are retrievable from the Git history of `public/data/`.
Historical observations are not immutable.

## Validation (hard errors block publication)

Schema (JSON Schema 2020-12, `schemas/`), duplicate key
`(geo, indicator, period, frequency)`, valid geo codes, status vocabulary, unit per
indicator, known source ids, null ⇔ `missing`, non-negative values, integer counts,
rate = deaths ÷ population × 10⁶, EU aggregate not double-counted, EU 2019 baseline
present and from the primary source, at least one EU observation.
Warnings: coverage gaps, EU aggregate ≠ sum of members, cross-source discrepancies,
large revisions.

## Pipeline status shown on the site

`pipeline_status.json` is written when data change and whenever a run fails (and
on the first successful run after a failure). Runs that succeed with unchanged data
are not committed, to avoid weekly no-op commits; the site therefore labels the field
“most recent *recorded* pipeline run” and links to the full run history on GitHub Actions.

**Sources last checked** is the start of the last weekly (or manual) update run in which every
step succeeded: statistics, legislation, commitments and preliminary figures. It is set when the
site is built (`deploy.yml`) and the site is redeployed after every successful check, also when
nothing changed, so no commit is needed. A failed check leaves the date as it was. **Data
retrieved** is when the published statistics were downloaded; it only moves when they change.
The monthly quote check is separate and is not part of this date.

## Legislation register

Built by `scripts/legislation/` from EUR-Lex metadata (Publications Office SPARQL endpoint;
see DATA_SOURCES.md §6) and published as `public/data/legislation.json`.

**What is listed.** Legal acts and Commission proposals indexed with EuroVoc "road safety",
plus a short list of curated additions, each with its reason. Every entry links to the
official text on EUR-Lex by CELEX number.

**Fields are as recorded by the source.** Adoption date (date of the document), entry into
force, transposition deadlines (directives; several dates when provisions apply in stages),
the EUR-Lex "in force" flag and the end-of-validity date. Open-ended dates (`9999-12-31`)
are stored as `null`. If the source has no in-force flag, the site says "Status not
recorded" rather than guessing.

* **In force** means the act has entered into force according to EUR-Lex. Some
  provisions may apply later; this is not split out.
* **No longer in force** means EUR-Lex records it as no longer in force (for example after
  repeal). A repealed act can still show "in force" until the repeal takes effect, as
  recorded by EUR-Lex.
* **Transposition deadline passed / upcoming** compares the recorded deadline with the
  viewer's current date. It says nothing about whether any Member State has transposed
  the directive.

**Relations.** For each act: the Commission proposal it adopted (with its COM number and
the date it was sent), acts that amend, repeal or replace it and acts it amends, repeals or
replaces, and pending proposals to amend it.

**Proposal status.** Derived from the metadata only:

| Status | Rule |
| --- | --- |
| adopted | An act in EUR-Lex adopts the proposal |
| pending (`open`) | No adopting act and no end-of-validity date recorded |
| closed without act | An end-of-validity date is recorded (for example withdrawal) and no act adopts it |

**Progress of pending proposals.** The Publications Office records dated steps in each procedure. The site
shows the latest *key step* and lists the others. Meetings and paperwork (working party, Coreper and Council
discussions, tabled documents and amendments, and the plenary vote that is recorded next to its result) are
not key steps; they only count as the latest activity. The full list is `ROUTINE_STEPS` in
`scripts/legislation/config.py`; a type of step that is new to the pipeline counts as a key step and keeps the
source's label. Labels are shortened from the source's. Cancelled steps and dates in the future are left out.
Council steps come from its meeting calendar and may differ from the outcome.

A pending proposal sent more than five years before the register was built gets a
`status_note` and is shown separately as "unclear status": EUR-Lex does not always record
the end of a procedure. Only Commission proposals (`PROP_DIR`, `PROP_REG`, `PROP_DEC`)
are listed; other preparatory documents are ignored. The COM number comes from the
document's internal number or, failing that, from its CELEX number (`5YYYYPCNNNN` →
`COM(YYYY) NNNN`).

**Validation.** Errors block publication (the previous file is kept): schema violations,
duplicate entries, fewer than 50 acts, a curated act missing from the source, a proposal
marked adopted without an adopting act, a proposal closed before it was sent, or more than
20 % of acts disappearing compared with the last published register. Warnings are logged
for review: curated acts that are now indexed (and can be removed from the list), acts
without an in-force flag, acts removed since the last run, and inconsistent dates at the
source (end of validity before adoption).

**Change detection.** The register is rewritten only when its content changes; build and
retrieval timestamps are ignored in that comparison.

**What the register does not do.** It does not assess compliance, give legal advice, or
show the stage of a proposal in Parliament or Council. National legislation is not
covered.

## Policy commitments

Built by `scripts/commitments/build.py` from the curated file
`data/curated/commitments.json` and the published `observations.json`, and published as
`public/data/commitments.json`. Sources and their assessment: DATA_SOURCES.md §7.

**Curation.** Commitments are published as documents, so each entry is written by hand:
issuer, date, form (Commission policy, Council conclusions, ministerial declaration, UN
resolution, national strategy), scope, a short description of its nature, and one or more sources. Every
source has a **verbatim quote**, its location in the document (section, point, page) and a
link to the official text. `python -m scripts.commitments.verify_sources` downloads each
document and checks that every quote occurs in it word for word (ignoring line breaks,
hyphenation, quote-mark style and the spacing in “50 %”). The date of the last human
review is stored as `reviewed_at` and shown on the page. The same check runs automatically
every month (`verify-commitments.yml`) and opens an issue when a quote no longer matches. A source that refuses or times out for GitHub's
servers can be checked by hand from another network and recorded in
`data/curated/manual_source_checks.json`; the monthly check accepts that for 92 days, and only
while the source cannot be reached. A fetched document without the quote always raises the issue.

**National strategies and translations.** A national strategy carries the country's Eurostat
code (`geo`), and its targets are measured only against that country's Eurostat figures (the
build rejects any other `measure.geo`). Quotes stay in the original language (`language`), with
an English `translation`:

* `"kind": "official"`: the issuer's own English version, with its link and location; the
  verifier checks it word for word against that document, like the quote.
* `"kind": "own"`: a translation made for this site, shown as “English translation by this site
  (not official)” and not checked automatically.

National targets are shown on the commitments page and on the country page, but not drawn on
the EU chart. A target stated against an **average of several years** (Sweden and Austria: 2017–2019) lists
those years in `baseline_average_of`; its baseline is the mean of the official figures for those
years (missing if any year is missing) and is shown as “2017–2019 average”.

Quote matching ignores all whitespace, because PDF text extraction both inserts spaces inside
words and drops them between words; every other character of the quote must still appear, in
order, in the document.

**Nature.** All commitments currently listed are political or policy commitments; none is
legally binding. The text says so for each entry, in the source's own terms (for example
“Council conclusions”, “UN General Assembly resolution”).

**Targets.** Each commitment lists its targets as stated: indicator (road deaths or serious
injuries), reduction (or, where the document gives a number instead, the stated maximum for the
target year), baseline year and target year. A target is **measured** only when it
can be compared with the official statistics on this site: road deaths, for the EU-27 or
(national strategies) the country, with an official figure for the baseline year. Otherwise the reason is shown (for example: no official
EU-wide serious-injury (MAIS3+) series exists, see DATA_SOURCES §8; a global goal; no baseline year stated).

| Quantity | Definition |
| --- | --- |
| Target value | official baseline figure × (1 − stated reduction), kept unrounded in the data (e.g. 9 415.0); for a target stated as a maximum, that maximum (e.g. Slovenia: 50) |
| Required change | − stated reduction × 100; for a stated maximum, (maximum − baseline figure) ÷ baseline figure × 100 |
| Comparison year | the target year if its figure is published, otherwise the latest year with a figure |
| Change | (figure in comparison year − baseline figure) ÷ baseline figure × 100 |
| Share of the required reduction | (baseline − figure) ÷ (baseline − target value); negative when deaths rose |

When a deadline has passed, the page states whether the recorded figure is above or below
the target value. That is arithmetic on official figures, not an assessment. No judgement
such as “on track” is made for targets whose deadline has not passed.

**Baselines.** A target is computed from the baseline year stated in the document. Where
the European Commission monitors a target against a different year, that baseline is added
as a second, labelled row with its source (currently: the 2030 road-death target, stated as
2020–2030 and monitored by the Commission from 2019).

**Scope.** Targets set for the EU of an earlier date (for example the 2010–2020 target, set
when the EU had 27 Member States including the United Kingdom and without Croatia) are
compared with today's EU-27 figures; this is noted on each such target. The 2003 target
(“by 2010”, EU of 15 Member States, no baseline year stated) is listed but not measured.

**Validation.** Errors block publication and keep the previous file: schema violations,
duplicate identifiers, a commitment without a primary source, a baseline year not before
the target year, a measured target without an official baseline figure, an unmeasured
target without a stated reason, or a review date in the future. The build runs after every
statistics refresh, so outcomes always use the latest published figures.

