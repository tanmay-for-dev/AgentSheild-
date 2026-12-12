import React from 'react';
import { Code2, KeyRound, ArrowUpRight } from 'lucide-react';

export const ProblemSection: React.FC = () => {
  return (
    <section className="py-24 border-t border-zinc-200 px-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-4">
          <h2 className="text-[28px] md:text-[36px] leading-[1.18] tracking-[-0.025em] font-semibold text-zinc-900 text-balance">
            The problem with trusting AI agents.
          </h2>
          <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty">
            Traditional access controls assume fixed code paths. AI agents process data and instructions together, turning everyday workflows into security risks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-zinc-200">
          <div className="pt-8 pb-6 md:pr-8 md:border-r border-b md:border-b-0 border-zinc-200 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-zinc-900">
              <Code2 className="w-5 h-5 text-[#005D42] shrink-0" aria-hidden="true" />
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Untrusted inputs become instructions
              </h3>
            </div>
            <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
              Hidden instructions inside support tickets, PDFs, or web pages can hijack an agent’s task mid-execution.
            </p>
          </div>

          <div className="pt-8 pb-6 md:px-8 md:border-r border-b md:border-b-0 border-zinc-200 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-zinc-900">
              <KeyRound className="w-5 h-5 text-[#005D42] shrink-0" aria-hidden="true" />
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Over-privileged tool execution
              </h3>
            </div>
            <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
              Agents often hold broad tool access. A single unexpected parameter can email outside recipients or trigger unwanted actions.
            </p>
          </div>

          <div className="pt-8 pb-6 md:pl-8 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-zinc-900">
              <ArrowUpRight className="w-5 h-5 text-[#005D42] shrink-0" aria-hidden="true" />
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Silent data leaks
              </h3>
            </div>
            <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
              Without output checks, agents can accidentally copy personal details, API keys, or internal data into outbound replies.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
