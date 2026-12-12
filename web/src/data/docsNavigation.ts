import { DocNavGroup, DocNavItem } from '../types/docs';
import { DocSlug } from '../types/security';

export const DOC_GROUPS: DocNavGroup[] = [
  {
    group: 'GETTING STARTED',
    items: [
      {
        slug: 'quickstart',
        title: 'Quickstart',
        shortDescription:
          'Make your first live Input Scanner call against the public demo endpoint.',
        headings: [
          { id: 'access-modes', label: 'Public demo vs. authenticated API' },
          { id: 'base-url', label: 'Base URL & cold starts' },
          { id: 'first-scan', label: 'Run your first security check' },
          { id: 'example-response', label: 'Example response' },
          { id: 'decisions', label: 'Understanding decisions' },
        ],
      },
    ],
  },
  {
    group: 'SECURITY ENGINES',
    items: [
      {
        slug: 'input-scanner',
        title: 'Input Scanner',
        shortDescription:
          'Screen prompts, emails, documents, web content, and tool outputs before the model acts.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'when-to-use', label: 'When to use it' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'required-inputs', label: 'Required inputs' },
          { id: 'example-request', label: 'Example request' },
          { id: 'understanding-result', label: 'Understanding the result' },
          { id: 'next-steps', label: 'What your app should do next' },
        ],
      },
      {
        slug: 'action-authorization',
        title: 'Action Authorization',
        shortDescription:
          'Check proposed tool names and arguments against allowlists before execution.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'when-to-use', label: 'When to use it' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'required-inputs', label: 'Required inputs' },
          { id: 'example-request', label: 'Example request' },
          { id: 'understanding-result', label: 'Understanding the result' },
          { id: 'next-steps', label: 'What your app should do next' },
        ],
      },
      {
        slug: 'output-inspector',
        title: 'Output Inspector',
        shortDescription:
          'Inspect outbound replies locally to allow, redact, or block sensitive text.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'when-to-use', label: 'When to use it' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'required-inputs', label: 'Required inputs' },
          { id: 'example-request', label: 'Example request' },
          { id: 'understanding-result', label: 'Understanding the result' },
          { id: 'next-steps', label: 'What your app should do next' },
        ],
      },
    ],
  },
  {
    group: 'INTEGRATION',
    items: [
      {
        slug: 'api-access',
        title: 'API Access',
        shortDescription:
          'Public demo routes versus authenticated agent bearer key endpoints.',
        headings: [
          { id: 'public-demo', label: 'Public demo endpoints' },
          { id: 'authenticated-api', label: 'Authenticated agent endpoints' },
          { id: 'auth-header', label: 'Authorization header format' },
          { id: 'credential-handling', label: 'Credential handling' },
        ],
      },
      {
        slug: 'connecting-a-workflow',
        title: 'Connecting a Workflow',
        shortDescription:
          'Where FlowerRoot sits inside your agent loop and what your application enforces.',
        headings: [
          { id: 'integration-sequence', label: 'Eight-step workflow sequence' },
          { id: 'workflow-diagram', label: 'Integration checkpoints' },
          { id: 'independent-engines', label: 'Using engines independently' },
          { id: 'responsibility-split', label: 'Decision vs. enforcement' },
        ],
      },
      {
        slug: 'complete-example',
        title: 'Complete Example',
        shortDescription:
          'End-to-end customer support email assistant pseudocode covering all outcomes.',
        headings: [
          { id: 'scenario-overview', label: 'Support assistant scenario' },
          { id: 'end-to-end-pseudocode', label: 'End-to-end workflow pseudocode' },
          { id: 'outcome-handling', label: 'How outcomes are handled' },
        ],
      },
    ],
  },
  {
    group: 'CONFIGURATION',
    items: [
      {
        slug: 'request-parameters',
        title: 'Request Parameters',
        shortDescription:
          'Adapting task, source, agent_id, tool arguments, and destination per endpoint.',
        headings: [
          { id: 'parameter-summary', label: 'Supported request fields' },
          { id: 'adapting-workflows', label: 'Adapting inputs by workflow' },
        ],
      },
      {
        slug: 'gemini-analysis',
        title: 'Gemini Analysis',
        shortDescription:
          'Optional contextual scanning on POST /demo/scan, availability checks, and synthetic data notice.',
        headings: [
          { id: 'what-gemini-adds', label: 'What Gemini adds' },
          { id: 'checking-availability', label: 'Checking availability & enabling' },
          { id: 'scope-and-privacy', label: 'Endpoint support & data notice' },
        ],
      },
      {
        slug: 'security-policies',
        title: 'Security Policies',
        shortDescription:
          'What callers control per request versus what the backend enforces.',
        headings: [
          { id: 'request-vs-backend', label: 'Request inputs vs. backend rules' },
          { id: 'demo-policy-example', label: 'Demo Mail Assistant policy' },
          { id: 'current-limitations', label: 'Current configuration scope' },
        ],
      },
    ],
  },
  {
    group: 'REFERENCE',
    items: [
      {
        slug: 'api-reference',
        title: 'API Reference',
        shortDescription:
          'Public and authenticated endpoints, request parameters, limits, and error codes.',
        headings: [
          { id: 'openapi-spec', label: 'Base URL & OpenAPI spec' },
          { id: 'public-endpoints', label: 'Public endpoints' },
          { id: 'authenticated-endpoints', label: 'Authenticated endpoints' },
          { id: 'http-errors', label: 'Common HTTP responses' },
        ],
      },
    ],
  },
];

export const ALL_DOC_ITEMS: DocNavItem[] = DOC_GROUPS.flatMap((g) => g.items);

export function isValidDocSlug(value: string): value is DocSlug {
  return ALL_DOC_ITEMS.some((item) => item.slug === value);
}

export function getDocItem(slug: DocSlug): DocNavItem {
  return ALL_DOC_ITEMS.find((item) => item.slug === slug) ?? ALL_DOC_ITEMS[0];
}

export function getDocGroupTitle(slug: DocSlug): string {
  const group = DOC_GROUPS.find((g) => g.items.some((item) => item.slug === slug));
  return group?.group ?? 'GETTING STARTED';
}

export function getAdjacentDocs(slug: DocSlug): {
  prev: DocNavItem | null;
  next: DocNavItem | null;
} {
  const index = ALL_DOC_ITEMS.findIndex((item) => item.slug === slug);
  if (index === -1) {
    return { prev: null, next: ALL_DOC_ITEMS[1] ?? null };
  }
  return {
    prev: index > 0 ? ALL_DOC_ITEMS[index - 1] : null,
    next: index < ALL_DOC_ITEMS.length - 1 ? ALL_DOC_ITEMS[index + 1] : null,
  };
}
