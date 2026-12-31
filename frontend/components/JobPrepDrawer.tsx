import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateJobPrep } from '../api/client.ts';
import type { JobPrepPlan, JobRecommendation } from '../types.ts';
import { formatInr, formatTokens, formatUsd, isSafeUrl } from '../utils/formatters.ts';

interface JobPrepDrawerProps {
  job: JobRecommendation | null;
  conversationId?: string;
  hasResumeContext?: boolean;
  onClose: () => void;
}

export function JobPrepDrawer({
  job,
  conversationId,
  hasResumeContext,
  onClose,
}: JobPrepDrawerProps) {
  const [plan, setPlan] = useState<JobPrepPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  useEffect(() => {
    if (!job) {
      setPlan(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPlan(null);

    generateJobPrep(job, conversationId)
      .then((res) => {
        if (!cancelled) setPlan(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to generate interview prep.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [job, conversationId]);

  if (!job) return null;

  const href = isSafeUrl(job.url) ? job.url : 'https://alumnx.com/jobs';

  const handleCopyCoverNote = async () => {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(plan.coverNote);
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyFullPlan = async () => {
    if (!plan) return;
    const text = [
      `# Prep Kit: ${plan.jobTitle} at ${plan.company}`,
      '',
      '## Tailored Outreach / Cover Note',
      plan.coverNote,
      '',
      '## Interview Questions & Talking Points',
      ...plan.interviewQuestions.map(
        (q, i) => `${i + 1}. **${q.question}** (${q.focus})\n   - ${q.talkingPoint}`
      ),
      '',
      '## 30-Day Skill Gap Action Plan',
      ...plan.actionPlan.map((p) => `- **${p.phase}:** ${p.goal}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex flex-col w-full max-w-[500px] h-full bg-white border-l border-[#e4e7ec] shadow-xl"
        aria-label="Job Prep Toolkit"
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#e4e7ec] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#0d6b5f]">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="text-[11.5px] font-semibold uppercase tracking-wide">
                Interview &amp; Application Prep
              </span>
            </div>
            <h2 className="text-[16px] font-semibold text-[#111827] mt-1 leading-snug">
              {job.title}
            </h2>
            <p className="text-[12.5px] text-[#667085] mt-0.5 truncate">
              {job.company} · {job.location}
              {hasResumeContext ? ' · Personalized from your resume' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prep toolkit"
            className="p-1.5 text-[#667085] hover:text-[#111827] rounded-md cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scroll p-5 space-y-5">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-6 h-6 text-[#0d6b5f] animate-spin mx-auto" />
              <p className="text-[13.5px] font-medium text-[#111827]">
                Crafting your tailored prep kit...
              </p>
              <p className="text-[12.5px] text-[#667085] max-w-[290px] mx-auto">
                Generating an outreach note, 5 targeted interview questions, and a 30-day skill gap plan.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-[13px] text-[#991b1b] space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  generateJobPrep(job, conversationId)
                    .then(setPlan)
                    .catch((e) => setError(e instanceof Error ? e.message : 'Failed to regenerate.'))
                    .finally(() => setLoading(false));
                }}
                className="text-[12px] font-semibold underline cursor-pointer"
              >
                Try again
              </button>
            </div>
          )}

          {plan && (
            <>
              {/* Cover Note / Outreach Message */}
              <section className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[#111827]">
                    Tailored Cover Note / Outreach
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyCoverNote}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0d6b5f] hover:text-[#075e54] cursor-pointer"
                  >
                    {copiedNote ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[13px] text-[#344054] leading-relaxed whitespace-pre-wrap">
                  {plan.coverNote}
                </p>
              </section>

              {/* Interview Questions */}
              {plan.interviewQuestions.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-[13px] font-semibold text-[#111827]">
                    Likely Interview Questions
                  </h3>
                  <div className="space-y-2.5">
                    {plan.interviewQuestions.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-[#e4e7ec] bg-white p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] font-medium text-[#111827] leading-snug">
                            {i + 1}. {item.question}
                          </p>
                        </div>
                        <p className="text-[11px] font-medium text-[#0d6b5f]">
                          Focus: {item.focus}
                        </p>
                        <p className="text-[12.5px] text-[#475467] leading-relaxed">
                          {item.talkingPoint}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 30-Day Skill Gap Plan */}
              {plan.actionPlan.length > 0 && (
                <section className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-[#0d6b5f]" />
                    <h3 className="text-[13px] font-semibold text-[#111827]">
                      30-Day Skill Gap Plan
                    </h3>
                  </div>
                  <div className="divide-y divide-[#eef0f3] rounded-lg border border-[#e4e7ec] bg-[#fafbfc]">
                    {plan.actionPlan.map((step, i) => (
                      <div key={i} className="p-3.5 space-y-0.5">
                        <p className="text-[12px] font-semibold text-[#0d6b5f] font-mono">
                          {step.phase}
                        </p>
                        <p className="text-[12.5px] text-[#344054] leading-relaxed">
                          {step.goal}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Usage footer */}
              <div className="text-[11.5px] text-[#667085] font-mono tabular-nums pt-1">
                {formatTokens(plan.usage.totalTokens)} tokens · {formatUsd(plan.usage.costUsd)} ({formatInr(plan.usage.costUsd)}) · {plan.usage.latencyMs.toLocaleString()} ms
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#e4e7ec] bg-[#fafbfc] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            disabled={!plan}
            onClick={handleCopyFullPlan}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#344054] bg-white border border-[#d0d5dd] hover:border-[#0d6b5f] rounded-md transition-colors cursor-pointer disabled:opacity-45"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-[#15803d]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedAll ? 'Copied Markdown' : 'Copy Full Kit'}
          </button>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-md transition-colors whitespace-nowrap"
          >
            Open Job Posting
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
    </div>
  );
}
