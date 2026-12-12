import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { RoutePath } from '../types/security';
import { PROJECT_RESOURCES } from '../config/projectResources';

interface AboutPageProps {
  onNavigate: (route: RoutePath, hash?: string) => void;
}

const TECH_STACK = [
  {
    name: 'Google Stitch',
    role: 'Interface design',
  },
  {
    name: 'Google AI Studio',
    role: 'Frontend development',
  },
  {
    name: 'Google Gemini',
    role: 'Contextual threat analysis',
  },
  {
    name: 'React and TypeScript',
    role: 'User interface',
  },
  {
    name: 'FastAPI',
    role: 'Security backend',
  },
  {
    name: 'Supabase PostgreSQL',
    role: 'Backend audit storage',
  },
  {
    name: 'Render',
    role: 'Backend hosting',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const activeResources = PROJECT_RESOURCES.filter(
    (item) => item.url.trim().length > 0
  );

  return (
    <>
      {/* Page Intro Header */}
      <section className="pt-14 pb-12 border-b border-zinc-200 px-6">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <span className="font-mono text-[12px] text-[#005D42]">
            About Project
          </span>
          <h1 className="text-[32px] md:text-[48px] leading-[1.12] tracking-[-0.03em] font-semibold text-zinc-900 text-balance">
            About FlowerRoot
          </h1>
          <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty max-w-2xl">
            A layered security inspection project built to help protect AI agent workflows from prompt injection, unauthorized actions, and accidental data leaks.
          </p>
        </div>
      </section>

      {/* Main Editorial Content */}
      <article className="max-w-4xl mx-auto px-6 py-14 flex flex-col gap-12">
        {/* 1. About FlowerRoot */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            About FlowerRoot
          </h2>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            FlowerRoot is an application-layer security check designed for AI agents. Because language models process developer instructions and untrusted external text within the same context, hidden commands embedded inside emails, documents, or support tickets can hijack how an agent behaves—a vulnerability known as prompt injection.
          </p>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            FlowerRoot introduces explicit inspection points around an agent workflow so untrusted inputs, proposed tool calls, and generated replies are checked independently before side effects occur.
          </p>
        </section>

        <hr className="border-zinc-200" />

        {/* 2. Why I Built This */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Why I Built This
          </h2>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            As AI agents become more capable and gain access to real tools—reading support queues, drafting emails, and calling APIs—they routinely process information written by third parties. Stronger system prompts alone are not a reliable defense because natural-language instructions can be overridden by clever phrasing in incoming data.
          </p>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            I built FlowerRoot to demonstrate how independent, code-enforced checks outside the model can catch threats that slip past prompt instructions and keep tool execution within clear boundaries.
          </p>
        </section>

        <hr className="border-zinc-200" />

        {/* 3. Engineering Approach */}
        <section className="flex flex-col gap-4">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Engineering Approach
          </h2>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            Rather than relying on a single filter, FlowerRoot separates inspection into three checkpoints across the lifecycle of an agent task:
          </p>
          <ol className="flex flex-col gap-3 pl-5 list-decimal text-[15px] leading-[24px] text-zinc-600">
            <li>
              <strong className="font-semibold text-zinc-900">
                Input Scanner:
              </strong>{' '}
              Screens incoming tasks and untrusted external content for prompt injection and credential requests before the agent acts.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Action Authorization:
              </strong>{' '}
              Evaluates proposed tool calls and arguments against explicit policies and recipient allowlists before execution.
            </li>
            <li>
              <strong className="font-semibold text-zinc-900">
                Output Inspector:
              </strong>{' '}
              Reviews generated replies prior to delivery and masks or blocks sensitive patterns before data leaves the workflow.
            </li>
          </ol>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('/how-it-works')}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#005D42] hover:underline cursor-pointer"
            >
              <span>Read the detailed How It Works guide</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <hr className="border-zinc-200" />

        {/* 4. Technology Stack */}
        <section className="flex flex-col gap-4">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Technology Stack
          </h2>
          <dl className="divide-y divide-zinc-200 border-y border-zinc-200">
            {TECH_STACK.map((item) => (
              <div
                key={item.name}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
              >
                <dt className="text-[14px] font-medium text-zinc-900">
                  {item.name}
                </dt>
                <dd className="text-[14px] text-zinc-600">{item.role}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[13px] leading-[20px] text-zinc-500">
            Note: Public Playground and Dashboard history is session-based and stored in the active browser tab so anyone can test scenarios without signing in, while authenticated backend audit storage in Supabase PostgreSQL is a separate backend capability.
          </p>
        </section>

        <hr className="border-zinc-200" />

        {/* 5. Development Journey */}
        <section className="flex flex-col gap-4">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Development Journey
          </h2>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            FlowerRoot began with designing a clean, readable interface system in Google Stitch focused on making security decisions transparent rather than opaque. From those designs, the React and TypeScript web application was built in Google AI Studio alongside a FastAPI security backend deployed on Render.
          </p>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            After establishing the core rules engine and API endpoints, the Guided Scenarios and Custom Testing flows were connected directly to the live backend, followed by iterative testing and refinement across the Playground, session-based Dashboard, and landing page demonstration.
          </p>

          <div className="p-4 rounded-md bg-zinc-50 border border-zinc-200 flex flex-col gap-1.5">
            <span className="font-mono text-[11px] font-medium text-[#005D42]">
              Engineering Note · Fail-Closed Integration Improvement
            </span>
            <p className="text-[13px] leading-[21px] text-zinc-600 text-pretty">
              The original developer integration examples only stopped execution on explicit{' '}
              <code className="font-mono text-[12px] text-zinc-900">block</code>{' '}
              decisions, which allowed{' '}
              <code className="font-mono text-[12px] text-zinc-900">review</code>{' '}
              responses to pass through and left some API errors unhandled. The TypeScript and Python examples were manually updated to check HTTP response status and require an explicit{' '}
              <code className="font-mono text-[12px] text-zinc-900">continue</code>{' '}
              recommendation before proceeding.
            </p>
          </div>
        </section>

        <hr className="border-zinc-200" />

        {/* 6. Project Resources */}
        <section className="flex flex-col gap-4">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Project Resources
          </h2>
          {activeResources.length > 0 ? (
            <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
              {activeResources.map((resource) => (
                <li
                  key={resource.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-medium text-zinc-900">
                      {resource.label}
                    </span>
                    <span className="text-[13px] text-zinc-500">
                      {resource.description}
                    </span>
                  </div>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#005D42] hover:underline whitespace-nowrap"
                  >
                    <span>Open link</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-zinc-500">
              Project resource links will be published here once added.
            </p>
          )}
        </section>

        <hr className="border-zinc-200" />

        {/* 7. Limitations and Future Development */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Limitations and Future Development
          </h2>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            In its current public MVP state, FlowerRoot focuses on text-based prompt injection checks, simulated Mail Assistant tool authorization, and pattern-based output inspection. Custom Testing currently evaluates the Input Scanner stage only, and the public dashboard maintains decision metadata per browser session rather than persisting user accounts.
          </p>
          <p className="text-[15px] leading-[25px] text-zinc-600 text-pretty">
            Future work includes integrating additional agent tools and frameworks, surfacing persistent multi-session audit history from Supabase PostgreSQL in the dashboard, and expanding evaluation coverage across multi-step agent workflows.
          </p>
        </section>

        <hr className="border-zinc-200" />

        {/* 8. Project Attribution */}
        <section className="flex flex-col gap-2 pb-4">
          <h2 className="text-[22px] leading-[30px] tracking-[-0.015em] font-semibold text-zinc-900">
            Project Attribution
          </h2>
          <div className="text-[15px] leading-[24px] text-zinc-700 flex flex-col gap-3 pt-1">
            <div>
              <p className="font-medium text-zinc-900">
                Built by Tanmay Mukherjee
              </p>
              <p className="text-zinc-600">
                B.Tech Computer Science and Engineering
              </p>
              <p className="text-zinc-600">BCET Durgapur</p>
            </div>
            <p className="text-[14px] text-zinc-600">
              Developed for the GDG On Campus BCET Build with Google AI Studio Hackathon.
            </p>
          </div>
        </section>
      </article>
    </>
  );
};
