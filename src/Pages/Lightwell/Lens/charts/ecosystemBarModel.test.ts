import { getEcosystemChartModel } from './ecosystemBarModel';
import type {
  CompletedCoverageReport,
  EcosystemCoveragePercentages,
} from 'services/Lightwell/CoverageReportsApi';

const javaPct: EcosystemCoveragePercentages = {
  ecosystem: 'Java',
  exact: 20,
  major: 0,
  minor: 20,
  patch: 20,
  none: 20,
  no_coverage: 20,
};

const makeReport = (percentages?: EcosystemCoveragePercentages[]): CompletedCoverageReport => ({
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
});

describe('getEcosystemChartModel', () => {
  it('splits the ecosystem into exact / Patch version match / Minor version match / No match', () => {
    // Java total 5: exact 1, patch 20% = 1, minor 20% = 1, the rest (partial none + unmatched) = 2.
    const model = getEcosystemChartModel(makeReport([javaPct]));

    expect(model.exactPackages[0].y).toBe(1);
    expect(model.samePatchPackages[0].y).toBe(1);
    expect(model.sameMinorPackages[0].y).toBe(1);
    expect(model.unmatchedPackages[0].y).toBe(2);
  });

  it('keeps the four series summing to the ecosystem total', () => {
    const model = getEcosystemChartModel(makeReport([javaPct]));
    const total =
      model.exactPackages[0].y +
      model.samePatchPackages[0].y +
      model.sameMinorPackages[0].y +
      model.unmatchedPackages[0].y;

    expect(total).toBe(5);
  });

  it('puts every non-exact package in No match when percentages are absent', () => {
    const model = getEcosystemChartModel(makeReport());

    expect(model.samePatchPackages[0].y).toBe(0);
    expect(model.sameMinorPackages[0].y).toBe(0);
    expect(model.unmatchedPackages[0].y).toBe(4);
  });
});

describe('getEcosystemChartModel fills', () => {
  it('colors each level as a shade of the ecosystem brand, not the donut colors', () => {
    const model = getEcosystemChartModel(makeReport([javaPct]));

    expect(model.exactPackages[0].fill).toBe('var(--lw-color-java-exact)');
    expect(model.samePatchPackages[0].fill).toBe('var(--lw-color-java-patch)');
    expect(model.sameMinorPackages[0].fill).toBe('var(--lw-color-java-minor)');
  });

  it('uses the purple fallbacks for ecosystems with no brand color and gray when unsupported', () => {
    const report = makeReport();
    report.ecosystem_coverage_summary = [
      {
        ecosystem: 'Ruby',
        supported: true,
        total: 2,
        exact_matches: 1,
        partial_matches: 1,
        unmatched: 0,
      },
      {
        ecosystem: 'Go',
        supported: false,
        total: 1,
        exact_matches: 0,
        partial_matches: 0,
        unmatched: 1,
      },
    ];
    const model = getEcosystemChartModel(report);
    const byName = (series: { x: string; fill: string }[], x: string) =>
      series.find((bar) => bar.x === x)!.fill;

    expect(byName(model.samePatchPackages, 'Ruby')).toMatch(/purple/);
    expect(byName(model.sameMinorPackages, 'Ruby')).toMatch(/purple/);
    expect(byName(model.samePatchPackages, 'Ruby')).not.toBe(
      byName(model.sameMinorPackages, 'Ruby'),
    );
    expect(byName(model.samePatchPackages, 'Go')).toBe(byName(model.unmatchedPackages, 'Go'));
  });
});
