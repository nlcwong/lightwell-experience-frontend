import {
  getDonutData,
  getMatchBreakdown,
  getMatchedPackagePercentage,
  getPartialBreakdownCounts,
} from './matchDonutModel';
import type {
  CompletedCoverageReport,
  EcosystemCoveragePercentages,
} from 'services/Lightwell/CoverageReportsApi';

const makeReport = (
  overrides: Partial<CompletedCoverageReport> & {
    percentages?: EcosystemCoveragePercentages[];
  } = {},
): CompletedCoverageReport => {
  const { percentages, ...rest } = overrides;
  return {
    uuid: 'report',
    status: 'completed',
    created_at: '2026-11-20T00:00:00Z',
    completed_at: '2026-11-20T00:00:01Z',
    total: 5,
    exact_matches: 1,
    partial_matches: 3,
    unmatched: 1,
    cve_summary: { critical: 0, important: 0, moderate: 0, low: 0 },
    ecosystem_coverage_summary: [
      {
        ecosystem: 'Java',
        supported: true,
        total: 5,
        exact_matches: 1,
        partial_matches: 3,
        unmatched: 1,
      },
    ],
    ...(percentages ? { ecosystem_coverage_percentages: percentages } : {}),
    ...rest,
  };
};

const javaPct: EcosystemCoveragePercentages = {
  ecosystem: 'Java',
  exact: 20,
  major: 0,
  minor: 20,
  patch: 20,
  none: 20,
  no_coverage: 20,
};

describe('getPartialBreakdownCounts', () => {
  it('returns null when percentages are absent', () => {
    expect(getPartialBreakdownCounts(makeReport())).toBeNull();
  });

  it('derives the per-level counts from percentages × ecosystem total', () => {
    // Java total 5: minor/patch/none = 20% = 1 pkg each, major 0 → {0,1,1,1}.
    expect(getPartialBreakdownCounts(makeReport({ percentages: [javaPct] }))).toEqual({
      major: 0,
      minor: 1,
      patch: 1,
      none: 1,
    });
  });

  it('scales the four levels to sum exactly to partial_matches (no rounding drift)', () => {
    // Fractional weights (total 7, uneven %s) must still sum to partial_matches.
    const report = makeReport({
      total: 7,
      exact_matches: 2,
      partial_matches: 3,
      unmatched: 2,
      ecosystem_coverage_summary: [
        {
          ecosystem: 'Java',
          supported: true,
          total: 7,
          exact_matches: 2,
          partial_matches: 3,
          unmatched: 2,
        },
      ],
      percentages: [
        {
          ecosystem: 'Java',
          exact: 28.6,
          major: 10,
          minor: 20,
          patch: 20,
          none: 0,
          no_coverage: 0,
        },
      ],
    });
    const counts = getPartialBreakdownCounts(report)!;
    expect(counts.major + counts.minor + counts.patch + counts.none).toBe(3);
  });
});

describe('getMatchBreakdown', () => {
  it('keeps Patch version match / Minor version match as matches and folds the other partial levels into No match', () => {
    // Java total 5: exact 1, partial 3 (patch 1, minor 1, none 1), unmatched 1.
    expect(getMatchBreakdown(makeReport({ percentages: [javaPct] }))).toEqual({
      exact: 1,
      samePatch: 1,
      sameMinor: 1,
      noMatch: 2, // 1 unmatched + the partial "none" package
    });
  });

  it('always sums to the report total', () => {
    const { exact, samePatch, sameMinor, noMatch } = getMatchBreakdown(
      makeReport({ percentages: [javaPct] }),
    );
    expect(exact + samePatch + sameMinor + noMatch).toBe(5);
  });

  it('puts every partial in No match when the backend sends no percentages', () => {
    expect(getMatchBreakdown(makeReport())).toEqual({
      exact: 1,
      samePatch: 0,
      sameMinor: 0,
      noMatch: 4,
    });
  });
});

describe('getMatchedPackagePercentage', () => {
  it('counts exact + Patch version match + Minor version match as matched', () => {
    // (1 + 1 + 1) / 5 = 60%
    expect(getMatchedPackagePercentage(makeReport({ percentages: [javaPct] }))).toBe(60);
  });

  it('is 0 for an empty report', () => {
    expect(
      getMatchedPackagePercentage(
        makeReport({ total: 0, exact_matches: 0, partial_matches: 0, unmatched: 0 }),
      ),
    ).toBe(0);
  });
});

describe('getDonutData', () => {
  it('returns Exact / Patch version match / Minor version match / No match in order', () => {
    expect(getDonutData(makeReport({ percentages: [javaPct] }))).toEqual([
      { x: 'Exact match', y: 1 },
      { x: 'Patch version match', y: 1 },
      { x: 'Minor version match', y: 1 },
      { x: 'No match', y: 2 },
    ]);
  });
});
