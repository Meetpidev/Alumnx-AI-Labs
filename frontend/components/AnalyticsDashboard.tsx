import {
  Calculator,
  Download,
  Frown,
  Meh,
  MessageSquare,
  RefreshCw,
  Search,
  Smile,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnalyticsOverview, FeedbackSource, SentimentLabel } from '../types.ts';
import { escapeCsvCell, formatInr, formatTokens, formatUsd } from '../utils/formatters.ts';

interface AnalyticsDashboardProps {
  data: AnalyticsOverview | null;
  range: '7d' | '30d' | 'all';
  loading: boolean;
  error: string | null;
  onChangeRange: (range: '7d' | '30d' | 'all') => void;
  onRefresh: () => void;
  onOpenConversation: (conversationId: string) => void;
  onStartChat: () => void;
}

const SENTIMENT_COLORS: Record<SentimentLabel, string> = {
  Happy: '#16a34a',
  Neutral: '#d97706',
  'Not happy': '#dc2626',
};

function SentimentIcon({ sentiment }: { sentiment: SentimentLabel }) {
  if (sentiment === 'Happy') {
    return <Smile className="w-4 h-4 text-[#16a34a] shrink-0" />;
  }
  if (sentiment === 'Not happy') {
    return <Frown className="w-4 h-4 text-[#dc2626] shrink-0" />;
  }
  return <Meh className="w-4 h-4 text-[#d97706] shrink-0" />;
}

