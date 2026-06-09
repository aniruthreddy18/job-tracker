import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Kit } from '../types/Job';

interface Props {
  kit: Kit;
}

const TABS = [
  { key: 'summary' as keyof Kit, label: '📋 Summary' },
  { key: 'questions' as keyof Kit, label: '❓ Questions' },
  { key: 'skills' as keyof Kit, label: '🎯 Skills' },
  { key: 'companyBackground' as keyof Kit, label: '🏢 Company' },
  { key: 'coverLetter' as keyof Kit, label: '✉️ Cover Letter' },
  { key: 'resumeBullets' as keyof Kit, label: '📝 Resume' },
];

export function KitPanel({ kit }: Props) {
  const [activeTab, setActiveTab] = useState<keyof Kit>('summary');
  const [copied, setCopied] = useState(false);

  const content = kit[activeTab] as string | undefined;

  async function handleCopy() {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-col">
      {/* Tab strip */}
      <div className="flex flex-wrap gap-1 mb-4">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-purple-600 text-white'
                : 'bg-[#0f1117] text-slate-400 hover:text-white hover:bg-[#2d3148]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="relative">
        {content ? (
          <>
            <button
              onClick={handleCopy}
              className="absolute top-3 right-3 text-xs text-slate-500 hover:text-slate-300 bg-[#1a1d2e] border border-[#2d3148] rounded px-2 py-1 transition-colors z-10"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>

            <div className="bg-[#0f1117] border border-[#2d3148] rounded-xl p-5 max-h-[460px] overflow-y-auto">
              <div className="prose prose-invert prose-sm max-w-none pr-12
                prose-headings:text-white prose-headings:font-semibold
                prose-h2:text-base prose-h2:mt-4 prose-h2:mb-2 prose-h2:first:mt-0
                prose-h3:text-sm prose-h3:mt-3 prose-h3:mb-1.5 prose-h3:text-indigo-300
                prose-p:text-slate-300 prose-p:leading-relaxed prose-p:my-1.5
                prose-strong:text-white prose-strong:font-semibold
                prose-ul:my-1.5 prose-ul:space-y-1
                prose-ol:my-1.5 prose-ol:space-y-1
                prose-li:text-slate-300 prose-li:leading-relaxed
                prose-code:text-purple-300 prose-code:bg-purple-500/10 prose-code:rounded prose-code:px-1
                prose-hr:border-[#2d3148]">
                <ReactMarkdown>{content}</ReactMarkdown>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-[#0f1117] border border-[#2d3148] rounded-xl p-4 text-slate-500 text-sm italic">
            No content for this section.
          </div>
        )}
      </div>

      {kit.generatedAt && (
        <p className="text-slate-600 text-xs mt-2">
          Generated {new Date(kit.generatedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
