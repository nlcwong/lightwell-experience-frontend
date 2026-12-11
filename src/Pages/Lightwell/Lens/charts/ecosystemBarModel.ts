import {
  getEcosystemMatchColor,
  PARTIAL_LEVEL_LABELS,
  UNMATCHED_FILL,
  type EcosystemMatchLevel,
} from './chartTheme';
import type {
  CompletedCoverageReport,
  EcosystemCoveragePercentages,
  EcosystemCoverageSummary,
} from 'services/Lightwell/CoverageReportsApi';
import { formatEcosystemName } from '../utils/ecosystem';

export const getEcosystemBarChartHeight = (ecosystemCount: number): number =>
  75 + ecosystemCount * 55;

export type EcosystemBarDatum = {
  x: string;
  y: number;
  fill: string;
  supported: boolean;
  // Optional extra tooltip line (rendered by the kit stack chart).
  tooltipDetail?: string;
};

export type EcosystemChartLegendId = 'exact' | 'patch' | 'minor' | 'none';

export type EcosystemChartLegendItem = {
  id: EcosystemChartLegendId;
  label: string;
  fills: string[];
};

type EcosystemChartModel = {
  exactPackages: EcosystemBarDatum[];
  samePatchPackages: EcosystemBarDatum[];
  sameMinorPackages: EcosystemBarDatum[];
  unmatchedPackages: EcosystemBarDatum[];
};

export const hasBarData = (bars: EcosystemBarDatum[]): boolean => bars.some(({ y }) => y > 0);

export const orderSummaries = (summaries: EcosystemCoverageSummary[]): EcosystemCoverageSummary[] =>
  [...summaries].sort((a, b) => {
    if (a.supported !== b.supported) return a.supported ? 1 : -1; // Unsupported first
    if (!a.supported) return a.unmatched - b.unmatched; // Compare on the unmatched field for unsupported ecosystems
    if (a.exact_matches === 0 && b.exact_matches === 0) {
      return a.partial_matches - b.partial_matches;
    }
    return a.exact_matches - b.exact_matches;
  });

const getSeriesFill =
  (level: EcosystemMatchLevel) =>
  (eco: EcosystemCoverageSummary): string =>
    eco.supported ? getEcosystemMatchColor(eco.ecosystem, level) : UNMATCHED_FILL;

const toBarSeries = (
  summaries: EcosystemCoverageSummary[],
  getCount: (eco: EcosystemCoverageSummary) => number,
  getFill: (eco: EcosystemCoverageSummary) => string,
): EcosystemBarDatum[] =>
  summaries.map((eco) => ({
    x: eco.ecosystem,
    y: getCount(eco),
    fill: getFill(eco),
    supported: eco.supported,
  }));

// Per-ecosystem counts for the four categories. Patch version match / Minor version match come from the ecosystem's
// percentages (pct × total); everything else that is not exact lands in No match, so the four
// counts always sum to the ecosystem total. Without percentages (older backends) no package
// can be placed in Patch version match / Minor version match.
const getEcosystemBreakdown = (
  eco: EcosystemCoverageSummary,
  pct: EcosystemCoveragePercentages | undefined,
) => {
  const nonExact = eco.partial_matches + eco.unmatched;
  const samePatch = pct ? Math.min(Math.round((pct.patch / 100) * eco.total), nonExact) : 0;
  const sameMinor = pct
    ? Math.min(Math.round((pct.minor / 100) * eco.total), nonExact - samePatch)
    : 0;
  return { samePatch, sameMinor, noMatch: nonExact - samePatch - sameMinor };
};

export const getEcosystemChartModel = (report: CompletedCoverageReport): EcosystemChartModel => {
  const summaries = orderSummaries(report.ecosystem_coverage_summary);
  const percentagesByEcosystem = new Map(
    (report.ecosystem_coverage_percentages ?? []).map((pct) => [pct.ecosystem, pct]),
  );
  const breakdownByEcosystem = new Map(
    summaries.map((eco) => [
      eco.ecosystem,
      getEcosystemBreakdown(eco, percentagesByEcosystem.get(eco.ecosystem)),
    ]),
  );
  return {
    exactPackages: toBarSeries(summaries, (eco) => eco.exact_matches, getSeriesFill('exact')),
    samePatchPackages: toBarSeries(
      summaries,
      (eco) => breakdownByEcosystem.get(eco.ecosystem)?.samePatch ?? 0,
      getSeriesFill('patch'),
    ),
    sameMinorPackages: toBarSeries(
      summaries,
      (eco) => breakdownByEcosystem.get(eco.ecosystem)?.sameMinor ?? 0,
      getSeriesFill('minor'),
    ),
    unmatchedPackages: toBarSeries(
      summaries,
      (eco) => breakdownByEcosystem.get(eco.ecosystem)?.noMatch ?? 0,
      () => UNMATCHED_FILL,
    ),
  };
};

export const formatIntegerTicks = (tick: number): string =>
  Number.isInteger(tick) ? tick.toString() : '';

export const getLegendItems = (model: EcosystemChartModel): EcosystemChartLegendItem[] => [
  {
    id: 'exact',
    label: 'Exact match',
    fills: model.exactPackages.map((bar) => bar.fill),
  },
  {
    id: 'patch',
    label: PARTIAL_LEVEL_LABELS.patch,
    fills: model.samePatchPackages.map((bar) => bar.fill),
  },
  {
    id: 'minor',
    label: PARTIAL_LEVEL_LABELS.minor,
    fills: model.sameMinorPackages.map((bar) => bar.fill),
  },
  {
    id: 'none',
    label: 'No match',
    fills: [UNMATCHED_FILL],
  },
];

export type EcosystemChartA11yTable = {
  columns: string[];
  rows: { ecosystem: string; values: number[] }[];
};

export const getEcosystemChartA11yTable = (model: EcosystemChartModel): EcosystemChartA11yTable => {
  const legendItems = getLegendItems(model);

  const seriesByLegendId = {
    exact: model.exactPackages,
    patch: model.samePatchPackages,
    minor: model.sameMinorPackages,
    none: model.unmatchedPackages,
  };

  return {
    columns: legendItems.map((item) => item.label),
    rows: model.exactPackages.map((bar, index) => ({
      ecosystem: formatEcosystemName(bar.x, bar.supported),
      values: legendItems.map((item) => seriesByLegendId[item.id][index].y),
    })),
  };
};