function SentimentDonut({
  distribution,
  total,
}: {
  distribution: AnalyticsOverview['sentimentDistribution'];
  total: number;
}) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    let offset = 0;
    return distribution
      .filter((item) => item.count > 0)
      .map((item) => {
        const fraction = item.count / total;
        const length = fraction * circumference;
        const segment = { ...item, length, offset };
        offset += length;
        return segment;
      });
  }, [distribution, total, circumference]);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-[156px] h-[156px] shrink-0">
        <svg viewBox="0 0 156 156" className="w-full h-full -rotate-90" role="img" aria-label="Sentiment distribution chart">
          <circle
            cx="78"
            cy="78"
            r={radius}
            fill="none"
            stroke="#eef0f3"
            strokeWidth="20"
          />
          {segments.map((seg) => (
            <circle
              key={seg.sentiment}
              cx="78"
              cy="78"
              r={radius}
              fill="none"
              stroke={SENTIMENT_COLORS[seg.sentiment]}
              strokeWidth="20"
              strokeDasharray={`${seg.length} ${circumference - seg.length}`}
              strokeDashoffset={-seg.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono tabular-nums text-[22px] font-semibold text-[#111827] leading-none">
            {total.toLocaleString()}
          </span>
          <span className="text-[11.5px] text-[#667085] mt-1">Responses</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {distribution.map((item) => (
          <div key={item.sentiment} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px] text-[#344054]">
              <SentimentIcon sentiment={item.sentiment} />
              <span>{item.sentiment}</span>
            </div>
            <div className="font-mono tabular-nums text-[13px] text-[#111827] flex items-center gap-2">
              <span className="text-[#667085] text-[12px]">{item.count}</span>
              <span className="font-semibold w-10 text-right">{item.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TokenCostTrendChart({
  trend,
  currency,
}: {
  trend: AnalyticsOverview['trend'];
  currency: 'USD' | 'INR';
}) {
  const formatCost = (v: number) => (currency === 'INR' ? formatInr(v) : formatUsd(v));
  if (trend.length === 0) {
    return (
      <div className="h-[190px] flex items-center justify-center text-[13px] text-[#667085]">
        No daily usage data in this period yet.
      </div>
    );
  }

  const width = 560;
  const height = 200;
  const padL = 52;
  const padR = 56;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const maxTokens = Math.max(100, ...trend.map((d) => d.tokens));
  const maxCost = Math.max(0.0005, ...trend.map((d) => d.costUsd));

  const xFor = (i: number) =>
    trend.length === 1 ? padL + chartW / 2 : padL + (i / (trend.length - 1)) * chartW;
  const yTokens = (val: number) => padT + chartH - (val / maxTokens) * chartH;
  const yCost = (val: number) => padT + chartH - (val / maxCost) * chartH;

  const tokenPath = trend
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yTokens(d.tokens).toFixed(1)}`)
    .join(' ');
  const costPath = trend
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yCost(d.costUsd).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-5 text-[12px] text-[#475467]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#0d6b5f] inline-block" />
          Tokens
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#2563eb] inline-block" />
          Estimated Cost ({currency})
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[380px] h-auto" role="img" aria-label="Token usage and estimated cost trend">
          {[0, 0.5, 1].map((t) => {
            const y = padT + chartH - t * chartH;
            return (
              <g key={t}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#eef0f3" strokeWidth="1" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#667085" fontFamily="JetBrains Mono, monospace">
                  {formatTokens(Math.round(t * maxTokens))}
                </text>
                <text x={width - padR + 8} y={y + 4} textAnchor="start" fontSize="10" fill="#667085" fontFamily="JetBrains Mono, monospace">
                  {formatCost(t * maxCost)}
                </text>
              </g>
            );
          })}

          {trend.length > 1 && (
            <>
              <path d={tokenPath} fill="none" stroke="#0d6b5f" strokeWidth="2.2" />
              <path d={costPath} fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" />
            </>
          )}

          {trend.map((d, i) => {
            const x = xFor(i);
            const showLabel =
              trend.length <= 7 || i === 0 || i === trend.length - 1 || i % Math.ceil(trend.length / 5) === 0;
            return (
              <g key={d.date}>
                <circle cx={x} cy={yTokens(d.tokens)} r="3.5" fill="#0d6b5f">
                  <title>{`${d.date}: ${d.tokens.toLocaleString()} tokens`}</title>
                </circle>
                <circle cx={x} cy={yCost(d.costUsd)} r="3" fill="#2563eb">
                  <title>{`${d.date}: ${formatCost(d.costUsd)}`}</title>
                </circle>
                {showLabel && (
                  <text x={x} y={height - 10} textAnchor="middle" fontSize="10" fill="#667085" fontFamily="JetBrains Mono, monospace">
                    {d.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function AnalyticsDashboard({
  data,
  range,
  loading,
  error,
  onChangeRange,
  onRefresh,
  onOpenConversation,
  onStartChat,
}: AnalyticsDashboardProps) {
  const [tableSearch, setTableSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | FeedbackSource>('all');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [monthlyUsers, setMonthlyUsers] = useState(500);
  const [queriesPerUser, setQueriesPerUser] = useState(8);

  const formatCost = (usd: number) => (currency === 'INR' ? formatInr(usd) : formatUsd(usd));

  // Derive simulator averages from actual measured traffic or reference baseline (4,200 in / 300 out)
  const avgInPerQuery =
    data && data.kpis.totalQueries > 0
      ? Math.round(data.kpis.totalInputTokens / data.kpis.totalQueries)
      : 4200;
  const avgOutPerQuery =
    data && data.kpis.totalQueries > 0
      ? Math.round(data.kpis.totalOutputTokens / data.kpis.totalQueries)
      : 300;
  const usingMeasuredAvg = Boolean(data && data.kpis.totalQueries > 0);
  const projectedQueries = monthlyUsers * queriesPerUser;
  const projectedInTokens = projectedQueries * avgInPerQuery;
  const projectedOutTokens = projectedQueries * avgOutPerQuery;
  const inputRate = data?.pricing.inputPerMillionUsd ?? 0.25;
  const outputRate = data?.pricing.outputPerMillionUsd ?? 1.5;
  const projectedCostUsd =
    (projectedInTokens / 1_000_000) * inputRate + (projectedOutTokens / 1_000_000) * outputRate;

  const filteredRows = useMemo(() => {
    if (!data) return [];
    const q = tableSearch.trim().toLowerCase();
    return data.recentConversations.filter((row) => {
      if (sourceFilter !== 'all' && row.sentimentSource !== sourceFilter) return false;
      if (!q) return true;
      return (
        row.sampleQuestion.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q)
      );
    });
  }, [data, tableSearch, sourceFilter]);

  const handleExportCsv = () => {
    if (!data) return;
    const headers = [
      'Conversation ID',
      'Title',
      'Sample Question',
      'Category',
      'Feedback',
      'Sentiment Source',
      'Queries',
      'Input Tokens',
      'Output Tokens',
      'Total Tokens',
      'Estimated Cost USD',
      'Updated At',
    ];
    const rows = data.recentConversations.map((r) => [
      r.id,
      r.title,
      r.sampleQuestion,
      r.category,
      r.feedback,
      r.sentimentSource || '',
      r.queryCount,
      r.inputTokens,
      r.outputTokens,
      r.totalTokens,
      r.costUsd.toFixed(6),
      r.updatedAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `alumnx-agent-analytics-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `alumnx-agent-analytics-${range}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto subtle-scroll bg-[#f6f7f9] border-t border-[#e4e7ec]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header & Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-[#111827]">
              Agent Analytics Dashboard
            </h1>
            <p className="text-[13.5px] text-[#667085]">
              User interactions, question topics, feedback sources, token usage, and estimated API cost.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 p-1 bg-white border border-[#e4e7ec] rounded-lg">
              {(
                [
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeRange(opt.id)}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    range === opt.id
                      ? 'bg-[#0d6b5f] text-white'
                      : 'text-[#475467] hover:text-[#111827]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 p-1 bg-white border border-[#e4e7ec] rounded-lg">
              {(['USD', 'INR'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`px-2.5 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    currency === cur
                      ? 'bg-[#0d6b5f] text-white'
                      : 'text-[#475467] hover:text-[#111827]'
                  }`}
                >
                  {cur === 'INR' ? '₹ INR' : '$ USD'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh analytics"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#344054] bg-white border border-[#e4e7ec] rounded-lg hover:border-[#d0d5dd] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!data || data.recentConversations.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#344054] bg-white border border-[#e4e7ec] rounded-lg hover:border-[#d0d5dd] cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              disabled={!data || data.recentConversations.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#344054] bg-white border border-[#e4e7ec] rounded-lg hover:border-[#d0d5dd] cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[13px] text-[#991b1b]">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-2 animate-pulse">
                <div className="h-3.5 w-28 bg-[#eaecf0] rounded" />
                <div className="h-7 w-20 bg-[#f2f4f7] rounded" />
              </div>
            ))}
          </div>
        ) : data && data.kpis.totalConversations === 0 ? (
          <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#eef4f3] text-[#0d6b5f] flex items-center justify-center mx-auto">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h2 className="text-[17px] font-semibold text-[#111827]">
              No conversation analytics yet
            </h2>
            <p className="text-[13.5px] text-[#667085] max-w-[460px] mx-auto leading-relaxed">
              Analytics populate live from every real message, resume upload, feedback click, and AI sentiment evaluation recorded in this workspace.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onStartChat}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-lg transition-colors cursor-pointer"
              >
                Start a Conversation
              </button>
            </div>
          </div>
        ) : data ? (
          <>
            {/* 4 KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-1">
                <p className="text-[12.5px] font-medium text-[#667085]">Total Conversations</p>
                <p className="font-mono tabular-nums text-[28px] font-semibold text-[#111827] leading-tight">
                  {data.kpis.totalConversations.toLocaleString()}
                </p>
                <p className="text-[12px] text-[#667085]">
                  {data.kpis.totalResponses.toLocaleString()} assistant replies
                </p>
              </div>
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-1">
                <p className="text-[12.5px] font-medium text-[#667085]">Total Queries</p>
                <p className="font-mono tabular-nums text-[28px] font-semibold text-[#111827] leading-tight">
                  {data.kpis.totalQueries.toLocaleString()}
                </p>
                <p className="text-[12px] text-[#667085]">
                  {data.kpis.humanFeedbackCount} human rated · {data.kpis.aiEvaluatedCount} AI evaluated
                </p>
              </div>
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-1">
                <p className="text-[12.5px] font-medium text-[#667085]">Total Tokens</p>
                <p className="font-mono tabular-nums text-[28px] font-semibold text-[#111827] leading-tight">
                  {formatTokens(data.kpis.totalTokens)}
                </p>
                <p className="text-[12px] text-[#667085] font-mono tabular-nums">
                  {formatTokens(data.kpis.totalInputTokens)} in · {formatTokens(data.kpis.totalOutputTokens)} out
                </p>
              </div>
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-1">
                <p className="text-[12.5px] font-medium text-[#667085]">Estimated Cost</p>
                <p className="font-mono tabular-nums text-[28px] font-semibold text-[#111827] leading-tight">
                  {formatCost(data.kpis.estimatedCostUsd)}
                </p>
                <p className="text-[12px] text-[#667085] font-mono tabular-nums">
                  {data.kpis.avgLatencyMs ? `Avg ${(data.kpis.avgLatencyMs / 1000).toFixed(1)}s` : data.pricing.model}
                  {typeof data.kpis.outOfScopeCount === 'number' && data.kpis.outOfScopeCount > 0
                    ? ` · ${data.kpis.outOfScopeCount} out-of-scope`
                    : ''}
                  {typeof data.kpis.savedJobsCount === 'number' && data.kpis.savedJobsCount > 0
                    ? ` · ${data.kpis.savedJobsCount} saved jobs`
                    : ''}
                </p>
              </div>
            </div>

            {/* 3-Column Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Question Types */}
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Question Types</h2>
                  <p className="text-[12px] text-[#667085]">Classified across all user messages</p>
                </div>
                <div className="space-y-3">
                  {data.questionTypes
                    .filter((item) => item.count > 0 || data.kpis.totalQueries < 10)
                    .slice(0, 6)
                    .map((item) => (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[12.5px]">
                          <span className="text-[#344054] truncate">{item.category}</span>
                          <span className="font-mono tabular-nums text-[#111827] whitespace-nowrap">
                            {item.count} <span className="text-[#667085]">({item.percentage}%)</span>
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#eef0f3] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0d6b5f]"
                            style={{ width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Sentiment Distribution */}
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Sentiment Distribution</h2>
                  <p className="text-[12px] text-[#667085]">Human feedback prioritized, AI fallback otherwise</p>
                </div>
                <SentimentDonut
                  distribution={data.sentimentDistribution}
                  total={data.kpis.humanFeedbackCount + data.kpis.aiEvaluatedCount}
                />
              </div>

              {/* Feedback Source Differentiation */}
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Feedback Source</h2>
                  <p className="text-[12px] text-[#667085]">Human Provided vs. AI Evaluated sentiment</p>
                </div>
                <div className="space-y-4">
                  {data.feedbackSourceBreakdown.map((src) => (
                    <div key={src.source} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[#111827]">{src.source}</span>
                        <span className="font-mono tabular-nums text-[#111827]">
                          {src.count} <span className="text-[#667085]">({src.percentage}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#eef0f3] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            src.source === 'Human Provided' ? 'bg-[#0d6b5f]' : 'bg-[#64748b]'
                          }`}
                          style={{ width: `${Math.max(src.percentage, src.count > 0 ? 5 : 0)}%` }}
                        />
                      </div>
                      <p className="text-[11.5px] text-[#667085] font-mono tabular-nums">
                        Happy: {src.sentiments.Happy} · Neutral: {src.sentiments.Neutral} · Not happy: {src.sentiments['Not happy']}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Trend & Stage-wise Cost Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Token Usage &amp; Cost Trend</h2>
                  <p className="text-[12px] text-[#667085]">{data.pricing.label}</p>
                </div>
                <TokenCostTrendChart trend={data.trend} currency={currency} />
              </div>

              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Stage-Wise Token Cost</h2>
                  <p className="text-[12px] text-[#667085]">Breakdown across agent pipeline steps</p>
                </div>
                {data.stageBreakdown.length === 0 ? (
                  <p className="text-[13px] text-[#667085]">No stage data recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {data.stageBreakdown.map((st) => (
                      <div key={st.stage} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[12.5px]">
                          <span className="text-[#344054]">{st.stage}</span>
                          <span className="font-mono tabular-nums text-[#111827]">
                            {formatCost(st.costUsd)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#eef0f3] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0d6b5f]"
                            style={{ width: `${Math.max(st.percentage, 3)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#667085] font-mono tabular-nums">
                          {formatTokens(st.totalTokens)} tokens · {st.calls} call{st.calls === 1 ? '' : 's'} · {st.percentage}%
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Monthly Cost & Budget Simulator */}
            <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#0d6b5f] shrink-0" />
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#111827]">
                      Monthly Budget Simulator
                    </h2>
                    <p className="text-[12px] text-[#667085]">
                      Projected API spend based on{' '}
                      {usingMeasuredAvg
                        ? `measured avg (${avgInPerQuery.toLocaleString()} in / ${avgOutPerQuery.toLocaleString()} out per query)`
                        : 'baseline (4,200 in / 300 out per query)'}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-[11px] text-[#667085]">
                    {projectedQueries.toLocaleString()} queries / month
                  </p>
                  <p className="text-[22px] font-semibold text-[#0d6b5f] leading-tight">
                    {formatCost(projectedCostUsd)}
                  </p>
                  <p className="text-[11px] text-[#667085]">
                    {currency === 'INR' ? formatUsd(projectedCostUsd) : formatInr(projectedCostUsd)} ·{' '}
                    {formatTokens(projectedInTokens + projectedOutTokens)} tok
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                <label className="space-y-1.5 block">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-[#344054] font-medium">Monthly active learners</span>
                    <span className="font-mono tabular-nums font-semibold text-[#111827]">
                      {monthlyUsers.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={10000}
                    step={50}
                    value={monthlyUsers}
                    onChange={(e) => setMonthlyUsers(Number(e.target.value))}
                    className="w-full accent-[#0d6b5f]"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-[#344054] font-medium">Avg queries per learner</span>
                    <span className="font-mono tabular-nums font-semibold text-[#111827]">
                      {queriesPerUser}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={40}
                    step={1}
                    value={queriesPerUser}
                    onChange={(e) => setQueriesPerUser(Number(e.target.value))}
                    className="w-full accent-[#0d6b5f]"
                  />
                </label>
              </div>
            </div>

            {/* Recent Conversations Table */}
            <div className="bg-white border border-[#e4e7ec] rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#e4e7ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">Recent Conversations</h2>
                  <p className="text-[12px] text-[#667085]">Click any row to inspect the full chat thread</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#98a2b3] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Filter questions..."
                      className="pl-8 pr-3 py-1.5 text-[12.5px] bg-[#f6f7f9] border border-[#e4e7ec] rounded-md text-[#111827] placeholder:text-[#98a2b3] focus:outline-none focus:border-[#0d6b5f]"
                    />
                  </div>
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value as 'all' | FeedbackSource)}
                    aria-label="Filter by sentiment source"
                    className="px-2.5 py-1.5 text-[12.5px] bg-[#f6f7f9] border border-[#e4e7ec] rounded-md text-[#344054] focus:outline-none focus:border-[#0d6b5f]"
                  >
                    <option value="all">All Sources</option>
                    <option value="Human Provided">Human Provided</option>
                    <option value="AI Evaluated">AI Evaluated</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#f9fafb] border-b border-[#e4e7ec] text-[12px] text-[#667085]">
                      <th className="py-2.5 px-4 font-medium">#</th>
                      <th className="py-2.5 px-4 font-medium">User Question</th>
                      <th className="py-2.5 px-4 font-medium whitespace-nowrap">Category</th>
                      <th className="py-2.5 px-4 font-medium whitespace-nowrap">Feedback</th>
                      <th className="py-2.5 px-4 font-medium whitespace-nowrap">Sentiment Source</th>
                      <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Tokens (In / Out)</th>
                      <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef0f3]">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#667085]">
                          No conversations match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row, idx) => (
                        <tr
                          key={row.id}
                          onClick={() => onOpenConversation(row.id)}
                          className="hover:bg-[#f9fafb] transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-4 font-mono tabular-nums text-[#667085]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 max-w-[300px]">
                            <p className="text-[#111827] font-medium truncate">
                              {row.sampleQuestion}
                            </p>
                            {row.hasResume && (
                              <p className="text-[11px] text-[#667085]">Includes resume upload</p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#475467] whitespace-nowrap">
                            {row.category}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-[#344054]">
                              <SentimentIcon sentiment={row.feedback} />
                              {row.feedback}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={
                                row.sentimentSource === 'Human Provided'
                                  ? 'text-[#0d6b5f] font-medium'
                                  : 'text-[#667085]'
                              }
                            >
                              {row.sentimentSource || 'Pending'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#344054] whitespace-nowrap">
                            {row.inputTokens.toLocaleString()} / {row.outputTokens.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#111827] font-medium whitespace-nowrap">
                            {formatCost(row.costUsd)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Human Feedback Comments Log */}
            {data.recentFeedbackComments && data.recentFeedbackComments.length > 0 && (
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-5 space-y-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#111827]">
                    Human Feedback Notes
                  </h2>
                  <p className="text-[12px] text-[#667085]">
                    Qualitative comments submitted alongside ratings (Human Provided only)
                  </p>
                </div>
                <div className="divide-y divide-[#eef0f3]">
                  {data.recentFeedbackComments.map((item) => (
                    <button
                      key={`${item.messageId}-${item.submittedAt}`}
                      type="button"
                      onClick={() => onOpenConversation(item.conversationId)}
                      className="w-full text-left py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-2 hover:bg-[#fafbfc] rounded-md px-2 -mx-2 transition-colors cursor-pointer"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-[13px] text-[#111827]">&ldquo;{item.comment}&rdquo;</p>
                        <p className="text-[12px] text-[#667085] truncate">
                          {item.conversationTitle}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-[12px] text-[#344054] whitespace-nowrap shrink-0">
                        <SentimentIcon sentiment={item.sentiment} />
                        <span>{item.sentiment}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
