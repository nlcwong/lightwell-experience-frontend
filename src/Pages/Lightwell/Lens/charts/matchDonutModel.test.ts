import {
  getInnerDonutColorScale,
  getInnerDonutData,
  getInnerDonutLabel,
  getOuterDonutColorScale,
  getOuterDonutData,
  getOuterDonutLabel,
  getPartialBreakdownCounts,
  largestRemainder,
} from './matchDonutModel';
import { CVE_SEVERITIES } from '../utils/cveSeverity';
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

describe('getInnerDonutData', () => {
  it('returns null when percentages are absent', () => {
    expect(getInnerDonutData(makeReport())).toBeNull();
  });

  it('bookends the colored partial levels with transparent padding and matches the outer total', () => {
    const data = getInnerDonutData(makeReport({ percentages: [javaPct] }))!;

    // [exact-pad, Same patch, Same minor, Same major, None (different major), unmatched-pad].
    expect(data).toHaveLength(6);
    expect(data[0]).toEqual({ x: 'exact-pad', y: 1 });
    expect(data[5]).toEqual({ x: 'unmatched-pad', y: 1 });
    expect(data.map((d) => d.x)).toEqual([
      'exact-pad',
      'Same patch',
      'Same minor',
      'Same major',
      'None (different major)',
      'unmatched-pad',
    ]);

    // Colored span equals partial_matches; total equals the report total (alignment).
    const colored = data.slice(1, 5).reduce((sum, d) => sum + d.y, 0);
    expect(colored).toBe(3);
    expect(data.reduce((sum, d) => sum + d.y, 0)).toBe(5);
  });
});

describe('getInnerDonutColorScale', () => {
  it('maps colors to data by index with transparent padding at both ends', () => {
    const scale = getInnerDonutColorScale();
    expect(scale).toHaveLength(6);
    expect(scale[0]).toBe('transparent');
    expect(scale[5]).toBe('transparent');
  });
});

describe('getInnerDonutLabel', () => {
  it('labels colored wedges and suppresses the padding tooltip', () => {
    expect(getInnerDonutLabel({ datum: { x: 'Same minor', y: 2 } })).toBe('Same minor: 2 packages');
    expect(getInnerDonutLabel({ datum: { x: 'exact-pad', y: 1 } })).toBeNull();
    expect(getInnerDonutLabel({ datum: { x: 'unmatched-pad', y: 1 } })).toBeNull();
  });
});

describe('largestRemainder', () => {
  it('distributes the target so the integers sum exactly to it', () => {
    const result = largestRemainder([23, 76, 27, 15], 10);
    expect(result).toHaveLength(4);
    expect(result.reduce((sum, n) => sum + n, 0)).toBe(10);
  });

  it('returns all zeros when weights sum to zero or target is non-positive', () => {
    expect(largestRemainder([0, 0, 0], 5)).toEqual([0, 0, 0]);
    expect(largestRemainder([1, 2, 3], 0)).toEqual([0, 0, 0]);
  });

  it('assigns leftover units to the largest remainders first', () => {
    // Equal weights, target 2 over 3 buckets: each ideal 0.667, two leftovers → first two.
    expect(largestRemainder([1, 1, 1], 2)).toEqual([1, 1, 0]);
  });
});

describe('getOuterDonutData', () => {
  const cveReport = () =>
    makeReport({
      total: 150,
      exact_matches: 100,
      partial_matches: 30,
      unmatched: 20,
      cve_summary: { critical: 23, important: 76, moderate: 27, low: 15 },
    });

  it('returns null when there are no CVEs', () => {
    expect(getOuterDonutData(makeReport({ exact_matches: 10 }))).toBeNull();
  });

  it('returns null when there are no exact matches', () => {
    expect(
      getOuterDonutData(
        makeReport({
          exact_matches: 0,
          cve_summary: { critical: 1, important: 0, moderate: 0, low: 0 },
        }),
      ),
    ).toBeNull();
  });

  it('scales severities to sum exactly to exact_matches, pads with partial+unmatched', () => {
    const data = getOuterDonutData(cveReport())!;
    // 4 severity slices (Critical→Low) + 1 trailing pad.
    expect(data).toHaveLength(5);
    expect(data.slice(0, 4).map((d) => d.x)).toEqual(['Critical', 'Important', 'Moderate', 'Low']);

    const coloredSum = data.slice(0, 4).reduce((sum, d) => sum + d.y, 0);
    expect(coloredSum).toBe(100); // === exact_matches

    const pad = data[4];
    expect(pad.x).toBe('exact-outer-pad');
    expect(pad.y).toBe(50); // partial_matches + unmatched

    // Ring total equals the report total so it shares the match ring's angular scale.
    expect(data.reduce((sum, d) => sum + d.y, 0)).toBe(150);
  });
});

describe('getOuterDonutColorScale', () => {
  it('uses the CVE severity colors with a trailing transparent pad', () => {
    const scale = getOuterDonutColorScale();
    expect(scale).toHaveLength(CVE_SEVERITIES.length + 1);
    expect(scale.slice(0, CVE_SEVERITIES.length)).toEqual(CVE_SEVERITIES.map((s) => s.color));
    expect(scale[scale.length - 1]).toBe('transparent');
  });
});

describe('getOuterDonutLabel', () => {
  it('reports the real cve_summary count (not the scaled y) and skips the padding', () => {
    const report = makeReport({
      exact_matches: 100,
      cve_summary: { critical: 23, important: 76, moderate: 27, low: 15 },
    });
    const label = getOuterDonutLabel(report);
    // y is the scaled slice value; the label shows the actual CVE count.
    expect(label({ datum: { x: 'Critical', y: 16 } })).toBe('Critical: 23 CVEs');
    expect(label({ datum: { x: 'exact-outer-pad', y: 50 } })).toBeNull();
  });
});
