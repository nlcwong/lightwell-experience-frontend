import type { CoverageReportPackage } from 'services/Lightwell/CoverageReportsApi';
import { getMatchLabel } from './matchLabel';

const pkg = (overrides: Partial<CoverageReportPackage>): CoverageReportPackage => ({
  name: 'pkg',
  version: '1.0.0',
  ecosystem: 'Java',
  covered: true,
  match_status: 'exact',
  cve_count: { critical: 0, important: 0, moderate: 0, low: 0 },
  ...overrides,
});

describe('getMatchLabel', () => {
  it.each([
    [{ match_status: 'exact' }, 'Exact', 'exact'],
    [{ match_status: 'partial', match_segment: 'patch' }, 'Patch version match', 'patch'],
    [{ match_status: 'partial', match_segment: 'minor' }, 'Minor version match', 'minor'],
    [{ match_status: 'partial', match_segment: 'major' }, 'No match', 'none'],
    [{ match_status: 'partial', match_segment: 'none' }, 'No match', 'none'],
    [{ match_status: 'partial' }, 'No match', 'none'],
    [{ match_status: 'none' }, 'No match', 'none'],
  ] as const)('%j → %s', (overrides, text, matchStatus) => {
    expect(getMatchLabel(pkg(overrides))).toEqual({ text, matchStatus });
  });
});
