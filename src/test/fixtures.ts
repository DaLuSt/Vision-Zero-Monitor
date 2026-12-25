/**
 * SYNTHETIC test fixtures for frontend unit tests only.
 * Values are invented and must never be used as, or copied into, production data.
 */
import type { Breakdowns, BreakdownSeries, Dataset, Observation, Status, IndicatorId } from '../types/data';

const SRC = 'https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table';

export function obs(geo: string, indicator: IndicatorId, period: string, value: number | null, status: Status = value == null ? 'missing' : 'unknown', flag: string | null = null): Observation {
  return {
    geo, geo_name: { EU27_2020: 'European Union', NL: 'Netherlands', BE: 'Belgium', MT: 'Malta', LI: 'Liechtenstein', NO: 'Norway' }[geo] ?? geo,
    indicator, period, frequency: 'annual', value,
    unit: indicator === 'road_fatalities_per_million' ? 'per million inhabitants' : 'persons',
    status, source_flag: flag, source_id: indicator === 'road_fatalities_per_million' ? 'derived:road_fatalities_per_million' : 'eurostat:tran_sf_roadus',
    source_url: SRC, source_published_at: '2026-08-25T21:00:00Z', retrieved_at: '2026-10-14T06:00:00Z',
  };
}

export function makeDataset(overrides: Partial<Dataset> = {}): Dataset {
  const observations: Observation[] = [
    obs('EU27_2020', 'road_fatalities', '2018', 1100),
    obs('EU27_2020', 'road_fatalities', '2019', 1000),
    obs('EU27_2020', 'road_fatalities', '2020', 900),
    obs('EU27_2020', 'road_fatalities', '2021', null),
    obs('EU27_2020', 'road_fatalities', '2022', 850),
    obs('EU27_2020', 'road_fatalities', '2023', 800),
    obs('EU27_2020', 'road_fatalities_per_million', '2022', 42.5),
    obs('EU27_2020', 'road_fatalities_per_million', '2023', 40, 'provisional', 'p'),
    obs('NL', 'road_fatalities', '2019', 100),
    obs('NL', 'road_fatalities', '2020', null),
    obs('NL', 'road_fatalities', '2021', null),
    obs('NL', 'road_fatalities', '2022', 90),
    obs('NL', 'road_fatalities', '2023', 80),
    obs('NL', 'road_fatalities_per_million', '2023', 30),
    obs('BE', 'road_fatalities', '2019', 200),
    obs('BE', 'road_fatalities', '2022', 220),
    obs('BE', 'road_fatalities', '2023', 210),
    obs('BE', 'road_fatalities_per_million', '2023', 50),
    obs('MT', 'road_fatalities', '2019', 10),
    obs('MT', 'road_fatalities', '2022', 12),
    obs('MT', 'road_fatalities', '2023', null),
    obs('NL', 'population_average', '2022', 17_700_000),
    obs('NL', 'population_average', '2023', 17_800_000, 'provisional', 'p'),
  ];
  return {
    observations,
    countries: [
      { geo: 'BE', iso2: 'BE', name: 'Belgium', eu_member: true },
      { geo: 'MT', iso2: 'MT', name: 'Malta', eu_member: true },
      { geo: 'NL', iso2: 'NL', name: 'Netherlands', eu_member: true },
    ],
    indicators: [
      { id: 'road_fatalities', name: 'Road fatalities', description: '', unit: 'persons', value_type: 'count', source_id: 'eurostat:tran_sf_roadus', derivation: '' },
      { id: 'road_fatalities_per_million', name: 'Road fatalities per million inhabitants', description: '', unit: 'per million inhabitants', value_type: 'rate', source_id: 'derived', derivation: '' },
    ],
    metadata: {
      schema_version: '1.0.0', generated_at: '2026-10-14T06:00:00Z', content_hash: 'sha256:test',
      frequency_notice: 'Official fatality statistics are published periodically. This dashboard checks for updated data weekly; the underlying figures are not necessarily weekly.',
      sources: [{
        id: 'eurostat:tran_sf_roadus', publisher: 'Eurostat', title: 'Persons killed in road accidents', dataset: 'tran_sf_roadus',
        role: 'primary', url: SRC, api_url: 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/tran_sf_roadus',
        metadata_url: 'https://ec.europa.eu/eurostat/cache/metadata/en/tran_sf_road_esms.htm',
        source_published_at: '2026-08-25T21:00:00Z', retrieved_at: '2026-10-14T06:00:00Z', latest_period_in_source: '2023',
        status_flag_labels: {}, license: 'Eurostat reuse policy',
      }],
      targets: [{
        id: 'eu_2030', name: 'EU 2030', geo: 'EU27_2020', indicator: 'road_fatalities', baseline_period: '2019',
        target_period: '2030', reduction_fraction: 0.5, baseline_value: 1000, baseline_status: 'unknown', target_value: 500,
        policy_reference: '', policy_url: '', note: 'Deaths only.',
      }],
      coverage: { period: '2023', member_states_reporting: 2, member_states_total: 27, missing: ['MT'] },
      validation: { passed: true, errors: [], warnings: [{ level: 'warning', code: 'coverage', message: '2023: no data for MT' }] },
      revisions: { compared_with: null, changed: 0, added: 0, removed: 0 },
    },
    breakdowns: makeBreakdowns(),
    pipelineStatus: {
      schema_version: '1.0.0', last_attempt_at: '2026-10-14T06:00:00Z', last_outcome: 'success',
      last_success_at: '2026-10-14T06:00:00Z', message: 'ok', run_url: null,
    },
    ...overrides,
  };
}

