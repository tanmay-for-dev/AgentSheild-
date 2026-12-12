import React from 'react';
import { FlowerRootLogo } from './Navbar';
import { RoutePath } from '../types/security';
import { OFFICIAL_GITHUB_REPO_URL } from '../config/projectResources';

interface FooterProps {
  onNavigate: (route: RoutePath, hash?: string) => void;
  showCta?: boolean;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  showCta = false,
}) => {
  return (
    <>
      {showCta && (
        <section id="about" className="py-24 border-t border-zinc-200 px-6">
          <div className="max-w-6xl mx-auto flex flex-col items-start md:items-center md:text-center gap-6">
            <h2 className="text-[28px] md:text-[36px] leading-[1.18] tracking-[-0.025em] font-semibold text-zinc-900 text-balance max-w-2xl">
              Guardrails for every step of an agent workflow.
            </h2>
            <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty max-w-xl">
              Test prompt injection detection, action authorization, and output redaction live in the interactive playground.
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
                onClick={() => onNavigate('/docs')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-white text-zinc-900 border border-zinc-200 text-[14px] font-medium hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005D42] transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Read Documentation
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200 bg-white py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <FlowerRootLogo size={20} />
            <span className="text-[13px] text-zinc-600">
              FlowerRoot · Security for AI Agents
            </span>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('/how-it-works')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/playground')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              Playground
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/docs')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              About
            </button>
            <a
              href={OFFICIAL_GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-zinc-600 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            >
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
};
