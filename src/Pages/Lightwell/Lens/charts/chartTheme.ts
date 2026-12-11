import { chart_color_purple_100 } from '@patternfly/react-tokens/dist/esm/chart_color_purple_100';
import { chart_color_purple_200 } from '@patternfly/react-tokens/dist/esm/chart_color_purple_200';
import { chart_color_purple_300 } from '@patternfly/react-tokens/dist/esm/chart_color_purple_300';
import { chart_donut_label_subtitle_Fill } from '@patternfly/react-tokens/dist/esm/chart_donut_label_subtitle_Fill';
import { chart_donut_label_title_Fill } from '@patternfly/react-tokens/dist/esm/chart_donut_label_title_Fill';
import { chart_global_FontSize_2xl } from '@patternfly/react-tokens/dist/esm/chart_global_FontSize_2xl';
import { chart_global_FontSize_sm } from '@patternfly/react-tokens/dist/esm/chart_global_FontSize_sm';
import { t_global_border_color_nonstatus_gray_default } from '@patternfly/react-tokens/dist/esm/t_global_border_color_nonstatus_gray_default';
import { t_global_border_color_nonstatus_green_default } from '@patternfly/react-tokens/dist/esm/t_global_border_color_nonstatus_green_default';
import { t_global_border_color_nonstatus_yellow_default } from '@patternfly/react-tokens/dist/esm/t_global_border_color_nonstatus_yellow_default';
import { t_global_font_weight_body_default } from '@patternfly/react-tokens/dist/esm/t_global_font_weight_body_default';
import type { CSSProperties } from 'react';

import { lightwellConfig } from 'kit/lightwell.config';
import { LIGHTWELL_ECOSYSTEM_KEY_BY_LABEL } from '../utils/ecosystem';

// Shared

// Label chip family (nonstatus). Border tokens read stronger in light; match fills in dark.
// Partial is yellow (not orange) so it does not collide with Java brand bars.
export const MATCH_STATUS_COLORS = {
  exact: t_global_border_color_nonstatus_green_default.var,
  partial: t_global_border_color_nonstatus_yellow_default.var,
  none: t_global_border_color_nonstatus_gray_default.var,
} as const;

export const UNMATCHED_FILL = MATCH_STATUS_COLORS.none;

export type MatchStatusColorKey = keyof typeof MATCH_STATUS_COLORS;

// "Patch version match" / "Minor version match" match levels (what used to be the partial match). Two clearly
// separated steps of PF's chart-yellow family (`--pf-t--chart--color--yellow--*`, where
// 100 = light gold #dca614 and 400 = dark amber #73480b): the closer match is the darker one.
export const PARTIAL_LEVEL_COLORS = {
  patch: lightwellConfig.colors.matchStatus.patch, // dark amber (closest match)
  minor: lightwellConfig.colors.matchStatus.minor, // gold
} as const;

export type PartialLevelColorKey = keyof typeof PARTIAL_LEVEL_COLORS;

// Display labels for the match levels. Single source of truth shared by the donut, the count
// cells, and the ecosystem bar so the names/order can't drift between them.
export const PARTIAL_LEVEL_LABELS = {
  patch: 'Patch version match',
  minor: 'Minor version match',
} as const;

// Bar chart

export const ECOSYSTEM_BAR_LEGEND_SWATCH_SIZE = 12;
export const ECOSYSTEM_CHART_MIN_WIDTH = 500;
export const ECOSYSTEM_CHART_PADDING = { bottom: 65, left: 100, right: 20, top: 10 };
export const ECOSYSTEM_CHART_DOMAIN_PADDING = { x: [15, 15] as [number, number] };

export const CATEGORY_AXIS_STYLE = { tickLabels: { fontSize: 14 } };
export const COUNT_AXIS_STYLE = {
  tickLabels: { fontSize: 14 },
  axisLabel: { fontSize: 14, padding: 50 },
};

// Applied to unknown ecosystems with no backend mapping (no token is defined for them in LIGHTWELL_ECOSYSTEMS):
// https://github.com/content-services/content-sources-backend/blob/fea90711c14c715cae6ad9b13cfb397e3d2807a2/pkg/coverage/parser/parser.go#L11
const ECOSYSTEM_BAR_FALLBACK_COLORS = {
  exact: chart_color_purple_300.var,
  patch: chart_color_purple_200.var,
  minor: chart_color_purple_100.var,
};

// Bar segments are a shade of the ecosystem's own brand color (styles/lightwell-coverage-charts.scss),
// separate from the donut/legend colors: exact = the brand, then lighter for Patch version match, lighter
// again for Minor version match.
export type EcosystemMatchLevel = keyof typeof ECOSYSTEM_BAR_FALLBACK_COLORS;

export const getEcosystemMatchColor = (ecosystem: string, level: EcosystemMatchLevel): string => {
  const key = LIGHTWELL_ECOSYSTEM_KEY_BY_LABEL.get(ecosystem);
  if (!key) return ECOSYSTEM_BAR_FALLBACK_COLORS[level];
  return `var(--lw-color-${key}-${level})`;
};

// Donut chart

export const DONUT_COLOR_SCALE = [
  MATCH_STATUS_COLORS.exact,
  PARTIAL_LEVEL_COLORS.patch,
  PARTIAL_LEVEL_COLORS.minor,
  MATCH_STATUS_COLORS.none,
];

export const DONUT_TITLE_AND_SUBTITLE_STYLE: CSSProperties[] = [
  {
    fill: chart_donut_label_title_Fill.var,
    fontSize: chart_global_FontSize_2xl.value,
    fontWeight: t_global_font_weight_body_default.var,
  },
  {
    fill: chart_donut_label_subtitle_Fill.var,
    fontSize: chart_global_FontSize_sm.value,
  },
];
