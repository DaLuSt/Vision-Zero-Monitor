import { inSentence, isSmallCount, SMALL_COUNT } from '../lib/country';
import type { Point } from '../lib/indicators';
import { fmtInt } from '../lib/format';
import { Notice } from './States';

/** Caution for one country whose latest official total is small; nothing for other countries. */
export function SmallNumbers({ name, latest, fromZero = false }: {
  name: string; latest: Point | null;
  /** A year that the page compares with had 0 deaths, so that change has no percentage. */
  fromZero?: boolean;
}) {
  if (!latest || !isSmallCount(latest.value)) return null;
  return (
    <Notice>
      Small numbers: {inSentence(name)} had {fmtInt(latest.value)} road {latest.value === 1 ? 'death' : 'deaths'} in {latest.period}. With
      fewer than {SMALL_COUNT} deaths a year, rates, shares and percentages can change a lot by chance. Compare them with care.
      {fromZero && ' A change in percent cannot be calculated from 0 deaths.'}
    </Notice>
  );
}

/** The same caution for a chart with several countries. */
export function SmallNumbersInChart({ names }: { names: string[] }) {
  if (!names.length) return null;
  return (
    <Notice>
      Small numbers: {names.join(', ')}. With fewer than {SMALL_COUNT} deaths a year, this measure can change a lot by chance.
    </Notice>
  );
}
