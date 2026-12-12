import {
  DemoScanConfig,
  DemoScanRequest,
  DemoScanResponse,
  DemoScenarioEvaluation,
  DemoScenarioSummary,
} from '../types/security';

export const FLOWERROOT_API_BASE_URL = 'https://flower-root.onrender.com';

// Generous timeout (45s) to accommodate Render free-tier cold starts.
const DEFAULT_TIMEOUT_MS = 45_000;

export class FlowerRootApiError extends Error {
  status?: number;
  isTimeout: boolean;

  constructor(message: string, options?: { status?: number; isTimeout?: boolean }) {
    super(message);
    this.name = 'FlowerRootApiError';
    this.status = options?.status;
    this.isTimeout = options?.isTimeout ?? false;
  }
}

async function requestJson<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST';
    body?: unknown;
    signal?: AbortSignal;
    timeoutMs?: number;
  }
): Promise<{ data: T; durationMs: number }> {
  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  options?.signal?.addEventListener('abort', forwardAbort);

  const startedAt = performance.now();
  const hasBody = options?.body !== undefined;

  try {
    const response = await fetch(`${FLOWERROOT_API_BASE_URL}${path}`, {
      method: options?.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      },
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));

    if (!response.ok) {
      let detail = `Backend returned HTTP ${response.status}`;
      try {
        const errBody = await response.json();
        if (errBody && typeof errBody.detail === 'string') {
          detail = errBody.detail;
        } else if (errBody && Array.isArray(errBody.detail) && errBody.detail.length > 0) {
          const first = errBody.detail[0];
          if (first && typeof first.msg === 'string') {
            detail = first.msg;
          }
        }
      } catch {
        // Ignore JSON parse errors on error bodies
      }
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        if (retryAfter) {
          detail = `${detail} (retry after ${retryAfter}s)`;
        }
      }
      throw new FlowerRootApiError(detail, { status: response.status });
    }

    const data = (await response.json()) as T;
    return { data, durationMs };
  } catch (err) {
    if (err instanceof FlowerRootApiError) {
      throw err;
    }
    if (timedOut) {
      throw new FlowerRootApiError(
        'Request timed out while waiting for the FlowerRoot backend to start up. Please try again.',
        { isTimeout: true }
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new FlowerRootApiError('Request was cancelled.');
    }
    throw new FlowerRootApiError(
      err instanceof Error
        ? `Unable to reach FlowerRoot backend: ${err.message}`
        : 'Unable to reach FlowerRoot backend.'
    );
  } finally {
    window.clearTimeout(timer);
    options?.signal?.removeEventListener('abort', forwardAbort);
  }
}

export async function fetchDemoScenarios(
  signal?: AbortSignal
): Promise<DemoScenarioSummary[]> {
  const { data } = await requestJson<DemoScenarioSummary[]>('/demo/scenarios', {
    signal,
  });
  return data;
}

export async function evaluateDemoScenario(
  scenarioId: string,
  signal?: AbortSignal
): Promise<{ evaluation: DemoScenarioEvaluation; durationMs: number }> {
  const encodedId = encodeURIComponent(scenarioId);
  const { data, durationMs } = await requestJson<DemoScenarioEvaluation>(
    `/demo/scenarios/${encodedId}`,
    { signal }
  );
  return { evaluation: data, durationMs };
}

export async function fetchDemoScanConfig(
  signal?: AbortSignal
): Promise<DemoScanConfig> {
  const { data } = await requestJson<DemoScanConfig>('/demo/scan', {
    signal,
  });
  return data;
}

export async function runDemoScan(
  payload: DemoScanRequest,
  signal?: AbortSignal
): Promise<{ scan: DemoScanResponse; durationMs: number }> {
  const { data, durationMs } = await requestJson<DemoScanResponse>('/demo/scan', {
    method: 'POST',
    body: payload,
    signal,
  });
  return { scan: data, durationMs };
}