/** jsdom has no layout: give elements a size so that Recharts draws its charts. Returns a function that undoes it. */
export function drawCharts(): () => void {
  const size = [
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640),
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(280),
  ];
  return () => size.forEach((s) => s.mockRestore());
}

/**
 * SYNTHETIC: the dataset above plus two countries outside the EU. Norway has the lowest rate of all and a complete
 * breakdown; Liechtenstein has the highest rate, 0 deaths in 2019 and 2022, and 3 deaths in 2023, all "unknown".
 */
export function makeDatasetWithNonEu(): Dataset {
  const d = makeDataset();
  d.countries.push(
    { geo: 'LI', iso2: 'LI', name: 'Liechtenstein', eu_member: false },
    { geo: 'NO', iso2: 'NO', name: 'Norway', eu_member: false },
  );
  d.observations.push(
    obs('LI', 'road_fatalities', '2019', 0),
    obs('LI', 'road_fatalities', '2022', 0),
    obs('LI', 'road_fatalities', '2023', 3),
    obs('LI', 'population_average', '2023', 40_000),
    obs('LI', 'road_fatalities_per_million', '2022', 0),
    obs('LI', 'road_fatalities_per_million', '2023', 75),
    obs('NO', 'road_fatalities', '2019', 100),
    obs('NO', 'road_fatalities', '2022', 110),
    obs('NO', 'road_fatalities', '2023', 88),
    obs('NO', 'population_average', '2023', 5_500_000),
    obs('NO', 'road_fatalities_per_million', '2023', 16),
  );
  const bd = d.breakdowns!;
  for (const dim of bd.dimensions as { id: 'road_user' | 'vehicle'; categories: { id: string }[] }[]) {
    dim.categories.forEach((c, i) => {
      const unknown = i === dim.categories.length - 1;
      // As published: the last vehicle group is empty too, because it also needs codes that are absent.
      bd.series.push(
        bs('LI', dim.id, c.id, [null, 0, null, null, 0, unknown && dim.id === 'road_user' ? 3 : null]),
        bs('NO', dim.id, c.id, [null, 25, null, null, 27, unknown ? 1 : 29]),
      );
    });
  }
  return d;
}

const PERIODS = ['2018', '2019', '2020', '2021', '2022', '2023'];

function bs(geo: string, dimension: 'road_user' | 'vehicle', category: string, values: (number | null)[]): BreakdownSeries {
  return { geo, dimension, category, values, statuses: values.map((v) => (v == null ? 'missing' : 'unknown')) };
}

