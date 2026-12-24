import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { makeDataset } from '../../test/fixtures';
import { makeLegislation } from '../../test/legislationFixture';
import { Legislation } from './Legislation';

afterEach(() => { window.location.hash = ''; });

const renderPage = () => render(<Legislation load={() => Promise.resolve(makeLegislation())} today="2026-10-15" />);

describe('Legislation page', () => {
  it('summarises acts in force, pending proposals and upcoming deadlines', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'EU road safety legislation' })).toBeInTheDocument();
    expect(screen.getByText('Acts in force').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Commission proposals pending').parentElement).toHaveTextContent('1 more with unclear status');
    const deadlines = screen.getByRole('region', { name: 'Upcoming transposition deadlines' });
    expect(within(deadlines).getAllByRole('row')).toHaveLength(4); // header + 3
    expect(within(deadlines).getAllByRole('row')[1]).toHaveTextContent('26 Nov 2027');
    expect(screen.getByRole('note')).toHaveTextContent('does not assess whether a Member State has transposed');
  });

  it('lists pending proposals with the act they would amend, and keeps unclear ones apart', async () => {
    renderPage();
    const section = await screen.findByRole('region', { name: 'Proposals in the legislative process' });
    const row = within(section).getByRole('link', { name: /COM\(2023\) 126/ }).closest('li')!;
    expect(row).toHaveTextContent('Would amend: Directive (EU) 2015/413');
    expect(within(section).getByText('1 older proposal with unclear status')).toBeInTheDocument();
    expect(within(section).getByText(/may have ended/)).toBeInTheDocument();
  });

  it('shows the latest key step of a pending proposal and lists the others', async () => {
    const doc = makeLegislation();
    const step = (date: string, type: string, label: string) => ({ date, type, label, institution: 'EP' });
    doc.proposals.find((p) => p.reference === 'COM(2023) 126')!.procedure = {
      reference: '2023/0052', url: 'https://eur-lex.europa.eu/procedure/EN/2023_52',
      key_steps: [step('2023-03-01', 'A', 'Commission adopts the proposal'), step('2024-02-06', 'B', 'Parliament adopts its position')],
      latest_activity: step('2024-03-01', 'C', 'Discussion in the Council'),
    };
    render(<Legislation load={() => Promise.resolve(doc)} today="2026-10-15" />);
    const section = await screen.findByRole('region', { name: 'Proposals in the legislative process' });
    const row = within(section).getByRole('link', { name: /COM\(2023\) 126/ }).closest('li')!;
    expect(row).toHaveTextContent('Latest key step: Parliament adopts its position (6 Feb 2024)');
    expect(within(row).getByText('All 2 key steps')).toBeInTheDocument();
    const steps = within(row).getByRole('list', { name: 'Key steps of COM(2023) 126', hidden: true });
    expect(within(steps).getAllByRole('listitem', { hidden: true }).map((l) => l.textContent)).toEqual([
      '1 Mar 2023Commission adopts the proposal', '6 Feb 2024Parliament adopts its position',
    ]);
    expect(row).toHaveTextContent('Latest recorded activity: Discussion in the Council (1 Mar 2024).');
  });

  it('shows acts in force by default and filters by status and search', async () => {
    const user = userEvent.setup();
    renderPage();
    const register = await screen.findByRole('region', { name: 'Register of legal acts' });
    expect(within(register).getAllByRole('article')).toHaveLength(2);
    expect(within(register).getByText('2 of 4 acts, newest first.')).toBeInTheDocument();
    const cbe = within(register).getByRole('article', { name: /Directive \(EU\) 2015\/413/ });
    expect(cbe).toHaveTextContent('In force');
    expect(cbe).toHaveTextContent('Amendment proposed: COM(2023) 126');
    const proposalRow = within(cbe).getByText('Commission proposal', { selector: 'dt' }).parentElement!;
    expect(within(proposalRow).getByRole('link', { name: /COM\(2014\) 476/ })).toHaveAttribute('href', expect.stringContaining('CELEX:52014PC0476'));

    await user.selectOptions(within(register).getByLabelText('Status'), 'all');
    expect(within(register).getAllByRole('article')).toHaveLength(4);
    const old = within(register).getByRole('article', { name: /Directive 2006\/126\/EC/ });
    expect(old).toHaveTextContent('No longer in force');
    expect(old).toHaveTextContent('Curated addition');
    expect(within(old).getByText('Repealed by').nextSibling).toHaveTextContent('Directive (EU) 2025/2205');

    await user.type(within(register).getByLabelText('Search'), 'enforcement');
    expect(within(register).getAllByRole('article')).toHaveLength(1);
    expect(within(register).getByRole('article')).toHaveTextContent('Status not recorded');

    await user.clear(within(register).getByLabelText('Search'));
    await user.type(within(register).getByLabelText('Search'), 'no such act');
    expect(within(register).getByText('No acts match these filters.')).toBeInTheDocument();
  });

  it('marks transposition deadlines as passed or upcoming', async () => {
    renderPage();
    const register = await screen.findByRole('region', { name: 'Register of legal acts' });
    const recent = within(register).getByRole('article', { name: /2025\/2205/ });
    const deadlines = within(recent).getByText(/^Transposition deadlines?$/, { selector: 'dt' }).parentElement!;
    expect(within(deadlines).getAllByText('upcoming')).toHaveLength(3);
    const cbe = within(register).getByRole('article', { name: /2015\/413/ });
    expect(within(cbe).getByText('passed')).toBeInTheDocument();
  });

  it('shows an error with a link to EUR-Lex when the register cannot be loaded', async () => {
    render(<Legislation load={() => Promise.reject(new Error('Could not load legislation.json (HTTP 404).'))} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 404');
    expect(screen.getByRole('link', { name: 'EUR-Lex' })).toHaveAttribute('href', 'https://eur-lex.europa.eu/');
  });

  it('is reachable from the main navigation and works even if the statistics fail', async () => {
    window.location.hash = '#/legislation';
    await new Promise((r) => setTimeout(r, 0));
    render(<App load={() => Promise.reject(new Error('stats down'))} loadRegister={() => Promise.resolve(makeLegislation())} />);
    expect(await screen.findByRole('heading', { name: 'EU road safety legislation' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Policy pages' });
    expect(within(nav).getByRole('link', { name: 'Legislation' })).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the statistics pages independent of the register', async () => {
    window.location.hash = '#/';
    await new Promise((r) => setTimeout(r, 0));
    const loadRegister = vi.fn(() => Promise.resolve(makeLegislation()));
    render(<App load={() => Promise.resolve(makeDataset())} loadRegister={loadRegister} />);
    expect(await screen.findAllByRole('figure')).not.toHaveLength(0);
    expect(loadRegister).not.toHaveBeenCalled();
  });

  it('shows a timeline of each act with upcoming steps marked', async () => {
    renderPage();
    const register = await screen.findByRole('region', { name: 'Register of legal acts' });
    const act = within(register).getByRole('article', { name: /2025\/2205/ });
    const timeline = within(act).getByRole('list', { name: 'Timeline of Directive (EU) 2025/2205' });
    const items = within(timeline).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('1 Mar 2023');
    expect(items[0]).toHaveTextContent('Commission proposal COM(2023) 127');
    expect(items.at(-1)).toHaveTextContent('26 Nov 2029');
    expect(within(timeline).getAllByText('upcoming')).toHaveLength(3);
    const cbe = within(register).getByRole('article', { name: /2015\/413/ });
    expect(within(cbe).getByText('Not recorded in EUR-Lex: entry into force.')).toBeInTheDocument();
  });
});
