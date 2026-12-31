import {
  Bookmark,
  Briefcase,
  Check,
  Download,
  ExternalLink,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ApplicationStatus, JobRecommendation, SavedJob } from '../types.ts';
import { escapeCsvCell, formatRelativeDate, isSafeUrl } from '../utils/formatters.ts';

const STATUS_OPTIONS: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
  'Archived',
];

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  Saved: 'text-[#344054] bg-[#f2f4f7] border-[#e4e7ec]',
  Applied: 'text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe]',
  Interviewing: 'text-[#b45309] bg-[#fffbeb] border-[#fde68a]',
  Offer: 'text-[#15803d] bg-[#ecfdf3] border-[#bbf7d0]',
  Archived: 'text-[#667085] bg-[#f9fafb] border-[#eaecf0]',
};

interface SavedJobsDrawerProps {
  open: boolean;
  jobs: SavedJob[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onUpdateJob: (id: string, updates: { status?: ApplicationStatus; note?: string }) => Promise<void>;
  onOpenPrep: (job: JobRecommendation) => void;
}

export function SavedJobsDrawer({
  open,
  jobs,
  onClose,
  onRemove,
  onUpdateJob,
  onOpenPrep,
}: SavedJobsDrawerProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  if (!open) return null;

  const statusCounts: Record<ApplicationStatus, number> = {
    Saved: 0,
    Applied: 0,
    Interviewing: 0,
    Offer: 0,
    Archived: 0,
  };
  for (const job of jobs) {
    const st: ApplicationStatus = job.status || 'Saved';
    statusCounts[st] = (statusCounts[st] || 0) + 1;
  }

  const filteredJobs =
    statusFilter === 'All'
      ? jobs
      : jobs.filter((j) => (j.status || 'Saved') === statusFilter);

  const handleSaveNote = async (id: string) => {
    const trimmed = noteDraft.trim();
    setEditingNoteId(null);
    await onUpdateJob(id, { note: trimmed });
  };

  const handleExportCsv = () => {
    const headers = [
      'Title',
      'Company',
      'Location',
      'Work Mode',
      'Status',
      'Match Score (%)',
      'URL',
      'Fit Reason',
      'Missing Skill',
      'Personal Notes',
      'Saved At',
    ];
    const rows = jobs.map((j) => [
      j.title,
      j.company,
      j.location,
      j.workMode || '',
      j.status || 'Saved',
      typeof j.matchScore === 'number' ? j.matchScore : '',
      j.url,
      j.matchReason,
      j.missingSkill || '',
      j.note || '',
      j.savedAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alumnx-job-tracker.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/30 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex flex-col w-full max-w-[460px] h-full bg-white border-l border-[#e4e7ec] shadow-xl"
        aria-label="Saved Jobs & Application Tracker"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#e4e7ec] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="w-4 h-4 text-[#0d6b5f] shrink-0" />
            <h2 className="text-[15px] font-semibold text-[#111827] truncate">
              Job Tracker
            </h2>
            <span className="text-[12px] text-[#667085] font-mono tabular-nums">
              {jobs.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {jobs.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#344054] bg-[#f6f7f9] hover:bg-[#eaecf0] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close job tracker"
              className="p-1.5 text-[#667085] hover:text-[#111827] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Filter Strip */}
        {jobs.length > 0 && (
          <div className="px-4 py-2.5 border-b border-[#eef0f3] bg-[#fafbfc] flex items-center gap-1.5 overflow-x-auto subtle-scroll shrink-0">
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md whitespace-nowrap cursor-pointer border transition-colors ${
                statusFilter === 'All'
                  ? 'bg-[#0d6b5f] text-white border-[#0d6b5f]'
                  : 'bg-white text-[#475467] border-[#e4e7ec] hover:border-[#d0d5dd]'
              }`}
            >
              All ({jobs.length})
            </button>
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md whitespace-nowrap cursor-pointer border transition-colors ${
                  statusFilter === st
                    ? 'bg-[#0d6b5f] text-white border-[#0d6b5f]'
                    : 'bg-white text-[#475467] border-[#e4e7ec] hover:border-[#d0d5dd]'
                }`}
              >
                {st} ({statusCounts[st]})
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto subtle-scroll p-4 space-y-3">
          {jobs.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-2">
              <div className="w-11 h-11 rounded-full bg-[#eef4f3] text-[#0d6b5f] flex items-center justify-center mx-auto">
                <Briefcase className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-[#111827]">No tracked jobs yet</p>
              <p className="text-[13px] text-[#667085] max-w-[290px] mx-auto leading-relaxed">
                Click Save on any job recommendation to bookmark it, track your application status, add notes, and generate interview prep.
              </p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <p className="text-[13.5px] font-medium text-[#344054]">
                No jobs marked &ldquo;{statusFilter}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setStatusFilter('All')}
                className="text-[12px] font-medium text-[#0d6b5f] hover:underline cursor-pointer"
              >
                Show all saved jobs
              </button>
            </div>
          ) : (
            filteredJobs.map((job) => {
              const href = isSafeUrl(job.url) ? job.url : 'https://alumnx.com/jobs';
              const currentStatus: ApplicationStatus = job.status || 'Saved';
              return (
                <article
                  key={job.id}
                  className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#111827] leading-snug">
                        {job.title}
                      </p>
                      <p className="text-[12px] text-[#667085] mt-0.5">
                        {job.company}
                        <span aria-hidden="true"> · </span>
                        {job.location}
                        {typeof job.matchScore === 'number' && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums text-[#0d6b5f] font-medium">
                              {job.matchScore}% match
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(job.id)}
                      aria-label={`Remove ${job.title}`}
                      className="p-1 text-[#98a2b3] hover:text-[#b91c1c] rounded transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Status selector */}
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        onUpdateJob(job.id, { status: e.target.value as ApplicationStatus })
                      }
                      aria-label={`Application status for ${job.title}`}
                      className={`px-2 py-1 text-[11.5px] font-medium rounded-md border focus:outline-none cursor-pointer ${STATUS_STYLE[currentStatus]}`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <span className="text-[11px] text-[#667085] font-mono tabular-nums">
                      Saved {formatRelativeDate(job.savedAt)}
                    </span>
                  </div>

                  {job.matchReason && (
                    <p className="text-[12.5px] text-[#475467] leading-relaxed">
                      {job.matchReason}
                    </p>
                  )}

                  {job.missingSkill && (
                    <p className="text-[11.5px] text-[#b45309]">
                      Skill gap to note: {job.missingSkill}
                    </p>
                  )}

                  {/* Inline Personal Notes */}
                  {editingNoteId === job.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveNote(job.id);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        maxLength={500}
                        autoFocus
                        placeholder="Add referral contact, follow-up date..."
                        className="flex-1 min-w-0 px-2.5 py-1 text-[12px] bg-white border border-[#0d6b5f] rounded-md text-[#111827] placeholder:text-[#98a2b3] focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Save note"
                        className="p-1.5 text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-md cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        aria-label="Cancel note edit"
                        className="p-1.5 text-[#667085] hover:text-[#111827] rounded-md cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : job.note ? (
                    <div className="flex items-start justify-between gap-2 rounded-md bg-white border border-[#eef0f3] px-2.5 py-1.5">
                      <p className="text-[12px] text-[#344054] leading-snug">{job.note}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(job.id);
                          setNoteDraft(job.note || '');
                        }}
                        aria-label="Edit note"
                        className="p-0.5 text-[#98a2b3] hover:text-[#0d6b5f] cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(job.id);
                        setNoteDraft('');
                      }}
                      className="inline-flex items-center gap-1 text-[11.5px] text-[#667085] hover:text-[#0d6b5f] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Add note
                    </button>
                  )}

                  <div className="pt-2 border-t border-[#eef0f3] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPrep(job)}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d6b5f] hover:text-[#075e54] cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Prep Kit
                    </button>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0d6b5f] hover:text-[#075e54] whitespace-nowrap"
                    >
                      Apply on Alumnx
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#e4e7ec] bg-[#fafbfc] flex items-center justify-between shrink-0">
          <span className="text-[12px] text-[#667085]">Saved locally on this server</span>
          <a
            href="https://alumnx.com/jobs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0d6b5f] hover:text-[#075e54] whitespace-nowrap"
          >
            Browse all jobs
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
    </div>
  );
}
