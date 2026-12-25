import { useEffect, useState } from 'react';
import { DATA_BASE, loadCsvGuide, type CsvTable } from '../../lib/data';
import { REPO_URL } from '../../lib/site';
import { scrollArea } from '../../lib/scrollArea';

const SITE_DATA_URL = 'https://dalust.github.io/Vision-Zero-Monitor/data/';
const SCHEMA_BASE = `${import.meta.env.BASE_URL}schemas/`;

interface DataFile {
  name: string;
  title: string;
  contents: string;
  updated: string;
  source: string;
}

export const DATA_FILES: DataFile[] = [
  {
    name: 'observations', title: 'Observations',
    contents: 'One record per country (the 27 EU Member States, Iceland, Liechtenstein, Norway and Switzerland) and for the EU total, indicator and year: road deaths, road deaths per million inhabitants and average population, each with its value (null when missing), status, Eurostat flag, source and dates.',
    updated: 'Weekly check; changes when Eurostat publishes new or revised figures', source: 'Eurostat tran_sf_roadus, demo_gind',
  },
  {
    name: 'breakdowns', title: 'Breakdowns',
    contents: 'Road deaths by road user, mode of transport, age group, sex and type of road, per country and year, with the grouping of Eurostat categories and, for the EU, how many Member States reported each year.',
    updated: 'Weekly check', source: 'Eurostat tran_sf_roadus, tran_sf_roadve, tran_sf_roadro',
  },
  {
    name: 'latest', title: 'Latest figures',
    contents: 'The latest reference year with the EU and per-country figures used on the overview, and coverage information.',
    updated: 'Weekly check', source: 'Derived from observations.json',
  },
  {
    name: 'legislation', title: 'Legislation register',
    contents: 'EU road safety legal acts (CELEX, title, type, adoption, entry into force, transposition deadlines, in-force status, related acts) and Commission proposals with their status.',
    updated: 'Weekly check', source: 'EUR-Lex metadata (Publications Office SPARQL endpoint)',
  },
  {
    name: 'preliminary', title: 'Preliminary figures',
    contents: 'Road deaths for the year after Eurostat\'s latest, as first published by the European Commission (EU total, the 27 Member States, Iceland, Liechtenstein, Norway and Switzerland), with status “provisional”, whether each figure is validated in the CARE database, and the change on Eurostat\'s figure for the year before. A separate series, never merged into observations.json; marked superseded once Eurostat publishes the year.',
    updated: 'By hand when the Commission publishes; checked against Eurostat weekly', source: 'European Commission, DG MOVE (curated)',
  },
  {
    name: 'commitments', title: 'Policy commitments',
    contents: 'EU and global road safety commitments with verbatim quotes and links, their targets, and target values and outcomes calculated from the official figures.',
    updated: 'Recalculated after every statistics update; quotes re-checked monthly', source: 'Official documents (curated); Eurostat',
  },
  {
    name: 'metadata', title: 'Metadata',
    contents: 'Sources with publication and retrieval dates, status vocabulary, the 2030 benchmark, coverage, validation results and revisions since the previous dataset.',
    updated: 'With every data update', source: 'Pipeline',
  },
  {
    name: 'countries', title: 'Countries',
    contents: 'The 27 EU Member States and four other countries, with Eurostat and ISO codes. eu_member says which countries are in the EU.',
    updated: 'Rarely', source: 'Pipeline configuration',
  },
  {
    name: 'indicators', title: 'Indicators', contents: 'Definitions, units and derivation of each indicator.',
    updated: 'Rarely', source: 'Pipeline configuration',
  },
  {
    name: 'pipeline_status', title: 'Pipeline status',
    contents: 'Outcome and time of the most recent recorded update run.', updated: 'With recorded runs', source: 'Pipeline',
  },
];

export const CSV_FILES = [
  'observations', 'breakdowns', 'preliminary', 'commitment_targets', 'legislation_acts', 'legislation_proposals',
];

const PYTHON = `import json, urllib.request

url = "${SITE_DATA_URL}observations.json"
with urllib.request.urlopen(url) as r:
    observations = json.load(r)["observations"]

nl = [o for o in observations
      if o["geo"] == "NL" and o["indicator"] == "road_fatalities"]
print(nl[-1]["period"], nl[-1]["value"], nl[-1]["status"])`;

