import type { LwMetricsDonutDatum } from 'kit/components/assemblies';
import { lightwellConfig, type LwStepIconColorKey } from 'kit/lightwell.config';

import {
  LIGHTWELL_NETWORK_STATUS,
  NO_REMEDIATION_LABEL,
  ON_HOLD_STATUS,
  SEVERITIES,
  UNREMEDIATED_STATUS,
  statusLabel,
} from './constants';
import { PIPELINE_STEP_PRESENTATION } from './pipeline';
import { BEACON_WORKFLOW, type Severity } from './types';

export const IN_PIPELINE_LABEL = 'In Pipeline';
export const IN_LIGHTWELL_NETWORK_LABEL = 'In Lightwell Network';

type StatusCounts = Record<string, number> | undefined;

// Unique x-keys for the inner ring's transparent padding slices. Distinct keys matter:
// duplicate pie keys scramble Victory's colorScale index mapping.
const IN_PIPELINE_LEAD_PAD = 'in-pipeline-lead-pad';
const IN_PIPELINE_TRAIL_PAD = 'in-pipeline-trail-pad';
// Unique x-key for the outer (severity) ring's transparent lead pad — distinct from the inner
// ring's keys so Victory's colorScale index mapping stays correct across all three rings.
const IN_LN_LEAD_PAD = 'in-ln-lead-pad';

// In-Pipeline statuses that break down the "In Pipeline" slice, in workflow order. All the
// non-terminal statuses except Lightwell Network (its own outer slice now), so the colored
// inner span always covers the whole In Pipeline arc — see getInPipelineCount. Still includes
// Upstreaming/Published, which the stepper hides but which fold into the In Pipeline rollup.
const IN_PIPELINE_STATUSES = BEACON_WORKFLOW.statuses.filter(
  (status) => status !== LIGHTWELL_NETWORK_STATUS,
);

// Colors follow the approved design mockup. They reuse the Lens match-status palette on
// purpose; design accepts the difference from what those colors mean in Lens. Lightwell
// Network keeps its teal step-icon identity. All resolve through the `stepIcon` map (a
// superset of match-status), so the donut and the summary cells share one color pathway.
const SLICE_COLOR: Record<
  'onHold' | 'noRemediation' | 'inPipeline' | 'lightwellNetwork',
  LwStepIconColorKey
> = {
  onHold: 'partial',
  noRemediation: 'none',
  inPipeline: 'exact',
  lightwellNetwork: 'teal',
};

/**
 * In-progress pipeline count: everything that is not On Hold, Unremediated, or Lightwell
 * Network. Lightwell Network ("fix available") is its own slice now, so the four slices
 * (On Hold, No remediation, In Pipeline, In Lightwell Network) always add up to the Total.
 * TODO(LWLP-4894, Matej): Upstreaming / Published are folded into In Pipeline for now.
 */
export const getInPipelineCount = (statusCounts: StatusCounts): number =>
  Object.entries(statusCounts ?? {}).reduce(
    (sum, [status, count]) =>
      status === ON_HOLD_STATUS ||
      status === UNREMEDIATED_STATUS ||
      status === LIGHTWELL_NETWORK_STATUS
        ? sum
        : sum + count,
    0,
  );

/**
 * Tooltip text: `On Hold: 3`. The kit has no default tooltip text, so Beacon passes this as
 * `getLabel`. It matches the kit's default legend row text, which Beacon does not override.
 */
export const formatSummarySlice = ({ datum }: { datum: LwMetricsDonutDatum }): string =>
  `${datum.x}: ${datum.y}`;

/**
 * Inner-ring tooltip text, same format as the outer slices. The transparent padding slices
 * (lead/trail) have no tooltip — return null so the kit suppresses them.
 */
export const formatInnerSummarySlice = ({
  datum,
}: {
  datum: LwMetricsDonutDatum;
}): string | null =>
  datum.x === IN_PIPELINE_LEAD_PAD || datum.x === IN_PIPELINE_TRAIL_PAD
    ? null
    : `${datum.x}: ${datum.y}`;

/**
 * Outer-ring tooltip text (severity breakdown). The transparent lead pad has no tooltip —
 * return null so the kit suppresses it.
 */
export const formatOuterSummarySlice = ({
  datum,
}: {
  datum: LwMetricsDonutDatum;
}): string | null => (datum.x === IN_LN_LEAD_PAD ? null : `${datum.x}: ${datum.y}`);

// One status bucket: its label, count, and match-status color key. Single source for both
// the donut slices and the summary legend cells so the two can never drift.
export type BeaconSummaryLegendItem = {
  label: string;
  value: number;
  color: LwStepIconColorKey;
};

