import type { Dataset } from '../../types/data';
import { pointAt, series } from '../../lib/indicators';
import { fmtDate, fmtInt, fmtPct } from '../../lib/format';
import { StatusBadge } from '../../components/StatusBadge';

const EU = 'EU27_2020';

/**
 * The European Commission's preliminary road deaths for the year after Eurostat's latest, shown
 * beside the official figures and never mixed into them. Hidden once Eurostat publishes that year
 * for the EU, or for this country.
 */
export function PreliminaryFigure({ data, geo, name }: { data: Dataset; geo: string; name: string }) {
  const p = data.preliminary;
  const row = p && !p.superseded ? p.values.find((v) => v.geo === geo) : undefined;
  if (!p || !row || pointAt(series(data.observations, geo, 'road_fatalities'), p.period)?.value != null) return null;
  const members = new Set(data.countries.filter((c) => c.eu_member).map((c) => c.geo));
  const validatedCount = p.values.filter((v) => v.validated_in_care && members.has(v.geo)).length;
  const headingId = `preliminary-${geo}`;

  return (
    <section className="panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Preliminary {p.period} figure</h2>
      <p>
        <strong>{fmtInt(row.value)}</strong> road deaths in {name} in {p.period}, according to figures the European
        Commission published on {fmtDate(p.source.date)}. <StatusBadge status="provisional" compact />
        {row.change_pct != null && row.previous_value != null && (
          <> That is {fmtPct(row.change_pct)} compared with Eurostat's {row.previous_period} figure
            ({fmtInt(row.previous_value)}).</>
        )}
      </p>
      <p className="small muted">
        {geo === EU
          ? `Combines figures validated in the EU CARE database for ${validatedCount} Member State${validatedCount === 1 ? '' : 's'} with national figures for the others, which can still change. `
          : row.validated_in_care
            ? 'Validated in the EU CARE database at the time of publication. '
            : 'From national sources; it can still change before Eurostat publishes it. '}
        {row.note ? `${row.note} ` : ''}
        Eurostat has not published {p.period} yet, so this figure is not used in the charts, rankings or target
        calculations on this site; they switch to the official figure when Eurostat publishes it. Source:{' '}
        <a href={p.source.url} rel="noopener noreferrer">{p.source.title}</a> ({p.source.publisher}).
      </p>
    </section>
  );
}
