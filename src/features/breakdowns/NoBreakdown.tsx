import { inSentence } from '../../lib/country';

/** For a country without any complete breakdown (road users page and country page). */
export function NoBreakdown({ name }: { name: string }) {
  return (
    <p>
      No breakdown is available for {inSentence(name)}. In the years with road deaths, Eurostat does not give the road
      user, mode of transport, age, sex or type of road.
    </p>
  );
}
