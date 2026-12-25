import { useMemo, useState } from 'react';
import type { Dataset, Observation, Status } from '../../types/data';
import { breakdownRecords, breakdownRecordsCsv, MEMBER_STATE_COUNT, type BreakdownRecord } from '../../lib/breakdowns';
import { toCsv } from '../../lib/csv';
import { downloadText } from '../../lib/exportChart';
import { fmtInt, fmtRate, STATUS_LABEL } from '../../lib/format';
import { EU } from '../../lib/indicators';
import { CountryOptions } from '../../components/CountryOptions';
import { StatusBadge } from '../../components/StatusBadge';
import { scrollArea } from '../../lib/scrollArea';

const PAGE_SIZE = 50;
const BREAKDOWN = 'by:';

/** Eurostat counts deaths of non-reporting countries as "unknown" in the EU total of a breakdown. */
function coverageNote(r: BreakdownRecord): string | null {
  return r.eu_members_reporting != null && r.eu_members_reporting < MEMBER_STATE_COUNT
    ? `Not comparable: only ${r.eu_members_reporting} of ${MEMBER_STATE_COUNT} countries reported this breakdown` : null;
}

const sourceName = (id: string) => id.replace('eurostat:', 'Eurostat ').replace('derived:', 'Derived: ');

export function DataExplorer({ data }: { data: Dataset }) {
  const periods = useMemo(() => [...new Set(data.observations.map((o) => o.period))].sort(), [data]);
  const geos = useMemo(() => {
    const seen = new Map<string, string>();
    data.observations.forEach((o) => seen.set(o.geo, o.geo_name));
    return [...seen.entries()];
  }, [data]);
  const outsideEu = useMemo(() => new Set(data.countries.filter((c) => !c.eu_member).map((c) => c.geo)), [data]);
  const code = (g: string) => <span className="muted">({g}{outsideEu.has(g) && ', not EU'})</span>;
  const [geo, setGeo] = useState('all');
  const [indicator, setIndicator] = useState<string>('road_fatalities');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [from, setFrom] = useState(periods[0] ?? '');
  const [to, setTo] = useState(periods[periods.length - 1] ?? '');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const bd = data.breakdowns ?? null;
  const dim = indicator.startsWith(BREAKDOWN) ? bd?.dimensions.find((d) => d.id === indicator.slice(BREAKDOWN.length)) : undefined;
  const records = useMemo(() => (bd && dim ? breakdownRecords(bd, dim, geos, data.countries) : null), [bd, dim, geos, data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows: (Observation | BreakdownRecord)[] = records ?? data.observations;
    return rows.filter((o) =>
      (geo === 'all' || o.geo === geo)
      && ('indicator' in o ? indicator === 'all' || o.indicator === indicator : category === 'all' || o.category === category)
      && (status === 'all' || o.status === status)
      && o.period >= from && o.period <= to
      && (!q || o.geo_name.toLowerCase().includes(q) || o.geo.toLowerCase() === q || o.period.includes(q)));
  }, [data, records, geo, indicator, category, status, from, to, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(0); };

  return (
    <section className="panel" aria-labelledby="explorer-heading">
      <h2 id="explorer-heading">Data explorer</h2>
      <p>
        All observations used by this dashboard, with their status and source, including road deaths by road user,
        mode of transport, age, sex and type of road. Missing values are listed explicitly.
        The CSV export contains exactly the rows matching the current filters. See the{' '}
        <a href="#/methodology">methodology</a> for definitions.
      </p>
      <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Filter observations">
        <label className="field"><span>Search</span>
          <input type="search" value={query} placeholder="Country or year" onChange={(e) => reset(setQuery)(e.target.value)} />
        </label>
        <label className="field"><span>Geography</span>
          <select value={geo} onChange={(e) => reset(setGeo)(e.target.value)}>
            <option value="all">All</option>
            {geos.filter(([g]) => g === EU).map(([g, n]) => <option key={g} value={g}>{n}</option>)}
            <CountryOptions countries={data.countries} />
          </select>
        </label>
        <label className="field"><span>Indicator</span>
          <select value={indicator} onChange={(e) => { reset(setIndicator)(e.target.value); setCategory('all'); }}>
            <option value="all">All totals and rates</option>
            {data.indicators.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            {bd?.dimensions.map((d) => (
              <option key={d.id} value={BREAKDOWN + d.id}>Road fatalities by {d.label.toLowerCase()}</option>
            ))}
          </select>
        </label>
        {dim && (
          <label className="field"><span>{dim.label}</span>
            <select value={category} onChange={(e) => reset(setCategory)(e.target.value)}>
              <option value="all">All</option>
              {dim.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
        )}
        <label className="field"><span>Status</span>
          <select value={status} onChange={(e) => reset(setStatus)(e.target.value as Status | 'all')}>
            <option value="all">All</option>
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="field"><span>From</span>
          <select value={from} onChange={(e) => reset(setFrom)(e.target.value)}>
            {periods.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className="field"><span>To</span>
          <select value={to} onChange={(e) => reset(setTo)(e.target.value)}>
            {periods.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </form>
      <div className="explorer-bar">
        <p aria-live="polite">{filtered.length.toLocaleString('en-GB')} {filtered.length === 1 ? 'observation' : 'observations'}</p>
        <button type="button" className="button" disabled={!filtered.length}
          onClick={() => downloadText(
            dim ? breakdownRecordsCsv(filtered as BreakdownRecord[]) : toCsv(filtered as Observation[], data.countries),
            `eu-road-safety-${dim ? `deaths-by-${dim.id.replace('_', '-')}` : 'observations'}-${new Date().toISOString().slice(0, 10)}.csv`,
          )}>
          Download CSV
        </button>
      </div>
      {filtered.length === 0 ? (
        <p className="state state--empty">No observations match these filters.</p>
      ) : (
        <div {...scrollArea('Filtered observations')}>
          <table className="data-table">
            <caption className="visually-hidden">Filtered observations</caption>
            <thead>
              <tr>
                <th scope="col">Geography</th><th scope="col">Year</th><th scope="col">{dim?.label ?? 'Indicator'}</th>
                <th scope="col" className="num">Value</th><th scope="col">Unit</th><th scope="col">Status</th><th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => ('category' in o ? (
                <tr key={`${o.geo}-${o.category}-${o.period}`}>
                  <th scope="row">{o.geo_name} {code(o.geo)}</th>
                  <td>{o.period}</td>
                  <td>{o.category_label}</td>
                  <td className="num">{fmtInt(o.value)}</td>
                  <td>{dim?.unit}{coverageNote(o) && <span className="row-note">{coverageNote(o)}</span>}</td>
                  <td><StatusBadge status={o.status} flag={null} compact /></td>
                  <td><a href={dim?.source_url}>{sourceName(o.source_id)}</a></td>
                </tr>
              ) : (
                <tr key={`${o.geo}-${o.indicator}-${o.period}`}>
                  <th scope="row">{o.geo_name} {code(o.geo)}</th>
                  <td>{o.period}</td>
                  <td>{data.indicators.find((i) => i.id === o.indicator)?.name ?? o.indicator}</td>
                  <td className="num">{o.indicator === 'road_fatalities_per_million' ? fmtRate(o.value) : fmtInt(o.value)}</td>
                  <td>{o.unit}</td>
                  <td><StatusBadge status={o.status} flag={o.source_flag} compact /></td>
                  <td><a href={o.source_url}>{sourceName(o.source_id)}</a></td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="button button--ghost" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
          <span>Page {current + 1} of {pages}</span>
          <button type="button" className="button button--ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
