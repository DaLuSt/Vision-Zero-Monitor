import type { Dataset } from '../../types/data';
import { inSentence } from '../../lib/country';
import { series } from '../../lib/indicators';

/** For a country without any complete breakdown, or with `by` (a dimension label) without that one. */
export function NoBreakdown({ data, geo, by }: { data: Dataset; geo: string; by?: string }) {
  const name = data.countries.find((c) => c.geo === geo)?.name;
  const place = name ? inSentence(name) : 'the EU';
  if (by) return <p>No breakdown by {by.toLowerCase()} is available for {place}.</p>;
  const hasDeaths = series(data.observations, geo, 'road_fatalities').some((p) => (p.value ?? 0) > 0);
  return (
    <p>
      No breakdown is available for {place}.
      {hasDeaths && ' In the years with road deaths, Eurostat does not give the road user, mode of transport, age, sex or type of road.'}
    </p>
  );
}
