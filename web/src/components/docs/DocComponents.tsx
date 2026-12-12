import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Hash,
  Info,
  Lock,
  Unlock,
} from 'lucide-react';
import { DocCodeTab, DocParamRow } from '../../types/docs';

export const DocInlineCode: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <code className="px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-200/80 font-mono text-[12.5px] text-zinc-900 break-words">
    {children}
  </code>
);

export const DocAnchorHeading: React.FC<{
  id: string;
  children: React.ReactNode;
}> = ({ id, children }) => (
  <h2
    id={id}
    className="group scroll-mt-24 text-[21px] leading-[29px] tracking-[-0.015em] font-semibold text-zinc-900 flex items-center gap-2 pt-2"
  >
    <span>{children}</span>
    <a
      href={`#${id}`}
      aria-label={`Link to ${typeof children === 'string' ? children : id}`}
      className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-zinc-400 hover:text-[#005D42] transition-opacity"
    >
      <Hash className="w-4 h-4" aria-hidden="true" />
    </a>
  </h2>
);

export const DocSubHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h3 className="text-[16px] leading-[24px] font-semibold text-zinc-900">
    {children}
  </h3>
);

export const DocCallout: React.FC<{
  variant?: 'info' | 'note' | 'warning';
  title?: string;
  children: React.ReactNode;
}> = ({ variant = 'info', title, children }) => {
  const styles =
    variant === 'warning'
      ? 'bg-[#FEF3C7]/45 border-[#D97706] text-zinc-800'
      : variant === 'note'
      ? 'bg-zinc-50 border-zinc-400 text-zinc-700'
      : 'bg-[#ECFDF5]/60 border-[#005D42] text-zinc-800';

  const Icon = variant === 'warning' ? AlertTriangle : Info;
  const iconColor =
    variant === 'warning'
      ? 'text-[#B45309]'
      : variant === 'note'
      ? 'text-zinc-500'
      : 'text-[#005D42]';

  return (
    <div
      className={`rounded-r-lg border-l-2 border border-zinc-200/80 px-4 py-3 text-[13.5px] leading-[21px] flex items-start gap-3 ${styles}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 flex flex-col gap-1">
        {title && (
          <span className="font-semibold text-zinc-900 text-[13px]">
            {title}
          </span>
        )}
        <div className="text-pretty">{children}</div>
      </div>
    </div>
  );
};

export const DocParamTable: React.FC<{
  rows: DocParamRow[];
  firstColLabel?: string;
}> = ({ rows, firstColLabel = 'Parameter' }) => (
  <div className="w-full overflow-x-auto rounded-xl border border-zinc-200 bg-white">
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="border-b border-zinc-200 bg-zinc-50">
          <th
            scope="col"
            className="py-2.5 px-4 text-[12px] font-medium text-zinc-600 whitespace-nowrap"
          >
            {firstColLabel}
          </th>
          <th
            scope="col"
            className="py-2.5 px-4 text-[12px] font-medium text-zinc-600 whitespace-nowrap"
          >
            Type
          </th>
          <th
            scope="col"
            className="py-2.5 px-4 text-[12px] font-medium text-zinc-600 whitespace-nowrap"
          >
            Required
          </th>
          <th
            scope="col"
            className="py-2.5 px-4 text-[12px] font-medium text-zinc-600"
          >
            Description
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-200 text-[13px] leading-[20px]">
        {rows.map((row) => (
          <tr key={row.name} className="align-top">
            <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-zinc-900 whitespace-nowrap">
              {row.name}
            </td>
            <td className="py-2.5 px-4 font-mono text-[12px] text-[#005D42] whitespace-nowrap">
              {row.type}
            </td>
            <td className="py-2.5 px-4 text-[12px] whitespace-nowrap">
              {row.required ? (
                <span className="font-medium text-zinc-900">Required</span>
              ) : (
                <span className="text-zinc-500">Optional</span>
              )}
            </td>
            <td className="py-2.5 px-4 text-zinc-600">{row.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

function tokenizeLine(
  line: string,
  language: DocCodeTab['language']
): React.ReactNode[] {
  if (!line) return [' '];

  const trimmed = line.trimStart();
  if (
    (language === 'ts' || language === 'pseudo') &&
    trimmed.startsWith('//')
  ) {
    return [
      <span key="cmt" className="text-zinc-400 italic">
        {line}
      </span>,
    ];
  }
  if ((language === 'py' || language === 'bash') && trimmed.startsWith('#')) {
    return [
      <span key="cmt" className="text-zinc-400 italic">
        {line}
      </span>,
    ];
  }

  // Highlight strings, JSON keys, keywords, booleans/numbers safely as React spans
  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|await|async|function|return|if|else|throw|new|import|from|try|catch|def|raise|for|in|not|and|or|true|false|null|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    const afterMatch = line.slice(match.index + token.length);

    if (
      (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) &&
      language === 'json' &&
      /^\s*:/.test(afterMatch)
    ) {
      nodes.push(
        <span key={keyIdx++} className="text-sky-300">
          {token}
        </span>
      );
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`')
    ) {
      nodes.push(
        <span key={keyIdx++} className="text-emerald-300">
          {token}
        </span>
      );
    } else if (
      /^(true|false|null|True|False|None|\d+(?:\.\d+)?)$/.test(token)
    ) {
      nodes.push(
        <span key={keyIdx++} className="text-amber-300">
          {token}
        </span>
      );
    } else {
      nodes.push(
        <span key={keyIdx++} className="text-violet-300 font-medium">
          {token}
        </span>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

export const DocCodeBlock: React.FC<{
  tabs?: DocCodeTab[];
  code?: string;
  language?: DocCodeTab['language'];
  label?: string;
}> = ({ tabs, code = '', language = 'json', label }) => {
  const [activeKey, setActiveKey] = useState<string>(tabs?.[0]?.key ?? 'single');
  const [copied, setCopied] = useState(false);

  const activeTab = tabs
    ? tabs.find((t) => t.key === activeKey) ?? tabs[0]
    : null;
  const displayedCode = activeTab ? activeTab.code : code;
  const displayedLang = activeTab ? activeTab.language : language;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(displayedCode).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const lines = displayedCode.split('\n');

  return (
    <div className="w-full min-w-0 rounded-xl border border-zinc-200 bg-zinc-900 text-zinc-50 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between gap-4">
        {tabs && tabs.length > 0 ? (
          <div
            role="tablist"
            aria-label="Code language"
            className="inline-flex items-center gap-1 overflow-x-auto"
          >
            {tabs.map((tab) => {
              const isSelected = tab.key === (activeTab?.key ?? '');
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveKey(tab.key)}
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
        ) : (
          <span className="font-mono text-[12px] text-zinc-400 truncate">
            {label ?? displayedLang.toUpperCase()}
          </span>
        )}

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-zinc-300 hover:text-white border border-zinc-700 text-[11px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      <pre className="p-4 overflow-x-auto font-mono text-[12.5px] leading-[20px] text-zinc-100">
        <code>
          {lines.map((line, idx) => (
            <span key={idx} className="block">
              {tokenizeLine(line, displayedLang)}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
};

export const WorkflowCheckpointDiagram: React.FC = () => {
  const steps = [
    {
      stage: '1. Input arrives',
      actor: 'Host App',
      check: 'POST /v1/scan',
      gate: 'Continue only on "continue"',
    },
    {
      stage: '2. Action planned',
      actor: 'LLM / Agent',
      check: 'POST /v1/authorize',
      gate: 'Run tool only on "allow"',
    },
    {
      stage: '3. Reply drafted',
      actor: 'Host App',
      check: 'POST /v1/inspect-output',
      gate: 'Send safe_content on "allow" or "redact"',
    },
  ];

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-zinc-500">
          Integration Checkpoints
        </span>
        <span className="font-mono text-[11px] text-[#005D42]">
          Fail-closed app enforcement
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
        {steps.map((s, idx) => (
          <div key={s.stage} className="flex items-stretch gap-2">
            <div className="flex-1 rounded-lg bg-white border border-zinc-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-zinc-900">
                  {s.stage}
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {s.actor}
                </span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#ECFDF5] border border-[#005D42]/30 font-mono text-[11.5px] text-[#065F46]">
                {s.check}
              </div>
              <span className="text-[12px] leading-[18px] text-zinc-600">
                {s.gate}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className="hidden md:flex items-center justify-center text-zinc-400">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ApiEndpointBlock: React.FC<{
  id: string;
  method: 'GET' | 'POST';
  path: string;
  purpose: string;
  auth: 'Public' | 'Bearer Key Required';
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({
  id,
  method,
  path,
  purpose,
  auth,
  defaultOpen = false,
  children,
}) => {
  const methodStyle =
    method === 'POST'
      ? 'bg-[#ECFDF5] text-[#065F46] border-[#005D42]/25'
      : 'bg-zinc-100 text-zinc-800 border-zinc-200';

  return (
    <details
      id={id}
      open={defaultOpen}
      className="scroll-mt-24 rounded-xl border border-zinc-200 bg-white overflow-hidden group"
    >
      <summary className="px-4 py-3.5 bg-zinc-50/70 hover:bg-zinc-50 cursor-pointer list-none flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex flex-wrap items-center gap-2.5">
          <span
            className={`px-2 py-0.5 rounded border font-mono text-[11px] font-semibold shrink-0 ${methodStyle}`}
          >
            {method}
          </span>
          <code className="font-mono text-[13.5px] font-semibold text-zinc-900 break-all">
            {path}
          </code>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1 text-[11.5px] text-zinc-600">
            {auth === 'Public' ? (
              <Unlock className="w-3.5 h-3.5 text-[#005D42]" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
            )}
            <span>{auth}</span>
          </span>
          <ChevronDown
            className="w-4 h-4 text-zinc-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </div>
      </summary>

      <div className="px-4 py-4 border-t border-zinc-200 flex flex-col gap-4">
        <p className="text-[14px] leading-[22px] text-zinc-700">{purpose}</p>
        {children}
      </div>
    </details>
  );
};
