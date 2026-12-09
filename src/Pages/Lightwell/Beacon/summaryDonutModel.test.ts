import { lightwellConfig } from 'kit/lightwell.config';

import { NO_REMEDIATION_LABEL, UNREMEDIATED_STATUS } from './constants';
import { PIPELINE_STEP_PRESENTATION } from './pipeline';
import {
  formatInnerSummarySlice,
  formatOuterSummarySlice,
  formatSummarySlice,
  getBeaconSummaryDonutModel,
  getInPipelineCount,
  IN_LIGHTWELL_NETWORK_LABEL,
  IN_PIPELINE_LABEL,
} from './summaryDonutModel';
import type { Severity } from './types';

describe('Beacon summary donut model', () => {
  const statusCounts = {
    Submitted: 2,
    'On Hold': 3,
    Classified: 1,
    'Fix in Progress': 4,
    Validation: 1,
    'Lightwell Network': 5,
    [UNREMEDIATED_STATUS]: 7,
  };

  it('counts every status except On Hold, Unremediated, and Lightwell Network as In Pipeline', () => {
    expect(getInPipelineCount(statusCounts)).toBe(2 + 1 + 4 + 1);
  });

  it('includes statuses outside the stepper in In Pipeline so slices add up to the total', () => {
    const counts = { ...statusCounts, Upstreaming: 2, Published: 3 };
    const { data } = getBeaconSummaryDonutModel(counts);
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

    expect(data.reduce((sum, slice) => sum + slice.y, 0)).toBe(total);
    expect(getInPipelineCount(counts)).toBe(8 + 2 + 3);
  });

  it('builds slices in order: On Hold, No remediation, In Pipeline, In Lightwell Network', () => {
    const { data } = getBeaconSummaryDonutModel(statusCounts);

    expect(data).toEqual([
      { x: 'On Hold', y: 3 },
      { x: NO_REMEDIATION_LABEL, y: 7 },
      { x: IN_PIPELINE_LABEL, y: 8 },
      { x: IN_LIGHTWELL_NETWORK_LABEL, y: 5 },
    ]);
  });

  it('pairs each slice with its approved color, so swapping two slices fails', () => {
    const { data, colorScale } = getBeaconSummaryDonutModel(statusCounts);
    const { stepIcon } = lightwellConfig.colors;

    const colorBySlice = Object.fromEntries(
      data.map((slice, index) => [slice.x, colorScale[index]]),
    );

    expect(colorBySlice).toEqual({
      'On Hold': stepIcon.partial,
      [NO_REMEDIATION_LABEL]: stepIcon.none,
      [IN_PIPELINE_LABEL]: stepIcon.exact,
      [IN_LIGHTWELL_NETWORK_LABEL]: stepIcon.teal,
    });
  });

  it('defaults missing counts to zero', () => {
    expect(getBeaconSummaryDonutModel(undefined).data.every((slice) => slice.y === 0)).toBe(true);
    expect(getInPipelineCount(undefined)).toBe(0);
  });

  it('exposes legend items (label, value, color key) matching the slices', () => {
    const { legend } = getBeaconSummaryDonutModel(statusCounts);

    expect(legend).toEqual([
      { label: 'On Hold', value: 3, color: 'partial' },
      { label: NO_REMEDIATION_LABEL, value: 7, color: 'none' },
      { label: IN_PIPELINE_LABEL, value: 8, color: 'exact' },
      { label: IN_LIGHTWELL_NETWORK_LABEL, value: 5, color: 'teal' },
    ]);
  });

  it('keeps legend values in step with the donut slice counts', () => {
    const { data, legend } = getBeaconSummaryDonutModel(statusCounts);

    expect(legend.map((item) => item.value)).toEqual(data.map((slice) => slice.y));
  });

  it('formats a slice as "label: count"', () => {
    expect(formatSummarySlice({ datum: { x: NO_REMEDIATION_LABEL, y: 2 } })).toBe(
      `${NO_REMEDIATION_LABEL}: 2`,
    );
  });
});

