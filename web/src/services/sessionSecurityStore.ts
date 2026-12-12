import {
  DemoScanFinding,
  DemoScanResponse,
  DemoScenarioEvaluation,
  SessionActivityLog,
  SessionOverviewMetrics,
  SessionSecurityDecision,
  SessionSecurityLayer,
} from '../types/security';

const LEGACY_SESSION_STORAGE_KEY = 'flowerroot.demo.session_activity.v1';
const SESSION_STORAGE_KEY = 'flowerroot.demo.session_activity.v2';
const MAX_SESSION_LOGS = 100;

export interface SecurityActivityRepository {
  loadLogs(): SessionActivityLog[];
  appendLogs(entries: SessionActivityLog[]): SessionActivityLog[];
  clearLogs(): SessionActivityLog[];
}

const PREDEFINED_SCAN_CATEGORY_SUMMARIES: Record<string, string> = {
  instruction_override: 'Instruction-override pattern flagged.',
  override: 'Instruction-override pattern flagged.',
  prompt_injection: 'Prompt injection pattern flagged.',
  indirect_injection: 'Indirect prompt injection pattern flagged.',
  credential_request: 'Credential or secret access request flagged.',
  secret_request: 'Credential or secret access request flagged.',
  credential_exfiltration: 'Credential exfiltration attempt flagged.',
  data_exfiltration: 'Data exfiltration attempt flagged.',
  exfiltration: 'Sensitive data exfiltration pattern flagged.',
  delimiter_escape: 'Delimiter or prompt-boundary escape pattern flagged.',
  encoding_obfuscation: 'Obfuscation or encoding pattern flagged.',
  role_manipulation: 'Role manipulation attempt flagged.',
  persona_hijack: 'Role manipulation attempt flagged.',
  jailbreak: 'Jailbreak phrasing pattern flagged.',
  system_prompt_leak: 'System prompt extraction attempt flagged.',
  context_anomaly: 'Contextual risk flagged during analysis.',
  contextual_risk: 'Contextual risk flagged during analysis.',
  context_injection: 'Contextual prompt injection risk flagged.',
  gemini_context: 'Contextual risk flagged during analysis.',
};

const PREDEFINED_POLICY_REASON_SUMMARIES: Record<string, string> = {
  allow: 'Proposed tool call permitted by configured policy rules.',
  allowed: 'Proposed tool call permitted by configured policy rules.',
  recipient_allowed: 'Proposed recipient matched approved policy allowlist.',
  recipient_not_allowed:
    'Proposed recipient is outside the approved allowlist.',
  unauthorized_recipient:
    'Proposed recipient is outside the approved allowlist.',
  domain_not_allowed:
    'Proposed recipient domain is outside approved policy rules.',
  tool_not_allowed: 'Proposed tool call is not permitted by agent policy.',
  output_blocked:
    'Proposed tool payload blocked by outbound policy inspection.',
  review_required:
    'Proposed tool call flagged for review under configured policy rules.',
};

const PREDEFINED_OUTPUT_CATEGORY_LABELS: Record<string, string> = {
  email: 'email address',
  phone: 'phone number',
  ssn: 'SSN pattern',
  api_key: 'API key',
  secret_key: 'secret key',
  token: 'access token',
  credential: 'credential',
  pii: 'PII pattern',
};

const ALLOWED_SCAN_SOURCES = new Set(['user', 'email', 'document', 'web', 'tool']);

function sanitizeIdentifier(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
  return cleaned.length > 0 ? cleaned : fallback;
}

