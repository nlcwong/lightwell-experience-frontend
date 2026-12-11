import type { LwLabelMatchStatus } from 'kit/components/primitives';
import type { CoverageReportPackage } from 'services/Lightwell/CoverageReportsApi';
import { PARTIAL_LEVEL_LABELS } from '../charts/chartTheme';

/**
 * How a package reads in the Match column and the details drawer. Mirrors the report summary:
 * only exact, Patch version match and Minor version match count as matches; every other package (not in the
 * catalog, or only the major / nothing agrees) reads as No match.
 */
export const getMatchLabel = (
  pkg: CoverageReportPackage,
): { text: string; matchStatus: LwLabelMatchStatus } => {
  if (pkg.match_status === 'exact') return { text: 'Exact', matchStatus: 'exact' };
  if (pkg.match_status === 'partial') {
    if (pkg.match_segment === 'patch') {
      return { text: PARTIAL_LEVEL_LABELS.patch, matchStatus: 'patch' };
    }
    if (pkg.match_segment === 'minor') {
      return { text: PARTIAL_LEVEL_LABELS.minor, matchStatus: 'minor' };
    }
  }
  return { text: 'No match', matchStatus: 'none' };
};
