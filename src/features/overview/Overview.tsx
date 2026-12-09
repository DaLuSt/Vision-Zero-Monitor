import type { Dataset } from '../../types/data';
import { Notice } from '../../components/States';
import { KpiCards } from './KpiCards';
import { FreshnessPanel } from './FreshnessPanel';
import { PreliminaryFigure } from './PreliminaryFigure';
import { EuTrend } from '../trends/EuTrend';

export function Overview({ data }: { data: Dataset }) {
  return (
    <>
      <Notice>{data.metadata.frequency_notice}</Notice>
      <KpiCards data={data} />
      <PreliminaryFigure data={data} geo="EU27_2020" name="the EU" />
      <EuTrend data={data} />
      <FreshnessPanel data={data} />
    </>
  );
}
