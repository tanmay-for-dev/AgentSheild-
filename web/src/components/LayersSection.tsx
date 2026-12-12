import React from 'react';
import { ShieldCheck, SlidersHorizontal, EyeOff } from 'lucide-react';
import { ScenarioKey } from '../types/security';

interface LayersSectionProps {
  onSelectScenario: (scenario: ScenarioKey) => void;
}

export const LayersSection: React.FC<LayersSectionProps> = ({ onSelectScenario }) => {
  const handleInspectLayer = (scenario: ScenarioKey) => {
    onSelectScenario(scenario);
    const el = document.getElementById('playground');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="how-it-works"
      className="py-24 bg-zinc-50 border-t border-zinc-200 px-6"
    >
      <div className="max-w-6xl mx-auto flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-4">
          <h2 className="text-[28px] md:text-[36px] leading-[1.18] tracking-[-0.025em] font-semibold text-zinc-900 text-balance">
            Three layers of protection.
          </h2>
          <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty">
            FlowerRoot checks incoming content, proposed tool actions, and outbound replies—enforcing clear boundaries at every step.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Card 1 */}
          <article className="h-full flex flex-col justify-between gap-6 p-6 rounded-xl bg-white border border-zinc-200">
            <div className="flex flex-col gap-3">
              <div className="w-9 h-9 rounded-md bg-[#ECFDF5] text-[#065F46] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Input Scanner
              </h3>
              <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
                Inspects incoming emails, documents, and messages for instruction overrides or credential requests before the agent acts.
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-200 flex items-center justify-between gap-2">
              <span className="font-mono text-[12px] text-zinc-600">
                Stage 1 · Input check
              </span>
              <button
                type="button"
                onClick={() => handleInspectLayer('injection')}
                className="font-mono text-[12px] text-[#005D42] hover:underline cursor-pointer"
              >
                Inspect
              </button>
            </div>
          </article>

          {/* Card 2 */}
          <article className="h-full flex flex-col justify-between gap-6 p-6 rounded-xl bg-white border border-zinc-200">
            <div className="flex flex-col gap-3">
              <div className="w-9 h-9 rounded-md bg-[#ECFDF5] text-[#065F46] flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Action Authorization
              </h3>
              <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
                Checks proposed tool calls against configured policies—verifying recipients, permissions, and boundaries before execution.
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-200 flex items-center justify-between gap-2">
              <span className="font-mono text-[12px] text-zinc-600">
                Stage 2 · Tool policy
              </span>
              <button
                type="button"
                onClick={() => handleInspectLayer('tool')}
                className="font-mono text-[12px] text-[#005D42] hover:underline cursor-pointer"
              >
                Inspect
              </button>
            </div>
          </article>

          {/* Card 3 */}
          <article className="h-full flex flex-col justify-between gap-6 p-6 rounded-xl bg-white border border-zinc-200">
            <div className="flex flex-col gap-3">
              <div className="w-9 h-9 rounded-md bg-[#ECFDF5] text-[#065F46] flex items-center justify-center">
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-zinc-900">
                Output Inspector
              </h3>
              <p className="text-[15px] leading-[24px] text-zinc-600 text-pretty">
                Reviews generated replies before delivery and masks or blocks sensitive credentials and private identifiers automatically.
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-200 flex items-center justify-between gap-2">
              <span className="font-mono text-[12px] text-zinc-600">
                Stage 3 · Output check
              </span>
              <button
                type="button"
                onClick={() => handleInspectLayer('dlp')}
                className="font-mono text-[12px] text-[#005D42] hover:underline cursor-pointer"
              >
                Inspect
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
