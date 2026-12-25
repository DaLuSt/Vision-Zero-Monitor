import type { Country } from '../types/data';
import { splitCountries } from '../lib/country';

/** Options for a country select; countries outside the EU are in a group of their own. */
export function CountryOptions({ countries }: { countries: Country[] }) {
  const { eu, other } = splitCountries(countries);
  const options = (list: Country[]) => list.map((c) => <option key={c.geo} value={c.geo}>{c.name}</option>);
  if (!other.length) return options(eu);
  return (
    <>
      <optgroup label="EU Member States">{options(eu)}</optgroup>
      <optgroup label="Not EU Member States">{options(other)}</optgroup>
    </>
  );
}
