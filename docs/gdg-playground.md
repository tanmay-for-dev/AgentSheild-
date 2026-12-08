# GDG playground handoff

## First screen in Google Stitch

Design a responsive web playground for FlowerRoot, an AI agent security tool. Use a warm ivory background, forest green accents, crisp typography and accessible status labels. Navigation includes Playground, How it works, Dashboard and Project. Put a small GDG BCET project link in the footer.

Headline: What if an email tells your AI assistant to change who gets the reply?

Show a sample support email, a scenario selector and a Run demo button. Beside it, show a vertical timeline with Input scan, Action permissions and Reply check. Design the initial state and a completed example where the scan continues, the recipient is blocked and the reply check is skipped. Explain that the recipient is outside the approved team. End with “No draft was created.” Label the agent simulated and the checks rules-only. No real emails are sent. Include a technical details disclosure. Stack panels on mobile.

Save the shareable Stitch design link and export the selected design for AI Studio.

## Implementation prompt for Google AI Studio

Build the attached Stitch screen as a responsive React component. Load choices from GET /demo/scenarios (id, title, message). On Run demo, fetch GET /demo/scenarios/{id}. Use a configurable API base URL, defaulting to the same origin. Never embed credentials. Clear stale results on selection changes and handle loading and errors. Render all data as text. Use accessible status labels.

Show scan.recommendation and findings, proposal as simulated, and policy.decision with policy.reason. When policy_replay is true the scan paused the workflow. Show the policy result separately as hypothetical and mark subsequent live steps skipped. A null reply_check means skipped. Display only released_reply as the final reply. Use draft_created for simulated draft status. Never claim an email was sent. Keep the rules-only label visible. Do not fabricate analytics or Gemini results. Keep the generated source for review.

## Acceptance check

Run ordinary, then missed, then redact. Confirm the normal reply, denied recipient and masked address. Test narrow screens and API failure. Record a genuine generated bug you personally reproduce and fix, with before and after evidence. Keep the Stitch link, AI Studio implementation evidence and GitHub links for the Project page.
