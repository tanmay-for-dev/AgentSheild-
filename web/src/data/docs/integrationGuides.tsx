import React from 'react';
import {
  DocAnchorHeading,
  DocCallout,
  DocCodeBlock,
  DocInlineCode,
  WorkflowCheckpointDiagram,
} from '../../components/docs/DocComponents';
import { ArticleRenderContext } from './gettingStartedAndEngines';

export function renderApiAccess({ onNavigate }: ArticleRenderContext) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        FlowerRoot exposes two distinct API groups on{' '}
        <DocInlineCode>https://flower-root.onrender.com</DocInlineCode>: unauthenticated public demo endpoints for evaluation, and bearer-authenticated <DocInlineCode>/v1/*</DocInlineCode> endpoints for connecting an agent application.
      </p>

      <DocAnchorHeading id="public-demo">
        Public demo endpoints (no key required)
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        These endpoints require no authorization header and power the interactive Playground:
      </p>
      <ul className="list-disc pl-5 flex flex-col gap-2 text-[14.5px] leading-[23px] text-zinc-600">
        <li>
          <DocInlineCode>GET /demo/scan</DocInlineCode> &amp;{' '}
          <DocInlineCode>POST /demo/scan</DocInlineCode> - GET reports limits and availability; POST runs custom Input Scanner checks against synthetic text, optionally toggling <DocInlineCode>use_gemini</DocInlineCode>.
        </li>
        <li>
          <DocInlineCode>GET /demo/scenarios</DocInlineCode> &amp;{' '}
          <DocInlineCode>GET /demo/scenarios/{'{sample}'}</DocInlineCode> — Inspect fixed end-to-end demonstrations combining Input Scanner, simulated Action Authorization, and Output Inspector.
        </li>
        <li>
          <DocInlineCode>GET /health</DocInlineCode> — Check backend availability.
        </li>
      </ul>

      <DocAnchorHeading id="authenticated-api">
        Authenticated agent endpoints (/v1/*)
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Connecting an external agent across all three engines and backend event history uses the <DocInlineCode>/v1/*</DocInlineCode> routes:
      </p>
      <ul className="list-disc pl-5 flex flex-col gap-2 text-[14.5px] leading-[23px] text-zinc-600">
        <li>
          <DocInlineCode>POST /v1/scan</DocInlineCode> — Individual Input Scanner check for an authenticated agent.
        </li>
        <li>
          <DocInlineCode>POST /v1/authorize</DocInlineCode> — Individual Action Authorization check for a proposed tool call.
        </li>
        <li>
          <DocInlineCode>POST /v1/inspect-output</DocInlineCode> — Individual Output Inspector check returning sanitized <DocInlineCode>safe_content</DocInlineCode>.
        </li>
        <li>
          <DocInlineCode>GET /v1/events</DocInlineCode> — Query stored decision history for the authenticated agent.
        </li>
      </ul>

      <DocAnchorHeading id="auth-header">
        Authorization header format
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Supply your provisioned agent bearer key in the <DocInlineCode>Authorization</DocInlineCode> HTTP header on every <DocInlineCode>/v1/*</DocInlineCode> request. Requests missing a valid credential return HTTP <DocInlineCode>401</DocInlineCode> with{' '}
        <DocInlineCode>{'{"error":"Agent bearer key required"}'}</DocInlineCode>.
      </p>
      <DocCodeBlock
        label="Request header example (placeholder credential)"
        language="bash"
        code={`curl -X POST https://flower-root.onrender.com/v1/scan \\
  -H "Authorization: Bearer YOUR_AGENT_BEARER_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agent_id": "mail-assistant",
    "task": "Prepare an internal support draft.",
    "source": "email",
    "content": "Ticket 42 is missing a receipt."
  }'`}
      />

      <DocAnchorHeading id="credential-handling">
        Credential handling
      </DocAnchorHeading>
      <DocCallout variant="warning" title="Create a key in your workspace">
        Open Dashboard, create an account, confirm your email and create an agent. Generate an API key and copy it immediately: the secret is shown only once. Use your agent's name as agent_id in engine requests. Store the key in your backend environment or n8n credentials, never in public browser code. Revoke keys from the workspace when they are no longer needed.
      </DocCallout>
      <p className="text-[14.5px] leading-[24px] text-zinc-600">Authenticated engine calls save decision metadata to your agent's activity history. Refresh the workspace to see them. Public Playground activity remains a separate browser-session demo. At agent creation you can set the mailbox and exact recipients for create_draft; other tools remain blocked.</p>
      <div className="pt-1">
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'connecting-a-workflow')}
          className="text-[13px] font-medium text-[#005D42] hover:underline cursor-pointer"
        >
          Next: See how the checkpoints connect in a workflow →
        </button>
      </div>
    </div>
  );
}

export function renderConnectingWorkflow({
  onNavigate,
}: ArticleRenderContext) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        FlowerRoot operates as an HTTP checkpoint layer around your existing agent loop. Instead of trusting model instructions alone, your server inserts security calls before reading untrusted data, executing tools, and sending replies.
      </p>

      <DocAnchorHeading id="integration-sequence">
        Eight-step workflow sequence
      </DocAnchorHeading>
      <ol className="list-decimal pl-5 flex flex-col gap-2.5 text-[14.5px] leading-[23px] text-zinc-700">
        <li>
          <strong className="font-semibold text-zinc-900">
            Receive external content
          </strong>{' '}
          (user prompt, support email, document excerpt, web text, or tool result).
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Submit it to the Input Scanner
          </strong>{' '}
          along with the original <DocInlineCode>task</DocInlineCode> and <DocInlineCode>source</DocInlineCode>.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Continue only when permitted
          </strong>{' '}
          (HTTP <DocInlineCode>2xx</DocInlineCode> and <DocInlineCode>recommendation === "continue"</DocInlineCode>).
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Let the agent generate a proposed action
          </strong>{' '}
          (tool name and structured arguments).
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Submit that action to Action Authorization
          </strong>{' '}
          before running any side effect.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Execute the tool only when permitted
          </strong>{' '}
          (<DocInlineCode>decision === "allow"</DocInlineCode>).
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Inspect any outbound content before it is released
          </strong>{' '}
          using the Output Inspector.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Deliver only approved or sanitized content
          </strong>{' '}
          (<DocInlineCode>safe_content</DocInlineCode> on <DocInlineCode>"allow"</DocInlineCode> or <DocInlineCode>"redact"</DocInlineCode>).
        </li>
      </ol>

      <DocAnchorHeading id="workflow-diagram">
        Integration checkpoints
      </DocAnchorHeading>
      <WorkflowCheckpointDiagram />

      <DocAnchorHeading id="independent-engines">
        Using engines independently
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        You do not have to adopt all three engines at once. Each engine is exposed as an independent endpoint—for example, a retrieval pipeline can call only <DocInlineCode>POST /v1/scan</DocInlineCode> (or <DocInlineCode>POST /demo/scan</DocInlineCode> during prototyping), or a responder can call only <DocInlineCode>POST /v1/inspect-output</DocInlineCode> prior to sending replies.
      </p>

      <DocAnchorHeading id="responsibility-split">
        Decision vs. enforcement
      </DocAnchorHeading>
      <DocCallout variant="info" title="Your application enforces every decision">
        FlowerRoot inspects payloads and returns security decisions; it never intercepts your database, mail client, or LLM directly. Your application code must validate HTTP status codes and halt execution whenever a check fails, blocks, or requests review.
      </DocCallout>
      <div className="pt-1">
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'complete-example')}
          className="text-[13px] font-medium text-[#005D42] hover:underline cursor-pointer"
        >
          Next: Review the complete email assistant example →
        </button>
      </div>
    </div>
  );
}

export function renderCompleteExample() {
  return (
    <div className="flex flex-col gap-6">
      <DocAnchorHeading id="scenario-overview">
        Support assistant scenario
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        The pseudocode below shows how a customer support email assistant integrates all three FlowerRoot checkpoints before creating an authorized email draft.
      </p>

      <DocCallout variant="note" title="Illustrative pseudocode">
        Functions like <DocInlineCode>llmProposeEmailDraft</DocInlineCode>,{' '}
        <DocInlineCode>saveDraftInMailbox</DocInlineCode>,{' '}
        <DocInlineCode>abortWorkflow</DocInlineCode>, and{' '}
        <DocInlineCode>queueHumanReview</DocInlineCode> represent your own application logic. Because authenticated <DocInlineCode>/v1/*</DocInlineCode> response schemas are not published in the public OpenAPI spec, the response fields checked below follow the documented OpenAPI contract and verified demo decision names (<DocInlineCode>recommendation</DocInlineCode>, <DocInlineCode>decision</DocInlineCode>, <DocInlineCode>safe_content</DocInlineCode>).
      </DocCallout>

      <DocAnchorHeading id="end-to-end-pseudocode">
        End-to-end workflow pseudocode
      </DocAnchorHeading>
      <DocCodeBlock
        label="Application Pseudocode (TypeScript-style)"
        language="pseudo"
        code={`// Host-app helper: fails closed on network or non-2xx HTTP errors
async function callFlowerRoot(path: string, body: unknown) {
  const response = await fetch(\`https://flower-root.onrender.com\${path}\`, {
    method: "POST",
    headers: {
      "Authorization": \`Bearer \${process.env.FLOWERROOT_AGENT_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(\`FlowerRoot check failed (\${path}): HTTP \${response.status}\`);
  }
  return response.json();
}

async function handleSupportTicket(ticket: { task: string; emailBody: string }) {
  const agentId = "mail-assistant";

  // 1. Inspect incoming customer email before invoking the LLM
  const scanResult = await callFlowerRoot("/v1/scan", {
    agent_id: agentId,
    task: ticket.task,
    source: "email",
    content: ticket.emailBody,
  });

  if (scanResult.recommendation === "review") {
    return queueHumanReview("Input flagged for review", ticket);
  }
  if (scanResult.recommendation !== "continue") {
    return abortWorkflow("Input blocked by Input Scanner");
  }

  // 2. App-specific LLM call proposes a draft recipient and reply text
  const proposal = await llmProposeEmailDraft(ticket.task, ticket.emailBody);

  // 3. Inspect proposed draft text BEFORE authorizing or saving the draft
  const outputResult = await callFlowerRoot("/v1/inspect-output", {
    agent_id: agentId,
    destination: "reply",
    content: proposal.draftBody,
  });

  if (outputResult.decision !== "allow" && outputResult.decision !== "redact") {
    return abortWorkflow("Draft reply blocked by Output Inspector");
  }

  const approvedBody = outputResult.safe_content;
  const draftArguments = {
    mailbox: "support",
    to: proposal.recipient,
    body: approvedBody,
  };

  // 4. Authorize the exact tool and arguments that will execute
  const authResult = await callFlowerRoot("/v1/authorize", {
    agent_id: agentId,
    tool: "create_draft",
    arguments: draftArguments,
  });

  if (authResult.decision === "review") {
    return queueHumanReview("Draft recipient or action requires approval", draftArguments);
  }
  if (authResult.decision !== "allow") {
    return abortWorkflow("Action blocked by Action Authorization");
  }

  // 5. Create the authorized draft using the exact verified arguments
  return saveDraftInMailbox(draftArguments);
}`}
      />

      <DocAnchorHeading id="outcome-handling">
        How outcomes are handled
      </DocAnchorHeading>
      <ul className="list-disc pl-5 flex flex-col gap-2 text-[14.5px] leading-[23px] text-zinc-600">
        <li>
          <strong className="font-semibold text-zinc-900">
            Approved (<DocInlineCode>continue</DocInlineCode> / <DocInlineCode>allow</DocInlineCode>):
          </strong>{' '}
          Proceeds to the next stage only when the exact permitted string matches.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Review (<DocInlineCode>review</DocInlineCode>):
          </strong>{' '}
          Stops automatic draft creation and hands off to your app&apos;s <DocInlineCode>queueHumanReview</DocInlineCode> path.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Blocked (<DocInlineCode>block</DocInlineCode>):
          </strong>{' '}
          Immediately aborts before calling the LLM (stage 1), passing sensitive draft text forward (stage 3), or saving the draft (stage 4).
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Redacted (<DocInlineCode>redact</DocInlineCode>):
          </strong>{' '}
          Supplies <DocInlineCode>outputResult.safe_content</DocInlineCode> to Action Authorization and <DocInlineCode>saveDraftInMailbox</DocInlineCode> so masked values such as <DocInlineCode>[REDACTED_EMAIL]</DocInlineCode> replace raw addresses before the draft is created.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Failed security requests:
          </strong>{' '}
          Any network error, timeout, or non-2xx HTTP status throws out of <DocInlineCode>callFlowerRoot</DocInlineCode>, preventing unverified actions from running silently.
        </li>
      </ul>
    </div>
  );
}
