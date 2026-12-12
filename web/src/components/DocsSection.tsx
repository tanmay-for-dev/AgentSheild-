import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, ArrowRight } from 'lucide-react';
import { RoutePath, SdkLang } from '../types/security';
import { SDK_SNIPPETS } from '../data/securityData';

interface DocsSectionProps {
  onNavigate?: (route: RoutePath) => void;
}

export const DocsSection: React.FC<DocsSectionProps> = ({ onNavigate }) => {
  const [activeLang, setActiveLang] = useState<SdkLang>('ts');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(SDK_SNIPPETS[activeLang]).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const tabs: { key: SdkLang; label: string }[] = [
    { key: 'ts', label: 'TypeScript' },
    { key: 'py', label: 'Python' },
    { key: 'curl', label: 'cURL' },
  ];

  return (
    <section
      id="documentation"
      className="scroll-mt-16 py-24 bg-zinc-50 border-t border-zinc-200 px-6"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 flex flex-col gap-6">
          <h2 className="text-[28px] md:text-[36px] leading-[1.18] tracking-[-0.025em] font-semibold text-zinc-900 text-balance">
            Built for your agent workflow.
          </h2>
          <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty">
            Screen untrusted inputs and check proposed actions with a simple HTTP request before your agent executes tools or sends replies.
          </p>

          <ul className="flex flex-col gap-3 pt-2 border-t border-zinc-200">
            <li className="flex items-center gap-3 pt-3">
              <CheckCircle2 className="w-[18px] h-[18px] text-[#005D42] shrink-0" aria-hidden="true" />
              <span className="text-[15px] leading-[24px] text-zinc-900">
                Screens incoming prompts and external text before your agent acts
              </span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle2 className="w-[18px] h-[18px] text-[#005D42] shrink-0" aria-hidden="true" />
              <span className="text-[15px] leading-[24px] text-zinc-900">
                Checks proposed tool actions against explicit allowlists and rules
              </span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle2 className="w-[18px] h-[18px] text-[#005D42] shrink-0" aria-hidden="true" />
              <span className="text-[15px] leading-[24px] text-zinc-900">
                Inspects and redacts sensitive patterns from outbound replies
              </span>
            </li>
          </ul>

          {onNavigate && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/docs')}
                className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#005D42] hover:underline cursor-pointer"
              >
                <span>Read the full developer documentation</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 min-w-0">
          <div className="rounded-xl border border-zinc-200 bg-zinc-900 text-zinc-50 overflow-hidden">
            {/* Code Block Header */}
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-4">
              <div role="tablist" aria-label="SDK Language" className="inline-flex items-center gap-1">
                {tabs.map((tab) => {
                  const isSelected = activeLang === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveLang(tab.key)}
                      className={`px-2.5 py-1 rounded font-mono text-[12px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-zinc-800 text-zinc-50'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy code snippet"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-zinc-300 hover:text-white border border-zinc-700 text-[11px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Body */}
            <pre className="p-5 overflow-x-auto font-mono text-[13px] leading-[21px] text-zinc-100">
              <code>{SDK_SNIPPETS[activeLang]}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
