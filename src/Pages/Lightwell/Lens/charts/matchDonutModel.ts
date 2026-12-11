import type { CompletedCoverageReport } from 'services/Lightwell/CoverageReportsApi';
import { PARTIAL_LEVEL_LABELS } from './chartTheme';

export const COVERAGE_DONUT_WIDTH = 320;
export const COVERAGE_DONUT_HEIGHT = 280;
export const COVERAGE_DONUT_PADDING = { bottom: 10, left: 10, right: 10, top: 10 };
export const COVERAGE_DONUT_TITLE_LINE_HEIGHT = 1.6;

export const getMatchDonutChartHeight = (width: number): number =>
  Math.round((width * COVERAGE_DONUT_HEIGHT) / COVERAGE_DONUT_WIDTH);

export type DonutDatum = {
  x: string;
  y: number;
};

// --- Match breakdown --------------------------------------------------------------------------
// Partial matches are no longer a category of their own. A package counts as a match when it is
// exact, or when the nearest catalog version agrees on major.minor.patch ("Patch version match") or on
// major.minor ("Minor version match"). "Same major" and "None (different major)" fall into No match.

export type MatchBreakdown = {
  exact: number;
  samePatch: number;
  sameMinor: number;
  noMatch: number;
};

// --- Partial-match levels (major/minor/patch/none), used to split the report ---

export type PartialBreakdownCounts = {
  major: number;
  minor: number;
  patch: number;
  none: number;
};

const PARTIAL_LEVELS = ['major', 'minor', 'patch', 'none'] as const;

/**
 * Distributes `target` across the four levels proportional to `weights`, rounding
 * so the four integers sum *exactly* to `target` (largest-remainder / Hamilton).
 */
const distributeExact = (
  weights: PartialBreakdownCounts,
  target: number,
): PartialBreakdownCounts => {
  const zero: PartialBreakdownCounts = { major: 0, minor: 0, patch: 0, none: 0 };
  const weightSum = PARTIAL_LEVELS.reduce((sum, level) => sum + weights[level], 0);
  if (weightSum <= 0 || target <= 0) {
    return zero;
  }

  const ideal = PARTIAL_LEVELS.map((level) => {
    const value = (weights[level] / weightSum) * target;
    return { level, floor: Math.floor(value), remainder: value - Math.floor(value) };
  });

  const result = { ...zero };
  ideal.forEach(({ level, floor }) => {
    result[level] = floor;
  });

  let leftover = target - ideal.reduce((sum, { floor }) => sum + floor, 0);
  const byRemainderDesc = [...ideal].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; leftover > 0; i += 1, leftover -= 1) {
    result[byRemainderDesc[i % byRemainderDesc.length].level] += 1;
  }
  return result;
};

/**
 * Report-wide partial-match breakdown, derived from per-ecosystem
 * `ecosystem_coverage_percentages` (× each ecosystem's total) and scaled to sum
 * exactly to `partial_matches`. Returns null when the percentages are absent.
 */
export const getPartialBreakdownCounts = (
  report: CompletedCoverageReport,
): PartialBreakdownCounts | null => {
  const percentages = report.ecosystem_coverage_percentages;
  if (!percentages || percentages.length === 0) {
    return null;
  }

  const totalByEcosystem = new Map(
    report.ecosystem_coverage_summary.map((eco) => [eco.ecosystem, eco.total]),
  );

  const weights: PartialBreakdownCounts = { major: 0, minor: 0, patch: 0, none: 0 };
  for (const pct of percentages) {
    const total = totalByEcosystem.get(pct.ecosystem) ?? 0;
    weights.major += (pct.major / 100) * total;
    weights.minor += (pct.minor / 100) * total;
    weights.patch += (pct.patch / 100) * total;
    weights.none += (pct.none / 100) * total;
  }

  return distributeExact(weights, report.partial_matches);
};

/**
 * Splits the report into Exact / Patch version match / Minor version match / No match. The counts always sum to
 * the report total: the partial levels that no longer count as a match (same major, different
 * major) are added to the unmatched count. Older backends that omit
 * `ecosystem_coverage_percentages` can't split the partials, so they all land in No match.
 */
export const getMatchBreakdown = (report: CompletedCoverageReport): MatchBreakdown => {
  const partial = getPartialBreakdownCounts(report);
  const samePatch = partial?.patch ?? 0;
  const sameMinor = partial?.minor ?? 0;
  return {
    exact: report.exact_matches,
    samePatch,
    sameMinor,
    noMatch: report.unmatched + report.partial_matches - samePatch - sameMinor,
  };
};

export const getMatchedPackagePercentage = (report: CompletedCoverageReport): number => {
  const { exact, samePatch, sameMinor } = getMatchBreakdown(report);
  return report.total > 0 ? Math.round(((exact + samePatch + sameMinor) / report.total) * 100) : 0;
};

export const getDonutData = (report: CompletedCoverageReport): DonutDatum[] => {
  const { exact, samePatch, sameMinor, noMatch } = getMatchBreakdown(report);
  return [
    { x: 'Exact match', y: exact },
    { x: PARTIAL_LEVEL_LABELS.patch, y: samePatch },
    { x: PARTIAL_LEVEL_LABELS.minor, y: sameMinor },
    { x: 'No match', y: noMatch },
  ];
};

export const getDonutLabel = ({ datum }: { datum: DonutDatum }): string =>
  `${datum.x}: ${datum.y} packages`;
