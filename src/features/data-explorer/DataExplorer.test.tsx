import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { makeBreakdowns, makeDataset } from '../../test/fixtures';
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

  // Leaving the breakdown shows the totals again and drops the category filter.
  await user.selectOptions(screen.getByLabelText('Indicator'), 'road_fatalities');
  expect(screen.queryByLabelText('Road user')).not.toBeInTheDocument();
});

it('works without breakdown data', () => {
  render(<DataExplorer data={makeDataset({ breakdowns: null })} />);
  expect(screen.queryByRole('option', { name: /^Road fatalities by/ })).not.toBeInTheDocument();
});
