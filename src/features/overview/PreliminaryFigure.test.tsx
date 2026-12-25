import { render, screen } from '@testing-library/react';
import type { Preliminary } from '../../types/data';
import { makeDataset, makeDatasetWithNonEu } from '../../test/fixtures';
import { Sources } from '../about/Sources';
import { PreliminaryFigure } from './PreliminaryFigure';

/** SYNTHETIC: a preliminary file for the year after the fixture's latest Eurostat year. */
function makePreliminary(overrides: Partial<Preliminary> = {}): Preliminary {
  return {
    schema_version: '1.0.0', generated_at: '2026-12-09T06:00:00Z', reviewed_at: '2026-12-09',
    indicator: 'preliminary_fatalities', period: '2024', status: 'provisional', superseded: false,
    eurostat_latest_period: '2023',
    source: { title: 'Synthetic preliminary figures', publisher: 'Test publisher', date: '2026-10-27',
      url: 'https://example.org/prelim', table: 'Table', basis: 'Synthetic basis for tests', eu_total_note: '',
      source_id: 'ec:dgmove_preliminary_2024' },
    values: [
      { geo: 'EU27_2020', value: 950, validated_in_care: null, note: null, previous_period: '2023', previous_value: 1000, change_pct: -5 },
      { geo: 'NL', value: 40, validated_in_care: true, note: 'Police-registered deaths only.', previous_period: '2023', previous_value: 50, change_pct: -20 },
      { geo: 'DE', value: 300, validated_in_care: false, note: null, previous_period: null, previous_value: null, change_pct: null },
    ],
    ...overrides,
  };
}

describe('Preliminary figure', () => {
  it('shows the EU figure as provisional, with its change on the official figure and its source', () => {
    render(<PreliminaryFigure data={makeDataset({ preliminary: makePreliminary() })} geo="EU27_2020" name="the EU" />);
    expect(screen.getByRole('heading', { name: 'Preliminary 2024 figure' })).toBeInTheDocument();
    expect(screen.getByText(/road deaths in the EU in 2024/)).toHaveTextContent(
      "950 road deaths in the EU in 2024, according to figures the European Commission published on 27 Oct 2026.");
    expect(screen.getByText(/road deaths in the EU in 2024/)).toHaveTextContent("−5.0% compared with Eurostat's 2023 figure (1,000)");
    expect(screen.getByText(/Combines figures validated in the EU CARE database for 1 Member State with/)).toBeInTheDocument();
    expect(screen.getByText(/not used in the charts, rankings or target calculations/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Synthetic preliminary figures' })).toHaveAttribute('href', 'https://example.org/prelim');
  });

  it('says whether a country figure is validated, with its note', () => {
    const data = makeDataset({ preliminary: makePreliminary() });
    const { unmount } = render(<PreliminaryFigure data={data} geo="NL" name="the Netherlands" />);
    expect(screen.getByText(/Validated in the EU CARE database/)).toHaveTextContent('Police-registered deaths only.');
    unmount();
    render(<PreliminaryFigure data={data} geo="DE" name="Germany" />);
    expect(screen.getByText(/From national sources; it can still change/)).toBeInTheDocument();
    expect(screen.queryByText(/compared with Eurostat/)).not.toBeInTheDocument();
  });

  it('shows a country outside the EU, without counting it as a Member State', () => {
    const preliminary = makePreliminary();
    preliminary.values.push({ geo: 'NO', value: 106, validated_in_care: true, note: null, previous_period: '2023', previous_value: 88, change_pct: 20.5 });
    const data = { ...makeDatasetWithNonEu(), preliminary };
    const { unmount } = render(<PreliminaryFigure data={data} geo="NO" name="Norway" />);
    expect(screen.getByText(/road deaths in Norway in 2024/)).toHaveTextContent("+20.5% compared with Eurostat's 2023 figure (88)");
    unmount();
    render(<PreliminaryFigure data={data} geo="EU27_2020" name="the EU" />);
    expect(screen.getByText(/validated in the EU CARE database for 1 Member State with/)).toBeInTheDocument();
  });

  it('is hidden for a country whose official figure for the year is already there', () => {
    const data = makeDataset({ preliminary: makePreliminary() });
    data.observations.push({ ...data.observations.find((o) => o.geo === 'NL' && o.indicator === 'road_fatalities')!, period: '2024', value: 41 });
    const { container } = render(<PreliminaryFigure data={data} geo="NL" name="the Netherlands" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is listed on the sources page as a separate, provisional source', () => {
    const { rerender } = render(<Sources data={makeDataset({ preliminary: makePreliminary() })} />);
    expect(screen.getByRole('heading', { name: 'Synthetic preliminary figures (preliminary 2024 figures)' })).toBeInTheDocument();
    expect(screen.getByText(/Shown on the overview and country pages until Eurostat publishes 2024/)).toBeInTheDocument();
    rerender(<Sources data={makeDataset({ preliminary: makePreliminary({ superseded: true }) })} />);
    expect(screen.getByText(/No longer shown on the site: Eurostat has published 2024/)).toBeInTheDocument();
  });

  it('shows nothing once Eurostat has published the year, or without the file', () => {
    const { container, rerender } = render(
      <PreliminaryFigure data={makeDataset({ preliminary: makePreliminary({ superseded: true }) })} geo="EU27_2020" name="the EU" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<PreliminaryFigure data={makeDataset({ preliminary: null })} geo="EU27_2020" name="the EU" />);
    expect(container).toBeEmptyDOMElement();
  });
});