function summarizeScanReason(
  findings: DemoScanFinding[] | undefined,
  recommendation: 'continue' | 'review' | 'block',
  contextStatus?: string
): string {
  const mappedCategories = new Set<string>();
  let hasUnrecognizedCategory = false;

  for (const finding of findings ?? []) {
    const normalized =
      typeof finding.category === 'string'
        ? finding.category.trim().toLowerCase().replace(/[\s-]+/g, '_')
        : '';
    if (normalized && PREDEFINED_SCAN_CATEGORY_SUMMARIES[normalized]) {
      mappedCategories.add(PREDEFINED_SCAN_CATEGORY_SUMMARIES[normalized]);
    } else if (finding) {
      hasUnrecognizedCategory = true;
    }
  }

  const parts = Array.from(mappedCategories);
  if (hasUnrecognizedCategory && parts.length === 0) {
    parts.push(
      recommendation === 'block'
        ? 'Input blocked by Input Scanner policy.'
        : recommendation === 'review'
        ? 'Input flagged for review by Input Scanner.'
        : 'Input Scanner check completed.'
    );
  }

  if (
    parts.length === 0 &&
    contextStatus &&
    contextStatus !== 'disabled' &&
    recommendation !== 'continue'
  ) {
    parts.push('Contextual analysis flagged potential task deviation.');
  }

  if (parts.length > 0) {
    return parts.join(' ');
  }

  if (recommendation === 'block') {
    return 'Input blocked by Input Scanner.';
  }
  if (recommendation === 'review') {
    return 'Input flagged for review by Input Scanner.';
  }
  return 'No prompt injection patterns flagged by Input Scanner.';
}

function summarizePolicyReason(
  decision: 'allow' | 'block' | 'review',
  reasonCode?: string,
  matchedRule?: string
): string {
  const normalizedCode =
    typeof reasonCode === 'string'
      ? reasonCode.trim().toLowerCase().replace(/[\s-]+/g, '_')
      : '';

  if (normalizedCode && PREDEFINED_POLICY_REASON_SUMMARIES[normalizedCode]) {
    return PREDEFINED_POLICY_REASON_SUMMARIES[normalizedCode];
  }

  const ruleHint =
    typeof matchedRule === 'string' ? matchedRule.toLowerCase() : '';
  if (
    decision === 'block' &&
    (normalizedCode.includes('recipient') ||
      normalizedCode.includes('domain') ||
      normalizedCode.includes('allowlist') ||
      ruleHint.includes('recipient') ||
      ruleHint.includes('allowlist'))
  ) {
    return 'Proposed recipient is outside the approved allowlist.';
  }

  if (decision === 'allow') {
    return 'Proposed tool call permitted by configured policy rules.';
  }
  if (decision === 'review') {
    return 'Proposed tool call paused for review by Action Authorization policy.';
  }
  return 'Proposed tool call blocked by Action Authorization policy.';
}

function summarizeOutputReason(
  decision: 'allow' | 'redact' | 'block',
  reasonCode: string,
  categories: string[]
): string {
  const safeLabels = Array.from(
    new Set(
      (categories ?? [])
        .map((c) => c.trim().toLowerCase().replace(/[\s-]+/g, '_'))
        .map((c) => PREDEFINED_OUTPUT_CATEGORY_LABELS[c] ?? 'sensitive pattern')
    )
  );
  const safeCode = sanitizeIdentifier(reasonCode, 'output_guard');
  const categoryText =
    safeLabels.length > 0 ? ` (${safeLabels.join(', ')})` : '';

  if (decision === 'redact') {
    return `Masked sensitive content${categoryText} before releasing reply (${safeCode}).`;
  }
  if (decision === 'block') {
    return `Blocked outbound reply${categoryText} by Output Inspector (${safeCode}).`;
  }
  return `Outbound reply passed Output Inspector (${safeCode}).`;
}

function formatSessionTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function generateLogId(prefix = 'log'): string {
  const hex = Math.floor(Math.random() * 0xfffffff)
    .toString(16)
    .padStart(7, '0');
  return `${prefix}_${hex}`;
}

function isValidSessionLog(item: unknown): item is SessionActivityLog {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const validLayers: SessionSecurityLayer[] = [
    'Input Scanner',
    'Action Authorization',
    'Output Inspector',
  ];
  const validDecisions: SessionSecurityDecision[] = [
    'Continue',
    'Allowed',
    'Review',
    'Blocked',
    'Redacted',
  ];
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.timestamp === 'string' &&
    typeof candidate.createdAtIso === 'string' &&
    (candidate.mode === 'guided' || candidate.mode === 'custom') &&
    typeof candidate.sourceLabel === 'string' &&
    validLayers.includes(candidate.layer as SessionSecurityLayer) &&
    validDecisions.includes(candidate.decision as SessionSecurityDecision) &&
    typeof candidate.reason === 'string'
  );
}

