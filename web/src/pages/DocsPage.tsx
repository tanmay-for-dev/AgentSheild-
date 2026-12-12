import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import { DocSlug, RoutePath } from '../types/security';
import {
  DOC_GROUPS,
  getAdjacentDocs,
  getDocGroupTitle,
  getDocItem,
} from '../data/docsNavigation';
import {
  renderActionAuthorization,
  renderInputScanner,
  renderOutputInspector,
  renderQuickstart,
} from '../data/docs/gettingStartedAndEngines';
import {
  renderApiAccess,
  renderCompleteExample,
  renderConnectingWorkflow,
} from '../data/docs/integrationGuides';
import {
  renderApiReference,
  renderGeminiAnalysis,
  renderRequestParameters,
  renderSecurityPolicies,
} from '../data/docs/configAndReference';

interface DocsPageProps {
  activeSlug: DocSlug;
  onNavigate: (route: RoutePath, hash?: string, docSlug?: DocSlug) => void;
}

export const DocsPage: React.FC<DocsPageProps> = ({
  activeSlug,
  onNavigate,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');

  const currentDoc = getDocItem(activeSlug);
  const currentGroup = getDocGroupTitle(activeSlug);
  const { prev, next } = getAdjacentDocs(activeSlug);

  useEffect(() => {
    setMobileNavOpen(false);
    setActiveHeadingId(currentDoc.headings[0]?.id ?? '');
  }, [activeSlug, currentDoc.headings]);

  const handleSelectArticle = (slug: DocSlug) => {
    setMobileNavOpen(false);
    onNavigate('/docs', undefined, slug);
  };

  const handleAnchorClick = (headingId: string) => {
    setActiveHeadingId(headingId);
    const targetUrl = `${window.location.pathname}#${headingId}`;
    window.history.replaceState({}, '', targetUrl);
    const el = document.getElementById(headingId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const renderArticleContent = () => {
    const ctx = { onNavigate };
    switch (activeSlug) {
      case 'quickstart':
        return renderQuickstart(ctx);
      case 'input-scanner':
        return renderInputScanner(ctx);
      case 'action-authorization':
        return renderActionAuthorization(ctx);
      case 'output-inspector':
        return renderOutputInspector(ctx);
      case 'api-access':
        return renderApiAccess(ctx);
      case 'connecting-a-workflow':
        return renderConnectingWorkflow(ctx);
      case 'complete-example':
        return renderCompleteExample();
      case 'request-parameters':
        return renderRequestParameters();
      case 'gemini-analysis':
        return renderGeminiAnalysis();
      case 'security-policies':
        return renderSecurityPolicies();
      case 'api-reference':
        return renderApiReference();
    }
  };

  const renderSidebarNav = () => (
    <nav aria-label="Documentation sections" className="flex flex-col gap-6">
      {DOC_GROUPS.map((group) => (
        <div key={group.group} className="flex flex-col gap-1.5">
          <span className="px-2.5 text-[11px] font-semibold tracking-wider text-zinc-500">
            {group.group}
          </span>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const isSelected = item.slug === activeSlug;
              return (
                <li key={item.slug}>
                  <a
                    href={`/docs/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectArticle(item.slug);
                    }}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`block px-2.5 py-1.5 rounded-md text-[13.5px] leading-[20px] transition-colors ${
                      isSelected
                        ? 'bg-[#ECFDF5]/70 text-[#065F46] font-medium border-l-2 border-[#005D42] rounded-l-none'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                    }`}
                  >
                    {item.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10">
      {/* Mobile Documentation Drawer Toggle */}
      <div className="lg:hidden mb-6">
        <button
          type="button"
          onClick={() => setMobileNavOpen((open) => !open)}
          aria-expanded={mobileNavOpen}
          aria-controls="mobile-docs-nav"
          className="w-full px-4 py-3 rounded-xl border border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#005D42] shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex flex-col">
              <span className="font-mono text-[10.5px] text-zinc-500">
                {currentGroup}
              </span>
              <span className="text-[14px] font-medium text-zinc-900 truncate">
                {currentDoc.title}
              </span>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform ${
              mobileNavOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {mobileNavOpen && (
          <div
            id="mobile-docs-nav"
            className="mt-2 p-4 rounded-xl border border-zinc-200 bg-white"
          >
            {renderSidebarNav()}
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        {/* Desktop Persistent Left Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          {renderSidebarNav()}
        </aside>

        {/* Main Readable Documentation Content */}
        <article className="w-full lg:flex-1 min-w-0 max-w-3xl flex flex-col gap-8">
          <header className="pb-6 border-b border-zinc-200 flex flex-col gap-2.5">
            <span className="font-mono text-[11.5px] font-medium text-[#005D42]">
              {currentGroup}
            </span>
            <h1 className="text-[28px] md:text-[36px] leading-[1.18] tracking-[-0.025em] font-semibold text-zinc-900">
              {currentDoc.title}
            </h1>
            <p className="text-[15.5px] leading-[24px] text-zinc-600 text-pretty">
              {currentDoc.shortDescription}
            </p>
          </header>

          <div>{renderArticleContent()}</div>

          {/* Previous / Next Article Navigation */}
          <nav
            aria-label="Article pagination"
            className="mt-4 pt-6 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {prev ? (
              <a
                href={`/docs/${prev.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectArticle(prev.slug);
                }}
                className="p-4 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors flex flex-col gap-1"
              >
                <span className="inline-flex items-center gap-1.5 text-[12px] text-zinc-500">
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </span>
                <span className="text-[14px] font-semibold text-zinc-900">
                  {prev.title}
                </span>
              </a>
            ) : (
              <div />
            )}

            {next ? (
              <a
                href={`/docs/${next.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectArticle(next.slug);
                }}
                className="p-4 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors flex flex-col items-end text-right gap-1"
              >
                <span className="inline-flex items-center gap-1.5 text-[12px] text-zinc-500">
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="text-[14px] font-semibold text-zinc-900">
                  {next.title}
                </span>
              </a>
            ) : (
              <div />
            )}
          </nav>
        </article>

        {/* Compact Right-Side On-This-Page Navigation */}
        {currentDoc.headings.length > 0 && (
          <aside className="hidden xl:block w-52 shrink-0 sticky top-24">
            <nav
              aria-label="On this page"
              className="flex flex-col gap-2 border-l border-zinc-200 pl-4"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                On this page
              </span>
              <ul className="flex flex-col gap-1.5">
                {currentDoc.headings.map((h) => {
                  const isActive = activeHeadingId === h.id;
                  return (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleAnchorClick(h.id);
                        }}
                        className={`block text-[12.5px] leading-[18px] transition-colors ${
                          isActive
                            ? 'text-[#005D42] font-medium'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {h.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        )}
      </div>
    </div>
  );
};