export type BeaconSummaryDonutModel = {
  data: LwMetricsDonutDatum[];
  colorScale: string[];
  legend: BeaconSummaryLegendItem[];
  /**
   * Nested inner ring that breaks the "In Pipeline" slice down by pipeline stage, or null when
   * there is nothing in the pipeline. A transparent leading pad (On Hold + No remediation) and a
   * trailing pad (any In-Pipeline count not covered by the known stages, normally 0) bookend the
   * colored stage slices so the inner total equals the outer total and the stages align under the
   * In Pipeline arc.
   */
  innerData: LwMetricsDonutDatum[] | null;
  innerColorScale: string[];
  /**
   * Nested outer ring that breaks the "In Lightwell Network" slice down by severity, or null when
   * there are no Lightwell Network vulnerabilities (or no `severityCounts` given). A transparent
   * leading pad (every outer slice before In Lightwell Network) precedes the colored severity
   * segments; the severities sum exactly to the LN count (one severity per vulnerability), so the
   * outer total equals the outer total and the segments align under the In Lightwell Network arc.
   */
  outerData: LwMetricsDonutDatum[] | null;
  outerColorScale: string[];
};

export const getBeaconSummaryDonutModel = (
  statusCounts: StatusCounts,
  severityCounts?: Record<Severity, number>,
): BeaconSummaryDonutModel => {
  const { stepIcon, severity: severityColors } = lightwellConfig.colors;

  const inPipeline = getInPipelineCount(statusCounts);
  const lightwellNetwork = statusCounts?.[LIGHTWELL_NETWORK_STATUS] ?? 0;

  const slices: BeaconSummaryLegendItem[] = [
    {
      label: statusLabel(ON_HOLD_STATUS),
      value: statusCounts?.[ON_HOLD_STATUS] ?? 0,
      color: SLICE_COLOR.onHold,
    },
    {
      label: NO_REMEDIATION_LABEL,
      value: statusCounts?.[UNREMEDIATED_STATUS] ?? 0,
      color: SLICE_COLOR.noRemediation,
    },
    {
      label: IN_PIPELINE_LABEL,
      value: inPipeline,
      color: SLICE_COLOR.inPipeline,
    },
    {
      label: IN_LIGHTWELL_NETWORK_LABEL,
      value: lightwellNetwork,
      color: SLICE_COLOR.lightwellNetwork,
    },
  ];

  // Inner ring: one colored slice per In-Pipeline stage. Colors resolve through the SAME
  // `stepIcon` map the pipeline stepper uses, so each wedge matches its stepper icon exactly.
  const pipelineSlices = IN_PIPELINE_STATUSES.map((status) => ({
    label: statusLabel(status),
    value: statusCounts?.[status] ?? 0,
    color: PIPELINE_STEP_PRESENTATION[status].color,
  }));

  // Padding so the colored stage wedges align under the In Pipeline arc and the inner total
  // equals the outer total. Lead = every outer slice before In Pipeline (On Hold + No
  // remediation); trail = everything after the colored span (In Lightwell Network, plus any
  // In Pipeline count not covered by the known stages — normally 0).
  const outerTotal = slices.reduce((sum, { value }) => sum + value, 0);
  const inPipelineIndex = slices.findIndex(({ label }) => label === IN_PIPELINE_LABEL);
  const leadPad = slices.slice(0, inPipelineIndex).reduce((sum, { value }) => sum + value, 0);
  const coloredSum = pipelineSlices.reduce((sum, { value }) => sum + value, 0);
  const trailPad = outerTotal - leadPad - coloredSum;

  const innerData =
    inPipeline > 0
      ? [
          { x: IN_PIPELINE_LEAD_PAD, y: leadPad },
          ...pipelineSlices.map(({ label, value }) => ({ x: label, y: value })),
          { x: IN_PIPELINE_TRAIL_PAD, y: trailPad },
        ]
      : null;

  const innerColorScale = [
    'transparent',
    ...pipelineSlices.map(({ color }) => stepIcon[color]),
    'transparent',
  ];

  // Outer ring: severity breakdown of the In Lightwell Network slice (the LAST outer slice). A
  // transparent lead pad covers every slice before it; the severity segments (Critical → Low) sum
  // exactly to the LN count, so the ring total equals the outer total and the colored severities
  // align under the In Lightwell Network arc. No trailing pad — LN is last.
  const severitySlices = SEVERITIES.map((severity) => ({
    label: severity,
    value: severityCounts?.[severity] ?? 0,
    color: severityColors[severity],
  }));

  const hasSeverityData = severityCounts != null && lightwellNetwork > 0;

  const outerData = hasSeverityData
    ? [
        { x: IN_LN_LEAD_PAD, y: outerTotal - lightwellNetwork },
        ...severitySlices.map(({ label, value }) => ({ x: label, y: value })),
      ]
    : null;

  const outerColorScale = ['transparent', ...severitySlices.map(({ color }) => color)];

  return {
    data: slices.map(({ label, value }) => ({ x: label, y: value })),
    colorScale: slices.map(({ color }) => stepIcon[color]),
    legend: slices,
    innerData,
    innerColorScale,
    outerData,
    outerColorScale,
  };
};