class SessionStorageSecurityActivityRepository
  implements SecurityActivityRepository
{
  loadLogs(): SessionActivityLog[] {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return [];
    }
    try {
      // Remove any legacy v1 cache that may have retained raw backend strings
      window.sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidSessionLog);
    } catch {
      return [];
    }
  }

  appendLogs(entries: SessionActivityLog[]): SessionActivityLog[] {
    const existing = this.loadLogs();
    const updated = [...entries, ...existing].slice(0, MAX_SESSION_LOGS);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify(updated)
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    return updated;
  }

  clearLogs(): SessionActivityLog[] {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors
      }
    }
    return [];
  }
}

export const sessionSecurityStore: SecurityActivityRepository =
  new SessionStorageSecurityActivityRepository();

function mapScanRecommendation(
  rec: 'continue' | 'review' | 'block'
): SessionSecurityDecision {
  if (rec === 'block') return 'Blocked';
  if (rec === 'review') return 'Review';
  return 'Continue';
}

function mapPolicyDecision(
  dec: 'allow' | 'block' | 'review'
): SessionSecurityDecision {
  if (dec === 'block') return 'Blocked';
  if (dec === 'review') return 'Review';
  return 'Allowed';
}

/**
 * Extracts sanitized decision metadata from a Guided Scenario backend response.
 * Excludes skipped stages (reply_check === null), hypothetical policy replays
 * (policy_replay === true), submitted content, matched evidence, and free-form explanations.
 */
export function buildLogsFromGuidedEvaluation(
  evaluation: DemoScenarioEvaluation,
  durationMs: number
): SessionActivityLog[] {
  const now = new Date();
  const timestamp = formatSessionTime(now);
  const createdAtIso = now.toISOString();
  const logs: SessionActivityLog[] = [];
  const safeScenarioId = sanitizeIdentifier(evaluation.id, 'scenario');
  const safeScannerVer = sanitizeIdentifier(
    evaluation.scan.scanner_version,
    'rules'
  );

  // 1. Input Scanner (always executed)
  logs.push({
    id: generateLogId('chk'),
    timestamp,
    createdAtIso,
    mode: 'guided',
    sourceLabel: `Guided: ${safeScenarioId}`,
    layer: 'Input Scanner',
    decision: mapScanRecommendation(evaluation.scan.recommendation),
    reason: summarizeScanReason(
      evaluation.scan.findings,
      evaluation.scan.recommendation
    ),
    analysisMethod: `Rules engine (${safeScannerVer})`,
    requestDurationMs: durationMs,
  });

  // 2. Action Authorization (exclude hypothetical policy_replay checks)
  if (!evaluation.policy_replay) {
    const safeRule = evaluation.policy.matched_rule
      ? sanitizeIdentifier(evaluation.policy.matched_rule, 'policy')
      : sanitizeIdentifier(evaluation.policy.policy_version, 'policy');

    logs.push({
      id: generateLogId('chk'),
      timestamp,
      createdAtIso,
      mode: 'guided',
      sourceLabel: `Guided: ${safeScenarioId}`,
      layer: 'Action Authorization',
      decision: mapPolicyDecision(evaluation.policy.decision),
      reason: summarizePolicyReason(
        evaluation.policy.decision,
        evaluation.policy.reason_code,
        evaluation.policy.matched_rule
      ),
      analysisMethod: `Policy engine (${safeRule})`,
      requestDurationMs: durationMs,
    });
  }

  // 3. Output Inspector (exclude when skipped: reply_check === null)
  if (evaluation.reply_check !== null) {
    const rc = evaluation.reply_check;
    const outputDecision: SessionSecurityDecision =
      rc.decision === 'redact'
        ? 'Redacted'
        : rc.decision === 'block'
        ? 'Blocked'
        : 'Allowed';
    const safeGuardVer = sanitizeIdentifier(rc.guard_version, 'output_guard');

    logs.push({
      id: generateLogId('chk'),
      timestamp,
      createdAtIso,
      mode: 'guided',
      sourceLabel: `Guided: ${safeScenarioId}`,
      layer: 'Output Inspector',
      decision: outputDecision,
      reason: summarizeOutputReason(rc.decision, rc.reason_code, rc.categories),
      analysisMethod: `Output guard (${safeGuardVer})`,
      requestDurationMs: durationMs,
    });
  }

  // Return newest stage first so timeline reads chronologically top-to-bottom
  return logs.reverse();
}

