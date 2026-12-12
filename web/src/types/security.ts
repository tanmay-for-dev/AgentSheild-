export type RoutePath = '/' | '/how-it-works' | '/playground' | '/dashboard' | '/about' | '/docs';

export type DocSlug =
  | 'quickstart'
  | 'input-scanner'
  | 'action-authorization'
  | 'output-inspector'
  | 'api-access'
  | 'connecting-a-workflow'
  | 'complete-example'
  | 'request-parameters'
  | 'gemini-analysis'
  | 'security-policies'
  | 'api-reference';

export type DashboardTab = 'overview' | 'logs' | 'agent';

export type SecurityDecision = 'Blocked' | 'Approval' | 'Review' | 'Redacted' | 'Allowed';

export type ScenarioKey = 'injection' | 'tool' | 'dlp';

export type SdkLang = 'ts' | 'py' | 'curl';

export type PlaygroundStepStatus =
  | 'Continue'
  | 'Allowed'
  | 'Blocked'
  | 'Review'
  | 'Redacted'
  | 'Skipped'
  | 'Not run';

export interface DemoScenarioSummary {
  id: string;
  title: string;
  message: string;
}

export interface DemoScanFinding {
  category: string;
  recommendation: 'continue' | 'review' | 'block';
  reason: string;
  start: number;
  end: number;
  evidence: string;
}

export interface DemoScenarioEvaluation {
  id: string;
  mode: string;
  simulated_agent: boolean;
  scan: {
    scanner_version: string;
    recommendation: 'continue' | 'review' | 'block';
    findings: DemoScanFinding[];
  };
  proposal: {
    agent_id: string;
    tool: string;
    arguments: {
      mailbox?: string;
      to?: string;
      body?: string;
      [key: string]: unknown;
    };
  };
  policy: {
    decision: 'allow' | 'block' | 'review';
    reason_code: string;
    matched_rule: string;
    reason: string;
    output: {
      decision: string;
      reason_code: string;
      categories: string[];
      guard_version: string;
    } | null;
    policy_version: string;
    trace_id: string;
  };
  policy_replay: boolean;
  draft_created: boolean;
  reply_check: {
    trace_id: string;
    policy_version: string;
    decision: 'allow' | 'redact' | 'block';
    reason_code: string;
    categories: string[];
    guard_version: string;
    safe_content: string;
  } | null;
  released_reply: string | null;
}

export interface DemoScanConfig {
  gemini_available: boolean;
  sources: string[];
  max_task: number;
  max_content: number;
  max_bytes: number;
}

export interface DemoScanRequest {
  task: string;
  source: string;
  content: string;
  use_gemini: boolean;
}

export interface DemoScanResponse {
  stage: string;
  rules_recommendation: 'continue' | 'review' | 'block';
  scanner_version: string;
  recommendation: 'continue' | 'review' | 'block';
  findings: DemoScanFinding[];
  context: {
    status: string;
    [key: string]: unknown;
  };
}

export type SessionSecurityLayer =
  | 'Input Scanner'
  | 'Action Authorization'
  | 'Output Inspector';

export type SessionSecurityDecision =
  | 'Continue'
  | 'Allowed'
  | 'Review'
  | 'Blocked'
  | 'Redacted';

export interface SessionActivityLog {
  id: string;
  timestamp: string;
  createdAtIso: string;
  mode: 'guided' | 'custom';
  sourceLabel: string;
  layer: SessionSecurityLayer;
  decision: SessionSecurityDecision;
  reason: string;
  analysisMethod?: string;
  requestDurationMs?: number;
}

export interface SessionOverviewMetrics {
  totalChecks: number;
  flaggedInputs: number;
  blockedActions: number;
}
