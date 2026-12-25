import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { makeBreakdowns, makeDataset, makeDatasetWithNonEu } from '../../test/fixtures';
import { DataExplorer } from './DataExplorer';

afterEach(() => vi.restoreAllMocks());

it('filters a breakdown by category, marks EU years that are not comparable and exports those rows', async () => {
  const user = userEvent.setup();
  const blobs: Blob[] = [];
  URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return 'blob:x'; });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<DataExplorer data={makeDataset({ breakdowns: makeBreakdowns() })} />);

  expect(screen.queryByLabelText('Road user')).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Indicator'), 'Road fatalities by road user');
  await user.selectOptions(screen.getByLabelText('Geography'), 'EU27_2020');
  await user.selectOptions(screen.getByLabelText('Road user'), 'Pedestrians');

  expect(screen.getByText(/^6 observations$/)).toBeInTheDocument();
  const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
  expect(rows[0]).toHaveTextContent(/2018.*150.*only 26 of 27 countries reported/);
  expect(rows[5]).toHaveTextContent(/2023Pedestrians150persons/);
  expect(rows[5]).not.toHaveTextContent('Not comparable');

  await user.click(screen.getByRole('button', { name: 'Download CSV' }));
  const text = await new Promise<string>((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.readAsText(blobs[0]);
  });
  const lines = text.trim().split('\r\n');
  expect(lines).toHaveLength(7);
  expect(lines[1]).toContain('road_user,PED,Pedestrians,2018,150,unknown,26');
  expect(lines[0]).toMatch(/,source_id,eu_member$/);
  expect(lines[1]).toMatch(/,eurostat:tran_sf_roadus,$/); // the EU total is not a country

  // Leaving the breakdown shows the totals again and drops the category filter.
  await user.selectOptions(screen.getByLabelText('Indicator'), 'road_fatalities');
  expect(screen.queryByLabelText('Road user')).not.toBeInTheDocument();
});

it('says which countries are not in the EU, in the filter and in every row', async () => {
  const user = userEvent.setup();
  render(<DataExplorer data={makeDatasetWithNonEu()} />);
  const select = screen.getByLabelText('Geography');
  expect(within(select).getAllByRole('option').slice(0, 2).map((o) => o.textContent)).toEqual(['All', 'European Union']);
  expect(within(within(select).getByRole('group', { name: 'EU Member States' })).getAllByRole('option')).toHaveLength(3);
  expect(within(within(select).getByRole('group', { name: 'Not EU Member States' })).getAllByRole('option')).toHaveLength(2);
  for (const indicator of ['road_fatalities', 'by:road_user']) {
    await user.selectOptions(screen.getByLabelText('Indicator'), indicator);
    await user.selectOptions(select, 'NO');
    expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('Norway (NO, not EU)');
    await user.selectOptions(select, 'NL');
    expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('Netherlands (NL)');
  }
});

it('exports for every row whether the country is in the EU', async () => {
  const user = userEvent.setup();
  const blobs: Blob[] = [];
  URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return 'blob:x'; });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<DataExplorer data={makeDatasetWithNonEu()} />);
  for (const indicator of ['road_fatalities', 'by:road_user']) {
    await user.selectOptions(screen.getByLabelText('Indicator'), indicator);
    await user.click(screen.getByRole('button', { name: 'Download CSV' }));
    const [header, ...lines] = (await blobs.at(-1)!.text()).trim().split('\r\n');
    expect(header).toMatch(/,eu_member$/);
    const ends = (geo: string) => new Set(lines.filter((l) => l.startsWith(`${geo},`)).map((l) => l.split(',').at(-1)));
    expect([ends('EU27_2020'), ends('NL'), ends('NO')]).toEqual([new Set(['']), new Set(['true']), new Set(['false'])]);
  }
});

it('works without breakdown data', () => {
  render(<DataExplorer data={makeDataset({ breakdowns: null })} />);
  expect(screen.queryByRole('option', { name: /^Road fatalities by/ })).not.toBeInTheDocument();
});