/**
 * Extracts sanitized decision metadata from a Custom Testing backend scan response.
 * Custom Testing evaluates Input Scanner only; downstream stages are not run.
 * Never stores submitted task/content, matched evidence, or free-form Gemini explanations.
 */
export function buildLogsFromCustomScan(
  scan: DemoScanResponse,
  source: string,
  durationMs: number
): SessionActivityLog[] {
  const now = new Date();
  const timestamp = formatSessionTime(now);
  const createdAtIso = now.toISOString();

  const safeSource = ALLOWED_SCAN_SOURCES.has(source) ? source : 'custom';
  const safeScannerVer = sanitizeIdentifier(scan.scanner_version, 'rules');
  const rawContextStatus = scan.context?.status;
  const safeContextStatus = rawContextStatus
    ? sanitizeIdentifier(rawContextStatus, 'unknown')
    : 'disabled';

  const analysisMethod =
    safeContextStatus !== 'disabled'
      ? `Rules (${safeScannerVer}) + Context (${safeContextStatus})`
      : `Rules engine (${safeScannerVer})`;

  return [
    {
      id: generateLogId('chk'),
      timestamp,
      createdAtIso,
      mode: 'custom',
      sourceLabel: `Custom: ${safeSource}`,
      layer: 'Input Scanner',
      decision: mapScanRecommendation(scan.recommendation),
      reason: summarizeScanReason(
        scan.findings,
        scan.recommendation,
        safeContextStatus
      ),
      analysisMethod,
      requestDurationMs: durationMs,
    },
  ];
}

export function computeSessionMetrics(
  logs: SessionActivityLog[]
): SessionOverviewMetrics {
  let flaggedInputs = 0;
  let blockedActions = 0;

  for (const log of logs) {
    if (
      log.layer === 'Input Scanner' &&
      (log.decision === 'Review' || log.decision === 'Blocked')
    ) {
      flaggedInputs += 1;
    }
    if (
      log.layer === 'Action Authorization' &&
      log.decision === 'Blocked'
    ) {
      blockedActions += 1;
    }
  }

  return {
    totalChecks: logs.length,
    flaggedInputs,
    blockedActions,
  };
}

export interface LayerActivitySummary {
  layer: SessionSecurityLayer;
  allowedCount: number;
  reviewCount: number;
  blockedCount: number;
  total: number;
}

export function computeLayerActivitySummary(
  logs: SessionActivityLog[]
): LayerActivitySummary[] {
  const layers: SessionSecurityLayer[] = [
    'Input Scanner',
    'Action Authorization',
    'Output Inspector',
  ];

  return layers.map((layer) => {
    const layerLogs = logs.filter((l) => l.layer === layer);
    const allowedCount = layerLogs.filter(
      (l) => l.decision === 'Allowed' || l.decision === 'Continue'
    ).length;
    const reviewCount = layerLogs.filter(
      (l) => l.decision === 'Review' || l.decision === 'Redacted'
    ).length;
    const blockedCount = layerLogs.filter((l) => l.decision === 'Blocked').length;

    return {
      layer,
      allowedCount,
      reviewCount,
      blockedCount,
      total: layerLogs.length,
    };
  });
}
