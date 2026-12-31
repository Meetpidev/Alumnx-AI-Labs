import { ArrowRight, BookOpen, Search, Sparkles } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { searchKnowledgeBase } from '../api/client.ts';
import type { HybridSearchResponse, KnowledgeBaseSection } from '../types.ts';
import { formatUsd } from '../utils/formatters.ts';

interface KnowledgeBaseViewProps {
  sections: KnowledgeBaseSection[];
  totalChunks: number;
  loading: boolean;
  onAskQuestion: (question: string) => void;
}

export function KnowledgeBaseView({
  sections,
  totalChunks,
  loading,
  onAskQuestion,
}: KnowledgeBaseViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const [ragQuery, setRagQuery] = useState('');
  const [ragLoading, setRagLoading] = useState(false);
  const [ragError, setRagError] = useState<string | null>(null);
  const [ragResult, setRagResult] = useState<HybridSearchResponse | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(sections.map((s) => s.category));
    return ['All', ...Array.from(set)];
  }, [sections]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections.filter((s) => {
      if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [sections, query, selectedCategory]);

  const handleRunRagTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ragQuery.trim();
    if (trimmed.length < 2 || ragLoading) return;
    setRagLoading(true);
    setRagError(null);
    try {
      const res = await searchKnowledgeBase(trimmed, 4);
      setRagResult(res);
    } catch (err) {
      setRagError(err instanceof Error ? err.message : 'Unable to run retrieval test.');
    } finally {
      setRagLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto subtle-scroll bg-[#f6f7f9] border-t border-[#e4e7ec]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-[#111827]">
            Knowledge Base
          </h1>
          <p className="text-[14px] text-[#667085] max-w-[700px]">
            Every factual answer from the assistant is grounded in the official Alumnx AI Labs Company &amp; Program Overview and AI FDE Talent Hunt Participant Guide ({totalChunks} indexed heading-path chunks).
          </p>
        </div>

        {/* Interactive Hybrid RAG Retrieval Tester */}
        <section className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[#111827]">
                <Sparkles className="w-4 h-4 text-[#0d6b5f]" />
                <h2 className="text-[15px] font-semibold">Test Hybrid Retrieval</h2>
              </div>
              <p className="text-[12.5px] text-[#667085]">
                Inspect the exact top 4 chunks retrieved by <code className="font-mono text-[11.5px]">gemini-embedding-2</code> vector cosine similarity (65%) + keyword score (35%).
              </p>
            </div>
            {ragResult && (
              <span className="text-[12px] text-[#667085] font-mono tabular-nums whitespace-nowrap">
                {ragResult.mode === 'hybrid_vector_keyword' ? 'Hybrid vector + keyword' : 'Keyword fallback'}
                {ragResult.embeddingUsage ? ` · ${ragResult.embeddingUsage.latencyMs}ms · ${formatUsd(ragResult.embeddingUsage.costUsd)}` : ''}
              </span>
            )}
          </div>

          <form onSubmit={handleRunRagTest} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#98a2b3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder='Try "What is the fee with placement support?" or "Week 6 MCP project"'
                className="w-full pl-9 pr-3 py-2 text-[13px] bg-[#fafbfc] border border-[#e4e7ec] rounded-lg text-[#111827] placeholder:text-[#98a2b3] focus:outline-none focus:border-[#0d6b5f]"
              />
            </div>
            <button
              type="submit"
              disabled={ragLoading || ragQuery.trim().length < 2}
              className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
            >
              {ragLoading ? 'Searching...' : 'Retrieve Top 4'}
            </button>
          </form>

          {ragError && (
            <p className="text-[12.5px] text-[#b91c1c]">{ragError}</p>
          )}

          {ragResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {ragResult.chunks.map((chunk, idx) => (
                <article
                  key={chunk.id}
                  className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11.5px] text-[#667085] truncate">
                        #{idx + 1} · {chunk.headingPath}
                      </p>
                      <h3 className="text-[13.5px] font-semibold text-[#111827]">
                        {chunk.title}
                      </h3>
                    </div>
                    <span className="font-mono tabular-nums text-[12px] font-semibold text-[#0d6b5f] whitespace-nowrap shrink-0">
                      {chunk.score.toFixed(3)}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#667085] font-mono tabular-nums">
                    Vector {chunk.vectorScore.toFixed(3)} · Keyword {chunk.keywordScore.toFixed(3)}
                  </p>
                  <p className="text-[12.5px] text-[#344054] line-clamp-4 leading-relaxed whitespace-pre-line">
                    {chunk.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#e4e7ec] rounded-lg w-fit max-w-full overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#0d6b5f] text-white'
                    : 'text-[#475467] hover:text-[#111827]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-[280px]">
            <Search className="w-4 h-4 text-[#98a2b3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter sections..."
              className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-[#e4e7ec] rounded-lg text-[#111827] placeholder:text-[#98a2b3] focus:outline-none focus:border-[#0d6b5f]"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-white border border-[#e4e7ec] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 text-center space-y-1">
            <BookOpen className="w-6 h-6 text-[#98a2b3] mx-auto" />
            <p className="text-[14px] font-medium text-[#344054]">No matching sections found</p>
            <p className="text-[12.5px] text-[#667085]">Try clearing your search or category filter.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((section) => (
              <article
                key={section.id}
                className="bg-white border border-[#e4e7ec] rounded-xl p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-[12px] text-[#667085]">{section.category}</p>
                    <h2 className="text-[18px] font-semibold text-[#111827]">{section.title}</h2>
                    <p className="text-[13.5px] text-[#475467]">{section.summary}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#eef0f3] text-[13.5px] text-[#344054] leading-relaxed whitespace-pre-line">
                  {section.content}
                </div>

                {section.sampleQuestions.length > 0 && (
                  <div className="pt-3 border-t border-[#eef0f3] flex flex-wrap gap-2">
                    {section.sampleQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onAskQuestion(q)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#0d6b5f] bg-[#eef4f3] hover:bg-[#dfecea] rounded-md transition-colors cursor-pointer"
                      >
                        <span>Ask: {q}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
