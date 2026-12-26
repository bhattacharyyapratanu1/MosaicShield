import type { VideoFrameFinding } from "./videoTypes";

export interface TemporalPrivacySummary {
  content_id: string;
  category: VideoFrameFinding["category"];
  observation_count: number;
  observed_frame_count: number;
  first_observed_ms: number;
  last_observed_ms: number;
  observed_timestamps_ms: number[];
  observed_frame_indices: number[];
  finding_ids: string[];
  highest_severity: VideoFrameFinding["severity"];
  maximum_confidence: number;
  continuous_presence_verified: false;
  identity_verified: false;
}

const SEVERITY_RANK = {
  low: 0,
  moderate: 1,
  high: 2,
  critical: 3
} as const;

export function summarizeTemporalFindings(
  findings: readonly VideoFrameFinding[]
): TemporalPrivacySummary[] {
  const groups = new Map<string, VideoFrameFinding[]>();

  for (const finding of findings) {
    if (!finding.content_id.trim() || !finding.finding_id.trim()) {
      throw new Error("Invalid temporal finding identity.");
    }

    if (!Number.isSafeInteger(finding.frame_index) || finding.frame_index < 0) {
      throw new Error("Invalid temporal frame index.");
    }

    if (!Number.isFinite(finding.timestamp_ms) || finding.timestamp_ms < 0) {
      throw new Error("Invalid temporal timestamp.");
    }

    if (!Number.isFinite(finding.confidence) || finding.confidence < 0 || finding.confidence > 1) {
      throw new Error("Invalid temporal finding confidence.");
    }

    if (!Object.prototype.hasOwnProperty.call(SEVERITY_RANK, finding.severity)) {
      throw new Error("Invalid temporal finding severity.");
    }

    const key = JSON.stringify([finding.content_id, finding.category]);
    const group = groups.get(key);

    if (group) {
      group.push(finding);
    } else {
      groups.set(key, [finding]);
    }
  }

  const summaries: TemporalPrivacySummary[] = [];

  for (const group of groups.values()) {
    const first = group[0];
    if (!first) continue;

    const timestamps = [...new Set(group.map(item => item.timestamp_ms))].sort((a, b) => a - b);
    const frameIndices = [...new Set(group.map(item => item.frame_index))].sort((a, b) => a - b);

    let highestSeverity = first.severity;
    let maximumConfidence = 0;

    for (const item of group) {
      if (SEVERITY_RANK[item.severity] > SEVERITY_RANK[highestSeverity]) {
        highestSeverity = item.severity;
      }
      maximumConfidence = Math.max(maximumConfidence, item.confidence);
    }

    summaries.push({
      content_id: first.content_id,
      category: first.category,
      observation_count: group.length,
      observed_frame_count: frameIndices.length,
      first_observed_ms: timestamps[0]!,
      last_observed_ms: timestamps[timestamps.length - 1]!,
      observed_timestamps_ms: timestamps,
      observed_frame_indices: frameIndices,
      finding_ids: [...new Set(group.map(item => item.finding_id))],
      highest_severity: highestSeverity,
      maximum_confidence: maximumConfidence,
      continuous_presence_verified: false,
      identity_verified: false
    });
  }

  return summaries.sort((a, b) =>
    SEVERITY_RANK[b.highest_severity] - SEVERITY_RANK[a.highest_severity] ||
    a.first_observed_ms - b.first_observed_ms ||
    a.content_id.localeCompare(b.content_id) ||
    a.category.localeCompare(b.category)
  );
}
