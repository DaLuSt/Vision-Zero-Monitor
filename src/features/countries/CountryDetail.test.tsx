import { render, screen, within } from '@testing-library/react';
import App from '../../App';
import { makeDataset } from '../../test/fixtures';
import { makeLegislation } from '../../test/legislationFixture';
import { makeCommitments, makeCommitmentsWithNational } from '../../test/commitmentsFixture';

afterEach(() => { window.location.hash = ''; vi.useRealTimers(); });

async function renderCountry(geo: string, opts: { register?: () => Promise<never> } = {}) {
  window.location.hash = `#/countries/${geo}`;
  await new Promise((r) => setTimeout(r, 0));
  return render(
    <App load={() => Promise.resolve(makeDataset())}
      loadRegister={opts.register ?? (() => Promise.resolve(makeLegislation()))}
      loadPledges={() => Promise.resolve(makeCommitments())} />,
  );
}

describe('Country page', () => {
  it('compares the country with the EU and ranks its rate', async () => {
    await renderCountry('NL');
    expect(await screen.findByRole('heading', { name: 'Netherlands', level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/In 2023, the Netherlands recorded/)).toHaveTextContent(
      'In 2023, the Netherlands recorded 30.0 road deaths per million inhabitants, against 40.0 for the EU as a whole. That is the lowest rate of the 2 Member States with a figure for 2023.');
  });

  it('shows the preliminary figure for the next year with "the Netherlands" in the sentence', async () => {
    window.location.hash = '#/countries/NL';
    await new Promise((r) => setTimeout(r, 0));
    const preliminary = {
      schema_version: '1.0.0', generated_at: '2026-12-09T06:00:00Z', reviewed_at: '2026-12-09',
      indicator: 'preliminary_fatalities' as const, period: '2024', status: 'provisional' as const, superseded: false,
      eurostat_latest_period: '2023',
      source: { title: 'Synthetic preliminary figures', publisher: 'Test', date: '2026-10-27', url: 'https://example.org/p',
        table: 'Table', basis: 'Synthetic basis for tests', eu_total_note: '', source_id: 'ec:dgmove_preliminary_2024' },
      values: [{ geo: 'NL', value: 40, validated_in_care: true, note: null, previous_period: '2023', previous_value: 50, change_pct: -20 }],
    };
    render(<App load={() => Promise.resolve(makeDataset({ preliminary }))}
      loadRegister={() => Promise.resolve(makeLegislation())} loadPledges={() => Promise.resolve(makeCommitments())} />);
    const panel = await screen.findByRole('region', { name: 'Preliminary 2024 figure' });
    expect(panel).toHaveTextContent('40 road deaths in the Netherlands in 2024');
  });

  it('shows who dies, by road user and mode of transport', async () => {
    await renderCountry('NL');
    const who = await screen.findByRole('region', { name: 'Who dies on the roads in the Netherlands' });
    expect(within(who).getAllByRole('table')).toHaveLength(2);
    expect(within(who).getByRole('rowheader', { name: /Cyclists/ })).toBeInTheDocument();
    expect(within(who).getByRole('link', { name: /Trends and details/ })).toHaveAttribute('href', '#/road-users?geo=NL');
  });

  it('lists EU commitments covering the country and says national strategies are not yet covered', async () => {
    await renderCountry('NL');
    const section = await screen.findByRole('region', { name: 'Commitments covering the Netherlands' });
    // The commitments load separately from the statistics: wait for them before checking.
    expect(await within(section).findByText(/not yet covered by this site/)).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'Halve road deaths and serious injuries by 2030' })).toHaveAttribute('href', '#/commitments');
    expect(within(section).queryByText('Second Decade of Action for Road Safety')).not.toBeInTheDocument(); // global, not EU
    expect(within(section).getByText(/apply to the EU as a whole/)).toBeInTheDocument();
  });

  it('shows the national strategy and its target when the site covers it', async () => {
    window.location.hash = '#/countries/NL';
    await new Promise((r) => setTimeout(r, 0));
    render(<App load={() => Promise.resolve(makeDataset())} loadRegister={() => Promise.resolve(makeLegislation())}
      loadPledges={() => Promise.resolve(makeCommitmentsWithNational())} />);
    const section = await screen.findByRole('region', { name: 'Commitments covering the Netherlands' });
    expect(await within(section).findByRole('link', { name: 'Teststrategie' })).toHaveAttribute('href', 'https://example.org/spv.pdf');
    expect(within(section).getByText(/target value 300 road deaths in 2030/)).toBeInTheDocument();
    expect(within(section).queryByText(/not yet covered by this site/)).not.toBeInTheDocument();
  });

  it('shows the latest official figure and a readable date for a national target that is not measured', async () => {
    window.location.hash = '#/countries/NL';
    await new Promise((r) => setTimeout(r, 0));
    const doc = makeCommitmentsWithNational();
    const national = doc.commitments[doc.commitments.length - 1];
    national.date = '2025-12-18';
    Object.assign(national.targets[0], {
      outcomes: [], not_measured_reason: 'Not a single-year target.', reference: { period: 2023, value: 560, status: 'unknown' },
    });
    render(<App load={() => Promise.resolve(makeDataset())} loadRegister={() => Promise.resolve(makeLegislation())}
      loadPledges={() => Promise.resolve(doc)} />);
    const section = await screen.findByRole('region', { name: 'Commitments covering the Netherlands' });
    expect(await within(section).findByText(/Not a single-year target/)).toHaveTextContent('Official figure 2023: 560 road deaths.');
    expect(within(section).getByText(/18 Dec 2025/)).toBeInTheDocument();
  });

  it('lists upcoming transposition deadlines without judging compliance', async () => {
    vi.useFakeTimers({ now: new Date('2026-10-15T12:00:00Z'), shouldAdvanceTime: true, toFake: ['Date'] });
    await renderCountry('NL');
    const section = await screen.findByRole('region', { name: 'Upcoming EU transposition deadlines' });
    expect(within(section).getByText(/does not track whether a country has done so/)).toBeInTheDocument();
    const item = (await within(section).findByRole('link', { name: /2025\/2205/ })).closest('li')!;
    expect(item).toHaveTextContent('26 Nov 2027, 26 Nov 2028, 26 Nov 2029'); // staged deadlines grouped per directive
  });

  it('keeps the rest of the page when the legislation file cannot be loaded', async () => {
    await renderCountry('NL', { register: () => Promise.reject(new Error('HTTP 404')) });
    expect(await screen.findByText('The legislation register could not be loaded.')).toBeInTheDocument();
    expect(screen.getByRole('figure', { name: 'Road deaths, Netherlands' })).toBeInTheDocument();
  });
});
