import { render } from '@testing-library/react';
import { makeDatasetWithNonEu } from '../../test/fixtures';
import { NoBreakdown } from './NoBreakdown';

describe('NoBreakdown', () => {
  const data = makeDatasetWithNonEu();
  const FIRST = 'No breakdown is available for Liechtenstein.';

  it('explains the years with road deaths only when there are such years', () => {
    expect(render(<NoBreakdown data={data} geo="LI" />).container).toHaveTextContent(
      `${FIRST} In the years with road deaths, Eurostat does not give the road user, mode of transport, age, sex or type of road.`);
    const noDeaths = { ...data, observations: data.observations.filter((o) => o.geo !== 'LI' || o.value === 0) };
    expect(render(<NoBreakdown data={noDeaths} geo="LI" />).container.textContent).toBe(FIRST);
    const noFigures = { ...data, observations: data.observations.filter((o) => o.geo !== 'LI') };
    expect(render(<NoBreakdown data={noFigures} geo="LI" />).container.textContent).toBe(FIRST);
  });

  it('names the one breakdown that is missing when there are others', () => {
    expect(render(<NoBreakdown data={data} geo="NL" by="Type of road" />).container.textContent)
      .toBe('No breakdown by type of road is available for the Netherlands.');
  });
});
