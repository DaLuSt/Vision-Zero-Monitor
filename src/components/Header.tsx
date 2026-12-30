import type { Dataset } from '../types/data';
import type { Route } from '../lib/router';
import { fmtDate } from '../lib/format';
import { lastChecked } from '../lib/site';

interface NavItem { href: string; label: string; pages: Route['page'][] }

/** Five sections. Sections with more than one page list them in a second row while you are in the section. */
const NAV: (NavItem & { sub?: NavItem[] })[] = [
  { href: '#/', label: 'Overview', pages: ['overview'] },
  { href: '#/countries', label: 'Countries', pages: ['countries', 'country'] },
  { href: '#/road-users', label: 'Road users', pages: ['road-users'] },
  {
    href: '#/commitments', label: 'Policy', pages: ['commitments', 'legislation'],
    sub: [
      { href: '#/commitments', label: 'Commitments', pages: ['commitments'] },
      { href: '#/legislation', label: 'Legislation', pages: ['legislation'] },
    ],
  },
  {
    href: '#/data', label: 'Data', pages: ['data', 'explorer', 'charts', 'methodology', 'sources'],
    sub: [
      { href: '#/data', label: 'Downloads', pages: ['data'] },
      { href: '#/explorer', label: 'Data explorer', pages: ['explorer'] },
      { href: '#/charts', label: 'Chart builder', pages: ['charts'] },
      { href: '#/methodology', label: 'Methodology', pages: ['methodology'] },
      { href: '#/sources', label: 'Sources', pages: ['sources'] },
    ],
  },
];

export function latestRetrieval(data: Dataset | null): string | null {
  if (!data) return null;
  const times = data.metadata.sources.map((s) => s.retrieved_at).filter(Boolean).sort();
  return times.length ? times[times.length - 1] : null;
}

function StatusIndicator({ data }: { data: Dataset | null }) {
  if (!data) return null;
  const ps = data.pipelineStatus;
  let label: string;
  let tone: 'ok' | 'fail';
  if (ps?.last_outcome === 'failure') {
    tone = 'fail';
    label = 'Latest update check failed – showing last valid data';
  } else if (!data.metadata.validation.passed) {
    tone = 'fail';
    label = 'Validation errors';
  } else {
    // Validation warnings are notes on the source data (see the sources page), not errors.
    tone = 'ok';
    label = 'Validated';
  }
  const icon = tone === 'ok' ? '✓' : '✕';
  return (
    <a className={`status-pill status-pill--${tone}`} href="#/sources">
      <span aria-hidden="true">{icon}</span> {label}
    </a>
  );
}

export function Header({ route, data }: { route: Route; data: Dataset | null }) {
  const section = NAV.find((n) => n.pages.includes(route.page));
  const refreshed = latestRetrieval(data);
  const checked = lastChecked();
  const period = data?.metadata.coverage.period;
  return (
    <header className="site-header">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <div className="site-header__inner">
        <div className="brand">
          <p className="brand__eyebrow">Independent public-interest data</p>
          <h1 className="brand__title"><a href="#/">Vision Zero Monitor</a></h1>
          {route.page === 'overview' && (
            <p className="brand__mission">Road deaths, road safety laws and targets in the EU, from official sources.</p>
          )}
        </div>
        {data ? (
          <dl className="header-meta">
            <div><dt>{checked ? 'Last checked' : 'Data retrieved'}</dt><dd>{fmtDate(checked ?? refreshed)}</dd></div>
            <div><dt>Reference year</dt><dd>{period ?? 'Not available'}</dd></div>
            <div><dt>Data status</dt><dd><StatusIndicator data={data} /></dd></div>
          </dl>
        ) : (
          // Invisible, same size: without it the menu below moves down when the data arrive.
          <div className="header-meta header-meta--reserved" aria-hidden="true">
            {['00 Mmm 0000', '0000', '✓ Status text'].map((text, i) => (
              <div key={text}><p>Label of item</p><p>{i === 2 ? <span className="status-pill">{text}</span> : text}</p></div>
            ))}
          </div>
        )}
      </div>
      <nav className="site-nav" aria-label="Main">
        <ul className="nav-list">
          {NAV.map((n) => (
            <li key={n.label}>
              {/* "true" marks the section when the current page is another one in it. */}
              <a href={n.href} aria-current={!n.pages.includes(route.page) ? undefined : n.sub && n.pages[0] !== route.page ? 'true' : 'page'}>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {section?.sub && (
        <nav className="site-nav site-nav--sub" aria-label={`${section.label} pages`}>
          <ul className="nav-list">
            {section.sub.map((n) => (
              <li key={n.href}>
                <a href={n.href} aria-current={n.pages.includes(route.page) ? 'page' : undefined}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
