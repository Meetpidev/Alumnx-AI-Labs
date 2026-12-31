import { Check, ChevronDown, ChevronUp, Copy, Frown, Meh, Smile, Volume2, VolumeX } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { ChatMessage, SentimentLabel } from '../types.ts';
import { formatInr, formatTokens, formatUsd } from '../utils/formatters.ts';

interface MessageFooterMetaProps {
  message: ChatMessage;
  onFeedback: (messageId: string, sentiment: SentimentLabel, comment?: string) => void;
  submittingFeedback: boolean;
}

const FEEDBACK_OPTIONS: Array<{
  label: SentimentLabel;
  icon: typeof Smile;
  activeClass: string;
}> = [
  {
    label: 'Happy',
    icon: Smile,
    activeClass: 'bg-[#ecfdf3] text-[#15803d] border-[#86efac]',
  },
  {
    label: 'Neutral',
    icon: Meh,
    activeClass: 'bg-[#fffbeb] text-[#b45309] border-[#fcd34d]',
  },
  {
    label: 'Not happy',
    icon: Frown,
    activeClass: 'bg-[#fef2f2] text-[#b91c1c] border-[#fca5a5]',
  },
];

export function MessageFooterMeta({
  message,
  onFeedback,
  submittingFeedback,
}: MessageFooterMetaProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState(message.feedback?.comment || '');

  const ttsSupported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';

  useEffect(() => {
    return () => {
      if (speaking && typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speaking]);

  const handleToggleSpeak = () => {
    if (!ttsSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const plain = message.content
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[#*_`>~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const utterance = new SpeechSynthesisUtterance(plain);
      utterance.rate = 1.02;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
    }
  };

  const usage = message.usage;
  const aiSentiment = message.aiSentiment;
  const humanFeedback = message.feedback;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleSentimentClick = (label: SentimentLabel) => {
    setCommentDraft(humanFeedback?.comment || '');
    setCommentOpen(true);
    onFeedback(message.id, label, humanFeedback?.comment);
  };

  const handleCommentSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!humanFeedback) return;
    const trimmed = commentDraft.trim();
    onFeedback(message.id, humanFeedback.sentiment, trimmed || undefined);
    setCommentOpen(false);
  };

  return (
    <div className="mt-2.5 pt-2 border-t border-[#eef0f3] space-y-2">
      {/* Feedback buttons + copy + compact query token/cost trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Rate this response">
          {FEEDBACK_OPTIONS.map(({ label, icon: Icon, activeClass }) => {
            const isSelected = humanFeedback?.sentiment === label;
            return (
              <button
                key={label}
                type="button"
                disabled={submittingFeedback}
                onClick={() => handleSentimentClick(label)}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                  isSelected
                    ? activeClass
                    : 'bg-transparent text-[#667085] border-transparent hover:bg-[#f2f4f7] hover:text-[#344054]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          {ttsSupported && (
            <button
              type="button"
              onClick={handleToggleSpeak}
              title={speaking ? 'Stop reading aloud' : 'Listen to response'}
              aria-label={speaking ? 'Stop reading aloud' : 'Listen to response'}
              className={`inline-flex items-center gap-1 text-[11px] cursor-pointer whitespace-nowrap transition-colors ${
                speaking ? 'text-[#0d6b5f] font-medium' : 'text-[#667085] hover:text-[#111827]'
              }`}
            >
              {speaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Listen</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title="Copy response"
            className="inline-flex items-center gap-1 text-[11px] text-[#667085] hover:text-[#111827] cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803d]" />
                <span className="text-[#15803d]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] text-[#667085] hover:text-[#111827] font-mono tabular-nums cursor-pointer whitespace-nowrap"
            aria-expanded={expanded}
          >
            {usage ? (
              <span>
                {formatTokens(usage.totalTokens)} tok · {formatUsd(usage.costUsd)}
              </span>
            ) : (
              <span>Details</span>
            )}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Optional follow-up note after human feedback click */}
      {commentOpen && humanFeedback && (
        <form onSubmit={handleCommentSave} className="flex items-center gap-2 pt-0.5">
          <input
            type="text"
            value={commentDraft}
            onChange={(e) => setCommentDraft(e.target.value)}
            maxLength={500}
            placeholder={`Optional note for "${humanFeedback.sentiment}"...`}
            className="flex-1 min-w-0 px-2.5 py-1 text-[12px] bg-[#f8fafc] border border-[#d0d5dd] rounded-md text-[#111827] placeholder:text-[#98a2b3] focus:outline-none focus:border-[#0d6b5f]"
          />
          <button
            type="submit"
            disabled={submittingFeedback}
            className="px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-md cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setCommentOpen(false)}
            className="px-2 py-1 text-[11.5px] text-[#667085] hover:text-[#111827] cursor-pointer whitespace-nowrap"
          >
            Skip
          </button>
        </form>
      )}

      {!commentOpen && humanFeedback?.comment && (
        <p className="text-[11.5px] text-[#475467]">
          Your note: {humanFeedback.comment}{' '}
          <button
            type="button"
            onClick={() => {
              setCommentDraft(humanFeedback.comment || '');
              setCommentOpen(true);
            }}
            className="text-[#0d6b5f] hover:underline cursor-pointer"
          >
            Edit
          </button>
        </p>
      )}

      {/* Expandable Stage-wise Token, Cost, Grounding & Sentiment Breakdown */}
      {expanded && (
        <div className="rounded-md bg-[#f8fafc] border border-[#e4e7ec] p-2.5 text-[11.5px] space-y-2.5 text-[#344054]">
          {/* Source Attribution */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#475467]">
            {message.category && (
              <span>
                Category: <strong className="font-medium text-[#111827]">{message.category}</strong>
              </span>
            )}
            {humanFeedback && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Human Provided: <strong className="font-medium text-[#111827]">{humanFeedback.sentiment}</strong>
                </span>
              </>
            )}
            {aiSentiment && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  AI Evaluated: <strong className="font-medium text-[#111827]">{aiSentiment.sentiment}</strong> ({Math.round(aiSentiment.confidence * 100)}%)
                </span>
              </>
            )}
          </div>

          {aiSentiment?.rationale && (
            <p className="text-[11.5px] text-[#667085] leading-relaxed">
              Sentiment note: {aiSentiment.rationale}
            </p>
          )}

          {message.groundedSources && message.groundedSources.length > 0 && (
            <p className="text-[11.5px] text-[#667085] leading-relaxed">
              KB sources: {message.groundedSources.join(' · ')}
            </p>
          )}

          {usage && usage.stages.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono tabular-nums text-[11px]">
                <thead>
                  <tr className="border-b border-[#e4e7ec] text-[#667085]">
                    <th className="py-1 pr-2 font-sans font-medium">Stage</th>
                    <th className="py-1 px-2 text-right font-sans font-medium">In</th>
                    <th className="py-1 px-2 text-right font-sans font-medium">Out</th>
                    <th className="py-1 px-2 text-right font-sans font-medium">ms</th>
                    <th className="py-1 pl-2 text-right font-sans font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {usage.stages.map((st, idx) => (
                    <tr key={`${st.stage}-${idx}`} className="border-b border-[#f1f3f5] last:border-b-0">
                      <td className="py-1 pr-2 font-sans text-[#344054]">
                        {st.stage}
                        {st.isEstimated ? ' (est.)' : ''}
                      </td>
                      <td className="py-1 px-2 text-right">{st.inputTokens.toLocaleString()}</td>
                      <td className="py-1 px-2 text-right">{st.outputTokens.toLocaleString()}</td>
                      <td className="py-1 px-2 text-right text-[#667085]">
                        {st.latencyMs ? st.latencyMs.toLocaleString() : '-'}
                      </td>
                      <td className="py-1 pl-2 text-right">{formatUsd(st.costUsd)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-[#d0d5dd] font-semibold text-[#111827]">
                    <td className="py-1 pr-2 font-sans">Total</td>
                    <td className="py-1 px-2 text-right">{usage.inputTokens.toLocaleString()}</td>
                    <td className="py-1 px-2 text-right">{usage.outputTokens.toLocaleString()}</td>
                    <td className="py-1 px-2 text-right text-[#667085]">
                      {usage.stages.reduce((s, st) => s + (st.latencyMs || 0), 0).toLocaleString()}
                    </td>
                    <td className="py-1 pl-2 text-right">
                      {formatUsd(usage.costUsd)} ({formatInr(usage.costUsd)})
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
