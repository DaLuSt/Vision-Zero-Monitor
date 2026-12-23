import type { Dataset } from '../../types/data';
import { fmtDate, fmtDateTime } from '../../lib/format';
import { DOCS_URL } from '../../lib/site';
import { FreshnessPanel } from '../overview/FreshnessPanel';

const ROLE: Record<string, string> = {
  primary: 'Primary source (death counts)',
  breakdown: 'Breakdown of road deaths',
  denominator: 'Denominator (population)',
  cross_check: 'Independent cross-check only',
  derived: 'Derived by this dashboard',
};

export function Sources({ data }: { data: Dataset }) {
  return (
    <>
      <section className="panel prose" aria-labelledby="sources-heading">
        <h2 id="sources-heading">Sources</h2>
        <p>Full source assessment: <a href={`${DOCS_URL}/DATA_SOURCES.md`}>DATA_SOURCES.md</a>.</p>
        {data.metadata.sources.map((s) => (
          <div key={s.id} className="source-card">
            <h3>{s.title}</h3>
            <p className="muted small">{ROLE[s.role] ?? s.role}</p>
            <dl className="facts">
              <div><dt>Publisher</dt><dd>{s.publisher}</dd></div>
              {s.dataset && <div><dt>Dataset</dt><dd><code>{s.dataset}</code></dd></div>}
              <div><dt>Source updated</dt><dd>{fmtDateTime(s.source_published_at)}</dd></div>
              <div><dt>Retrieved</dt><dd>{fmtDateTime(s.retrieved_at)}</dd></div>
              {s.latest_period_in_source && <div><dt>Latest period in source</dt><dd>{s.latest_period_in_source}</dd></div>}
              <div><dt>Reuse</dt><dd>{s.license}</dd></div>
            </dl>
            <p className="links">
              <a href={s.url}>View source</a>
              {s.api_url && <> · <a href={s.api_url}>API request</a></>}
              {s.metadata_url && s.metadata_url !== s.url && <> · <a href={s.metadata_url}>Metadata</a></>}
            </p>
          </div>
        ))}
        <div className="source-card">
          <h3>EUR-Lex metadata (legislation)</h3>
          <p>
            Publications Office of the European Union, Cellar SPARQL endpoint{' '}
            <code>https://publications.europa.eu/webapi/rdf/sparql</code>, queried weekly. Used for the{' '}
            <a href="#/legislation">legislation register</a>; every act links to its official text on{' '}
            <a href="https://eur-lex.europa.eu/">EUR-Lex</a>. Reuse under Commission Decision 2011/833/EU, © European Union.
          </p>
        </div>
        {data.preliminary && (
          <div className="source-card">
            <h3>{data.preliminary.source.title} (preliminary {data.preliminary.period} figures)</h3>
            <p className="muted small">Shown separately as provisional; not used in charts, rankings or targets</p>
            <p>
              {data.preliminary.source.publisher}, published {fmtDate(data.preliminary.source.date)}; entered by hand and
              checked against the source table.{' '}
              {data.preliminary.superseded
                ? `No longer shown on the site: Eurostat has published ${data.preliminary.period}.`
                : `Shown on the overview and country pages until Eurostat publishes ${data.preliminary.period}.`}
            </p>
            <p className="links"><a href={data.preliminary.source.url}>View source</a></p>
          </div>
        )}
        <div className="source-card">
          <h3>Official policy documents (commitments)</h3>
          <p>
            Documents of the European Commission, the Council, the United Nations and national governments, quoted word
            for word on the <a href="#/commitments">commitments page</a>, where every quote links to its document.
          </p>
        </div>
        <p>All published files are listed, with downloads and examples, on the <a href="#/data">open data page</a>.</p>
      </section>
      <FreshnessPanel data={data} detailed />
    </>
  );
}