describe('Beacon summary donut — nested in-pipeline ring', () => {
  const statusCounts = {
    Submitted: 2,
    'On Hold': 3,
    Classified: 1,
    'Fix in Progress': 4,
    Validation: 1,
    'Lightwell Network': 5,
    [UNREMEDIATED_STATUS]: 7,
  };

  // Narrow away the null so tests don't need non-null assertions.
  const innerModel = (counts: Record<string, number> | undefined) => {
    const { data, innerData, innerColorScale } = getBeaconSummaryDonutModel(counts);
    if (innerData === null) {
      throw new Error('expected an inner ring');
    }
    return { data, innerData, innerColorScale };
  };

  it('returns null innerData when nothing is in the pipeline', () => {
    expect(
      getBeaconSummaryDonutModel({ 'On Hold': 3, [UNREMEDIATED_STATUS]: 2 }).innerData,
    ).toBeNull();
    expect(getBeaconSummaryDonutModel(undefined).innerData).toBeNull();
  });

  it('pads the inner ring so its total matches the outer total (aligns under In Pipeline)', () => {
    const { data, innerData } = innerModel(statusCounts);

    const outerSum = data.reduce((sum, slice) => sum + slice.y, 0);
    const innerSum = innerData.reduce((sum, slice) => sum + slice.y, 0);
    expect(innerSum).toBe(outerSum);

    // Leading pad = On Hold + No remediation (the two slices before In Pipeline).
    expect(innerData[0].y).toBe(3 + 7);

    // Colored stage span (between the two pads) sums to the In Pipeline count.
    const coloredSpan = innerData.slice(1, -1).reduce((sum, slice) => sum + slice.y, 0);
    expect(coloredSpan).toBe(getInPipelineCount(statusCounts));

    // Trailing pad transparently covers the In Lightwell Network arc (the outer slice after
    // In Pipeline), so the colored stages stay aligned under the In Pipeline arc.
    expect(innerData[innerData.length - 1].y).toBe(5);
  });

  it('breaks the pipeline down by stage in workflow order (no Lightwell Network stage)', () => {
    const { innerData } = innerModel(statusCounts);

    expect(innerData.slice(1, -1)).toEqual([
      { x: 'Submitted', y: 2 },
      { x: 'Classified', y: 1 },
      { x: 'Fix in progress', y: 4 },
      { x: 'Validating', y: 1 },
      { x: 'Upstreaming', y: 0 },
      { x: 'Published', y: 0 },
    ]);
  });

  it('spans Upstreaming and Published when present, keeping the colored span equal to In Pipeline', () => {
    const counts = { ...statusCounts, Upstreaming: 2, Published: 3 };
    const { innerData } = innerModel(counts);

    const coloredSpan = innerData.slice(1, -1).reduce((sum, slice) => sum + slice.y, 0);
    expect(coloredSpan).toBe(getInPipelineCount(counts));
    // Trailing pad stays at the In Lightwell Network count — the known stages cover the whole
    // In Pipeline arc.
    expect(innerData[innerData.length - 1].y).toBe(5);
  });

  it('bookends the color scale with transparent pads, index-aligned to innerData', () => {
    const { innerData, innerColorScale } = innerModel(statusCounts);

    expect(innerColorScale).toHaveLength(innerData.length);
    expect(innerColorScale[0]).toBe('transparent');
    expect(innerColorScale[innerColorScale.length - 1]).toBe('transparent');
  });

  it('colors each stage with the exact value the pipeline stepper renders', () => {
    const { innerData, innerColorScale } = innerModel(statusCounts);
    const { stepIcon } = lightwellConfig.colors;

    const colorByStage = Object.fromEntries(
      innerData.map((slice, index) => [slice.x, innerColorScale[index]]),
    );

    expect(colorByStage).toMatchObject({
      Submitted: stepIcon[PIPELINE_STEP_PRESENTATION.Submitted.color],
      Classified: stepIcon[PIPELINE_STEP_PRESENTATION.Classified.color],
      'Fix in progress': stepIcon[PIPELINE_STEP_PRESENTATION['Fix in Progress'].color],
      Validating: stepIcon[PIPELINE_STEP_PRESENTATION.Validation.color],
    });
  });

  it('suppresses tooltips on the transparent pads only', () => {
    const { innerData } = innerModel(statusCounts);

    expect(formatInnerSummarySlice({ datum: innerData[0] })).toBeNull();
    expect(formatInnerSummarySlice({ datum: innerData[innerData.length - 1] })).toBeNull();
    expect(formatInnerSummarySlice({ datum: { x: 'Submitted', y: 2 } })).toBe('Submitted: 2');
  });
});

