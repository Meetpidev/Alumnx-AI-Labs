import { Bookmark, Briefcase, ExternalLink, FileText, Sparkles } from 'lucide-react';
import type { JobRecommendation, ResumeAnalysisSummary } from '../types.ts';
import { isSafeUrl } from '../utils/formatters.ts';

interface JobCardsListProps {
  jobs: JobRecommendation[];
  title?: string;
  savedJobKeys?: Set<string>;
  onToggleSaveJob?: (job: JobRecommendation) => void;
  onOpenPrep?: (job: JobRecommendation) => void;
}

export function JobCardsList({
  jobs,
  title,
  savedJobKeys,
  onToggleSaveJob,
  onOpenPrep,
}: JobCardsListProps) {
  if (!jobs || jobs.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-[#e4e7ec] space-y-2.5">
      {title && (
        <p className="text-[12px] font-semibold text-[#344054]">{title}</p>
      )}
      <div className="space-y-2">
        {jobs.map((job) => {
          const href = isSafeUrl(job.url) ? job.url : 'https://alumnx.com/jobs';
          const isSaved = Boolean(savedJobKeys?.has(job.id) || savedJobKeys?.has(job.url));
          return (
            <div
              key={job.id}
              className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-3 hover:border-[#0d6b5f]/40 transition-colors"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="shrink-0 mt-0.5 w-8 h-8 rounded-md bg-[#eef4f3] text-[#0d6b5f] flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-[#111827] leading-snug">
                    {job.title}
                  </p>
                  <p className="text-[12px] text-[#667085] mt-0.5">
                    {job.company}
                    <span aria-hidden="true"> · </span>
                    {job.location}
                    {job.workMode ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        {job.workMode}
                      </>
                    ) : null}
                    {typeof job.matchScore === 'number' ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums text-[#0d6b5f] font-medium">
                          {job.matchScore}% match
                        </span>
                      </>
                    ) : null}
                  </p>
                  {job.matchReason && (
                    <p className="text-[12.5px] text-[#475467] mt-1 leading-relaxed">
                      {job.matchReason}
                    </p>
                  )}
                  {job.missingSkill && (
                    <p className="text-[11.5px] text-[#b45309] mt-0.5 leading-relaxed">
                      Skill gap to note: {job.missingSkill}
                    </p>
                  )}
                  {job.matchedSkills && job.matchedSkills.length > 0 && (
                    <p className="text-[11.5px] text-[#667085] mt-1">
                      Skills: {job.matchedSkills.join(' · ')}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 sm:pt-1">
                {onOpenPrep && (
                  <button
                    type="button"
                    onClick={() => onOpenPrep(job)}
                    title="Generate interview prep, cover note & 30-day plan"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#475467] hover:text-[#0d6b5f] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Prep
                  </button>
                )}
                {onToggleSaveJob && (
                  <button
                    type="button"
                    onClick={() => onToggleSaveJob(job)}
                    aria-pressed={isSaved}
                    className={`inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      isSaved
                        ? 'text-[#0d6b5f] font-semibold'
                        : 'text-[#667085] hover:text-[#111827]'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#0d6b5f]' : ''}`} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                )}
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0d6b5f] hover:text-[#075e54] whitespace-nowrap"
                >
                  View Job
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface JobPortalSearchBoxProps {
  keywords: string[];
  mcpStatus?: 'connected' | 'not_configured' | 'error';
  mcpMessage?: string;
  onSearchKeyword: (keyword: string) => void;
}

export function JobPortalSearchBox({
  keywords,
  mcpStatus,
  mcpMessage,
  onSearchKeyword,
}: JobPortalSearchBoxProps) {
  return (
    <div className="mt-3 rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-[#344054]">
          Alumnx Jobs Portal Search
        </p>
        <a
          href="https://alumnx.com/jobs"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0d6b5f] hover:text-[#075e54] whitespace-nowrap"
        >
          Open Jobs Portal
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      {mcpStatus === 'not_configured' && (
        <p className="text-[12px] text-[#667085] leading-relaxed">
          Live MCP matching activates when <code className="font-mono text-[11px]">ALUMNX_MCP_URL</code> is set on the server.
        </p>
      )}
      {mcpStatus === 'error' && mcpMessage && (
        <p className="text-[12px] text-[#b45309] leading-relaxed">
          {mcpMessage}
        </p>
      )}
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {keywords.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => onSearchKeyword(kw)}
              className="px-2.5 py-1 text-[11.5px] font-medium text-[#0d6b5f] bg-white border border-[#d0d5dd] rounded-md hover:border-[#0d6b5f] transition-colors cursor-pointer whitespace-nowrap"
            >
              Search &ldquo;{kw}&rdquo;
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface ResumeAnalysisCardProps {
  analysis: ResumeAnalysisSummary;
  onSearchKeyword: (keyword: string) => void;
  savedJobKeys?: Set<string>;
  onToggleSaveJob?: (job: JobRecommendation) => void;
  onOpenPrep?: (job: JobRecommendation) => void;
}

export function ResumeAnalysisCard({
  analysis,
  onSearchKeyword,
  savedJobKeys,
  onToggleSaveJob,
  onOpenPrep,
}: ResumeAnalysisCardProps) {
  const quickKeywords =
    analysis.searchKeywords.length > 0
      ? analysis.searchKeywords
      : analysis.recommendedRoles.slice(0, 4);

  return (
    <div className="mt-3 pt-3 border-t border-[#e4e7ec] space-y-3 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#111827] font-semibold">
          <FileText className="w-4 h-4 text-[#0d6b5f] shrink-0" />
          <span>Profile Summary</span>
        </div>
        {analysis.experienceYears && (
          <span className="text-[12px] text-[#667085]">
            Experience: {analysis.experienceYears}
          </span>
        )}
      </div>

      {analysis.skills.length > 0 && (
        <div>
          <p className="text-[11.5px] font-semibold text-[#475467] mb-1">
            Extracted Skills
          </p>
          <p className="text-[12.5px] text-[#1f2937] leading-relaxed">
            {analysis.skills.join(' · ')}
          </p>
        </div>
      )}

      {analysis.qualifications.length > 0 && (
        <div>
          <p className="text-[11.5px] font-semibold text-[#475467] mb-1">
            Qualifications
          </p>
          <ul className="list-disc pl-4 space-y-0.5 text-[12.5px] text-[#374151]">
            {analysis.qualifications.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {analysis.recommendedRoles.length > 0 && (
          <div className="rounded-md bg-[#f8fafc] border border-[#e4e7ec] p-2.5">
            <p className="text-[11.5px] font-semibold text-[#344054] mb-1">
              Target Roles
            </p>
            <ul className="space-y-0.5 text-[12.5px] text-[#1f2937]">
              {analysis.recommendedRoles.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}
        {analysis.skillGaps.length > 0 && (
          <div className="rounded-md bg-[#f8fafc] border border-[#e4e7ec] p-2.5">
            <p className="text-[11.5px] font-semibold text-[#344054] mb-1">
              Skills to Strengthen
            </p>
            <ul className="space-y-0.5 text-[12.5px] text-[#475467]">
              {analysis.skillGaps.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {analysis.skillsToHighlight.length > 0 && (
        <div>
          <p className="text-[11.5px] font-semibold text-[#475467] mb-1">
            Key Skills to Highlight in Applications
          </p>
          <ul className="list-disc pl-4 space-y-0.5 text-[12.5px] text-[#374151]">
            {analysis.skillsToHighlight.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Always display available matched jobs FIRST when returned */}
      {analysis.jobs && analysis.jobs.length > 0 && (
        <JobCardsList
          jobs={analysis.jobs}
          title="Matched Roles from Alumnx Jobs Portal"
          savedJobKeys={savedJobKeys}
          onToggleSaveJob={onToggleSaveJob}
          onOpenPrep={onOpenPrep}
        />
      )}

      {/* Always display Alumnx Jobs Portal Search buttons right below */}
      <JobPortalSearchBox
        keywords={quickKeywords}
        mcpStatus={analysis.jobs && analysis.jobs.length > 0 ? 'connected' : analysis.mcpStatus}
        mcpMessage={analysis.mcpMessage}
        onSearchKeyword={onSearchKeyword}
      />
    </div>
  );
}
