import { makeDataset, makeDatasetWithNonEu } from '../test/fixtures';
import { euComparison, inSentence, isSmallCount, ordinal, rankPhrase, splitCountries } from './country';

describe('euComparison', () => {
  const d = makeDataset();

  it('compares the latest rate with the EU rate of the same year and ranks it (1 = lowest)', () => {
    expect(euComparison(d.observations, d.countries, 'NL')).toEqual({ period: '2023', rate: 30, euRate: 40, rank: 1, ranked: 2 });
    expect(euComparison(d.observations, d.countries, 'BE')).toMatchObject({ rank: 2, ranked: 2 });
  });

  it('ranks Member States only among themselves, and gives other countries no rank', () => {
    const all = makeDatasetWithNonEu(); // Norway has a lower rate than every Member State
    for (const geo of ['NL', 'BE']) {
      expect(euComparison(all.observations, all.countries, geo)).toEqual(euComparison(d.observations, d.countries, geo));
    }
    expect(euComparison(all.observations, all.countries, 'NO')).toEqual({ period: '2023', rate: 16, euRate: 40, rank: null, ranked: 2 });
  });

  it('returns null when a country has no rate', () => {
    expect(euComparison(d.observations, d.countries, 'XX')).toBeNull();
  });
});

it('splits Member States from other countries, each by name', () => {
  const { eu, other } = splitCountries([...makeDatasetWithNonEu().countries].reverse());
  expect(eu.map((c) => c.name)).toEqual(['Belgium', 'Malta', 'Netherlands']);
  expect(other.map((c) => c.name)).toEqual(['Liechtenstein', 'Norway']);
});

it('calls a total small below 50, including 0 but not a missing value', () => {
  expect([0, 49, 50, null].map(isSmallCount)).toEqual([true, true, false, false]);
});

it('phrases ranks naturally', () => {
  expect([rankPhrase(1, 27), rankPhrase(6, 27), rankPhrase(27, 27)]).toEqual(['the lowest', 'the 6th lowest', 'the highest']);
});

it.each([[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [22, '22nd'], [27, '27th']])(
  'ordinal(%i) = %s', (n, s) => expect(ordinal(n)).toBe(s));

it('uses the article for the Netherlands in sentences', () => {
  expect([inSentence('Netherlands'), inSentence('Belgium')]).toEqual(['the Netherlands', 'Belgium']);
});