/** SYNTHETIC breakdowns. EU 2018 coverage is deliberately incomplete; MT has a high "unknown" share. */
export function makeBreakdowns(): Breakdowns {
  const dim = (id: 'road_user' | 'vehicle', label: string, cats: [string, string][]) => ({
    id, label, description: `${label} description`, unit: 'persons' as const,
    source_id: id === 'road_user' ? 'eurostat:tran_sf_roadus' : 'eurostat:tran_sf_roadve',
    source_url: `https://ec.europa.eu/eurostat/databrowser/view/${id === 'road_user' ? 'tran_sf_roadus' : 'tran_sf_roadve'}/default/table`,
    source_published_at: '2026-08-25T21:00:00Z', retrieved_at: '2026-10-14T06:00:00Z',
    categories: cats.map(([cid, clabel]) => ({ id: cid, label: clabel, description: `${clabel} description`, source_categories: [cid] })),
    eu_members_reporting: [26, 27, 27, 27, 27, 27],
  });
  return {
    schema_version: '1.1.0',
    generated_at: '2026-10-14T06:00:00Z',
    periods: PERIODS,
    dimensions: [
      dim('road_user', 'Road user', [['DRIV', 'Drivers and riders'], ['PAS', 'Passengers'], ['PED', 'Pedestrians'], ['UNK', 'Unknown']]),
      dim('vehicle', 'Mode of transport', [['CAR', 'Car occupants'], ['CYCLE', 'Cyclists'], ['PED', 'Pedestrians'], ['OTHER', 'Other and unknown']]),
    ],
    series: [
      bs('EU27_2020', 'road_user', 'DRIV', [700, 650, 600, null, 560, 530]),
      bs('EU27_2020', 'road_user', 'PAS', [150, 150, 130, null, 120, 110]),
      bs('EU27_2020', 'road_user', 'PED', [150, 190, 160, null, 160, 150]),
      bs('EU27_2020', 'road_user', 'UNK', [100, 10, 10, null, 10, 10]),
      bs('EU27_2020', 'vehicle', 'CAR', [500, 450, 400, null, 380, 360]),
      bs('EU27_2020', 'vehicle', 'CYCLE', [200, 200, 180, null, 170, 160]),
      bs('EU27_2020', 'vehicle', 'PED', [150, 190, 160, null, 160, 150]),
      bs('EU27_2020', 'vehicle', 'OTHER', [250, 160, 160, null, 140, 130]),
      bs('NL', 'road_user', 'DRIV', [null, 70, null, null, 65, 60]),
      bs('NL', 'road_user', 'PAS', [null, 10, null, null, 10, 8]),
      bs('NL', 'road_user', 'PED', [null, 15, null, null, 10, 9]),
      bs('NL', 'road_user', 'UNK', [null, 5, null, null, 5, 3]),
      bs('NL', 'vehicle', 'CAR', [null, 40, null, null, 35, 30]),
      bs('NL', 'vehicle', 'CYCLE', [null, 40, null, null, 40, 36]),
      bs('NL', 'vehicle', 'PED', [null, 15, null, null, 10, 9]),
      bs('NL', 'vehicle', 'OTHER', [null, 5, null, null, 5, 5]),
      bs('MT', 'road_user', 'DRIV', [null, 6, null, null, 6, null]),
      bs('MT', 'road_user', 'PAS', [null, 1, null, null, 1, null]),
      bs('MT', 'road_user', 'PED', [null, 1, null, null, 1, null]),
      bs('MT', 'road_user', 'UNK', [null, 2, null, null, 4, null]),
      bs('MT', 'vehicle', 'CAR', [null, 5, null, null, 6, null]),
      bs('MT', 'vehicle', 'CYCLE', [null, 1, null, null, 1, null]),
      bs('MT', 'vehicle', 'PED', [null, 1, null, null, 1, null]),
      bs('MT', 'vehicle', 'OTHER', [null, 3, null, null, 4, null]),
    ],
  };
}
