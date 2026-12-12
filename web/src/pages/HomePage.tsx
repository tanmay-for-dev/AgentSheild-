import React, { useState } from 'react';
import { DashboardPreview } from '../components/DashboardPreview';
import { ProblemSection } from '../components/ProblemSection';
import { LayersSection } from '../components/LayersSection';
import { PlaygroundSection } from '../components/PlaygroundSection';
import { DocsSection } from '../components/DocsSection';
import { RoutePath, ScenarioKey } from '../types/security';

interface HomePageProps {
  onNavigate: (route: RoutePath, hash?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
}) => {
  const [activeScenario, setActiveScenario] = useState<ScenarioKey>('injection');

  return (
    <>
      {/* Hero Section */}
      <section className="pt-20 pb-16 md:pt-28 md:pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl flex flex-col gap-6">
            <p className="font-mono text-[12px] text-zinc-600">
              Input, Action &amp; Output Guardrails
            </p>

            <h1 className="text-[36px] md:text-[56px] leading-[1.1] tracking-[-0.03em] font-semibold text-zinc-900 text-balance">
              Security for AI agents.
            </h1>

            <p className="text-[18px] leading-[28px] tracking-[-0.005em] text-zinc-600 text-pretty max-w-2xl">
              Detect prompt injection, control agent actions and prevent sensitive data from leaving your AI workflows.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/playground')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#005D42] text-white text-[14px] font-medium hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Try Playground
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/how-it-works')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-white text-zinc-900 border border-zinc-200 text-[14px] font-medium hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                How It Works
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Security Demonstration */}
      <DashboardPreview onNavigate={onNavigate} />

      {/* Problem Section */}
      <ProblemSection />

      {/* Three Layers of Protection */}
      <LayersSection onSelectScenario={setActiveScenario} />

      {/* Interactive Workflow Visualization */}
      <PlaygroundSection
        activeScenario={activeScenario}
        onSelectScenario={setActiveScenario}
        onNavigate={onNavigate}
      />

      {/* Developer Integration with API Code Example */}
      <DocsSection onNavigate={onNavigate} />
    </>
  );
};
