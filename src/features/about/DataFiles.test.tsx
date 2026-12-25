import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import App from '../../App';
import type { Country } from '../../types/data';
import { datasetDescription } from '../../../build/openData';
import { CSV_FILES, DATA_FILES, DataFiles } from './DataFiles';

const DATA_DIR = resolve(__dirname, '../../../public/data');
const guide = readFileSync(resolve(DATA_DIR, 'csv/datapackage.json'), 'utf-8');

afterEach(() => { window.location.hash = ''; vi.unstubAllGlobals(); });

describe('Open data page', () => {
  it('describes every published data file and its schema', () => {
    const published = readdirSync(resolve(__dirname, '../../../public/data')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
    expect(DATA_FILES.map((f) => f.name).sort()).toEqual(published);
    const schemas = readdirSync(resolve(__dirname, '../../../schemas'));
    for (const f of DATA_FILES) expect(schemas).toContain(`${f.name}.schema.json`);
  });

  it('lists downloads and works without the statistics', async () => {
    window.location.hash = '#/data';
    await new Promise((r) => setTimeout(r, 0));
    render(<App load={() => Promise.reject(new Error('down'))} />);
    expect(await screen.findByRole('heading', { name: 'Open data files' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Published data files' });
    const link = within(table).getByRole('link', { name: 'observations.json' });
    expect(link).toHaveAttribute('href', expect.stringMatching(/data\/observations\.json$/));
    expect(link).toHaveAttribute('download');
    expect(screen.getByText(/never zero/)).toBeInTheDocument();
    // The CSV downloads do not depend on the column guide being available.
    expect(screen.getByRole('link', { name: 'observations.csv' })).toHaveAttribute('download');
  });

  it('explains the columns of every published CSV file', async () => {
    const csv = readdirSync(resolve(DATA_DIR, 'csv')).filter((f) => f.endsWith('.csv')).map((f) => f.replace('.csv', ''));
    expect([...CSV_FILES].sort()).toEqual(csv.sort());
    vi.stubGlobal('fetch', vi.fn(async () => new Response(guide)));
    render(<DataFiles />);
    expect(await screen.findAllByText('Columns', { selector: 'summary' })).toHaveLength(CSV_FILES.length);
    expect(screen.getByText('eu_members_reporting')).toBeInTheDocument();
  });

  it('describes the dataset for search engines with existing downloads', () => {
    const d = datasetDescription();
    expect(d.description.length).toBeGreaterThan(50);
    expect(d.description.length).toBeLessThan(5000);
    expect(d.temporalCoverage).toMatch(/^1999\/\d{4}$/);
    expect(d.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(d.isBasedOn.every((u) => u.startsWith('https://'))).toBe(true);
    for (const file of d.distribution) expect(existsSync(resolve(DATA_DIR, file.contentUrl.split('/data/')[1]))).toBe(true);
    expect(d.distribution.every((f) => /^[1-9]\d* B$/.test(f.contentSize))).toBe(true);
    // Every country in the data that is not covered by "European Union" is named.
    const { countries } = JSON.parse(readFileSync(resolve(DATA_DIR, 'countries.json'), 'utf-8')) as { countries: Country[] };
    expect(d.spatialCoverage.map((p) => p.name)).toEqual(['European Union', ...countries.filter((c) => !c.eu_member).map((c) => c.name)]);
    expect(d.datePublished).toBe('2026-10-17');
  });
});