describe('Beacon summary donut — nested severity (outer) ring', () => {
  // LN = 5; severities sum to 5 (one severity per LN vulnerability).
  const statusCounts = {
    Submitted: 2,
    'On Hold': 3,
    Classified: 1,
    'Fix in Progress': 4,
    Validation: 1,
    'Lightwell Network': 5,
    [UNREMEDIATED_STATUS]: 7,
  };
  const severityCounts: Record<Severity, number> = {
    Critical: 2,
    Important: 1,
    Moderate: 1,
    Low: 1,
  };

  it('returns null outerData when no severityCounts are given', () => {
    expect(getBeaconSummaryDonutModel(statusCounts).outerData).toBeNull();
  });

  it('returns null outerData when there are no Lightwell Network vulnerabilities', () => {
    const noLn = { ...statusCounts, 'Lightwell Network': 0 };
    expect(getBeaconSummaryDonutModel(noLn, severityCounts).outerData).toBeNull();
  });

  it('pads the outer ring so its total matches the outer total (aligns under In Lightwell Network)', () => {
    const { data, outerData } = getBeaconSummaryDonutModel(statusCounts, severityCounts);
    if (outerData === null) {
      throw new Error('expected an outer ring');
    }

    const outerTotal = data.reduce((sum, slice) => sum + slice.y, 0);
    expect(outerData.reduce((sum, slice) => sum + slice.y, 0)).toBe(outerTotal);

    // Leading pad = every outer slice before In Lightwell Network (On Hold + No remediation +
    // In Pipeline) = total − LN.
    const lnCount = statusCounts['Lightwell Network'];
    expect(outerData[0].y).toBe(outerTotal - lnCount);

    // Colored severity span (after the lead pad) sums to the LN count — no scaling.
    const coloredSpan = outerData.slice(1).reduce((sum, slice) => sum + slice.y, 0);
    expect(coloredSpan).toBe(lnCount);
  });

  it('breaks Lightwell Network down by severity, most-to-least severe', () => {
    const { outerData } = getBeaconSummaryDonutModel(statusCounts, severityCounts);

    expect(outerData?.slice(1)).toEqual([
      { x: 'Critical', y: 2 },
      { x: 'Important', y: 1 },
      { x: 'Moderate', y: 1 },
      { x: 'Low', y: 1 },
    ]);
  });

  it('colors each severity via the kit severity palette, lead pad transparent', () => {
    const { outerData, outerColorScale } = getBeaconSummaryDonutModel(statusCounts, severityCounts);
    const { severity } = lightwellConfig.colors;

    expect(outerColorScale).toHaveLength((outerData ?? []).length);
    expect(outerColorScale[0]).toBe('transparent');
    expect(outerColorScale.slice(1)).toEqual([
      severity.Critical,
      severity.Important,
      severity.Moderate,
      severity.Low,
    ]);
  });

  it('suppresses the tooltip on the transparent lead pad only', () => {
    const { outerData } = getBeaconSummaryDonutModel(statusCounts, severityCounts);
    if (outerData === null) {
      throw new Error('expected an outer ring');
    }

    expect(formatOuterSummarySlice({ datum: outerData[0] })).toBeNull();
    expect(formatOuterSummarySlice({ datum: { x: 'Critical', y: 2 } })).toBe('Critical: 2');
  });
});
