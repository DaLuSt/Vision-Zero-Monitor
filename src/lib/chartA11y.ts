/**
 * Charts are tab stops. These texts are their description for screen readers (the chart library leaves it
 * empty otherwise) and say what the arrow keys do. In horizontal bar charts the library moves to the next
 * bar with the left arrow key.
 */
export const LINE_CHART_HELP = 'Press the left and right arrow keys to move from year to year.';
export const BAR_CHART_HELP = 'Press the left arrow key for the next bar and the right arrow key for the previous one.';

/** For a chart's own tooltip: has the value read aloud when the arrow keys move to it, as the library's default tooltip does. */
export const ANNOUNCED = { role: 'status', 'aria-live': 'assertive' } as const;