const R = `library(jsonlite)

obs <- fromJSON("${SITE_DATA_URL}observations.json")$observations
eu <- subset(obs, geo == "EU27_2020" & indicator == "road_fatalities")
tail(eu[, c("period", "value", "status")])`;

/** The CSV versions with their columns, read from the published column guide. */
function CsvFiles() {
  const [tables, setTables] = useState<CsvTable[] | null>(null);
  useEffect(() => {
    let live = true;
    loadCsvGuide().then((t) => { if (live) setTables(t); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return (
    <>
      <h3>CSV files</h3>
      <p>
        The same data as tables for a spreadsheet or statistics program: comma-separated, UTF-8, decimal points. An empty
        cell means there is no value. All columns are also described in{' '}
        <a href={`${DATA_BASE}csv/datapackage.json`}>datapackage.json</a>, a standard format that data tools can read. For open data portals there is a{' '}
        <a href={`${DATA_BASE}catalog.jsonld`}>catalogue description</a> in the European DCAT-AP format.
      </p>
      <ul className="csv-files">
        {CSV_FILES.map((name) => {
          const table = tables?.find((t) => t.name === name);
          return (
            <li key={name}>
              <a href={`${DATA_BASE}csv/${name}.csv`} download>{name}.csv</a>
              {table && (
                <>
                  <span className="row-note">{table.description}</span>
                  <details>
                    <summary>Columns<span className="visually-hidden"> of {name}.csv</span></summary>
                    <div {...scrollArea(`Columns of ${name}.csv`)}>
                      <table>
                        <caption className="visually-hidden">Columns of {name}.csv</caption>
                        <thead><tr><th scope="col">Column</th><th scope="col">Meaning</th></tr></thead>
                        <tbody>
                          {table.schema.fields.map((f) => (
                            <tr key={f.name}><th scope="row"><code>{f.name}</code></th><td>{f.description}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function DataFiles() {
  return (
    <article className="panel prose" aria-labelledby="data-heading">
      <h2 id="data-heading">Open data files</h2>
      <p>
        Everything shown on this site comes from the JSON files below. They are free to download and reuse, and every
        version is kept in the <a href={`${REPO_URL}/commits/main/public/data`}>Git history</a>. Each file has a
        JSON Schema that the pipeline validates before publishing.
      </p>
      <div {...scrollArea('Published data files')}>
        <table className="data-files">
          <caption className="visually-hidden">Published data files</caption>
          <thead>
            <tr><th scope="col">File</th><th scope="col">Contents</th><th scope="col">Updated</th><th scope="col">Source</th></tr>
          </thead>
          <tbody>
            {DATA_FILES.map((f) => (
              <tr key={f.name}>
                <th scope="row">
                  <a href={`${DATA_BASE}${f.name}.json`} download>{f.name}.json</a>
                  <span className="row-note">{f.title} · <a href={`${SCHEMA_BASE}${f.name}.schema.json`}>schema</a></span>
                </th>
                <td>{f.contents}</td>
                <td>{f.updated}</td>
                <td>{f.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <CsvFiles />

      <h3>Stable addresses</h3>
      <p>
        Files are always at <code>{SITE_DATA_URL}&lt;name&gt;.json</code> and{' '}
        <code>{SITE_DATA_URL}csv/&lt;name&gt;.csv</code>. Field names only change with a new{' '}
        <code>schema_version</code>. Values that are missing at the source are <code>null</code>, never zero.
      </p>

      <h3>Examples</h3>
      <p>Python (standard library only):</p>
      <pre {...scrollArea('Python example', 'code-block')}><code>{PYTHON}</code></pre>
      <p>R:</p>
      <pre {...scrollArea('R example', 'code-block')}><code>{R}</code></pre>

      <h3>Reuse and citation</h3>
      <p>
        You may reuse the data files under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: credit the source and say what you changed. The
        statistics in them are © European Union, Eurostat (<a href="https://ec.europa.eu/eurostat/web/main/help/copyright-notice">copyright
        notice</a>); the legislation metadata are © European Union, reuse under Commission Decision 2011/833/EU. Quoted
        documents keep their publishers' terms: see the{' '}
        <a href={`${REPO_URL}/blob/main/LICENSE-DATA.md`}>data licence</a>. Cite the official
        source of a figure first; see the <a href="#/about">About page</a> for how to cite this site. Methods are in the{' '}
        <a href="#/methodology">methodology</a>.
      </p>
    </article>
  );
}
