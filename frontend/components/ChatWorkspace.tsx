import {
  Bookmark,
  Check,
  CheckCheck,
  Download,
  FileText,
  GraduationCap,
  History,
  Loader2,
  Mic,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '../api/client.ts';
import type {
  ConfigStatus,
  ConversationDetail,
  ConversationSummary,
  JobRecommendation,
  SentimentLabel,
} from '../types.ts';
import {
  formatDateDivider,
  formatFileSize,
  formatRelativeDate,
  formatTimeShort,
  formatTokens,
  formatUsd,
} from '../utils/formatters.ts';
import { MarkdownText } from './MarkdownText.tsx';
import { JobCardsList, JobPortalSearchBox, ResumeAnalysisCard } from './ResumeCards.tsx';
import { MessageFooterMeta } from './UsageInspector.tsx';

const STARTER_PROMPTS = [
  'What programs does Alumnx AI Labs offer and what are the fees?',
  'When is the next AI FDE Accelerator cohort and schedule?',
  'Can you share the 6-week curriculum?',
  'Who is Vijender Pochampally?',
  'Share alumni success stories',
  'Tell me about the AI FDE Talent Hunt deadlines and prizes',
];

const QUICK_TOPICS = [
  { label: 'Programs & Fees', prompt: 'What programs does Alumnx AI Labs offer and what are the fees?' },
  { label: 'AI/ML Jobs', prompt: 'Search Alumnx Jobs for "AI/ML" roles' },
  { label: '6-Week Curriculum', prompt: 'Can you share the 6-week curriculum?' },
  { label: 'Talent Hunt Prizes', prompt: 'Tell me about the AI FDE Talent Hunt deadlines and prizes' },
  { label: 'Alumni Stories', prompt: 'Share alumni success stories' },
];

function pickSupportedAudioMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'audio/webm', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4', ext: 'mp4' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mimeType: 'audio/ogg', ext: 'ogg' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

interface ChatWorkspaceProps {
  conversations: ConversationSummary[];
  activeConversation: ConversationDetail | null;
  config: ConfigStatus | null;
  savedJobsCount: number;
  savedJobKeys: Set<string>;
  loadingList: boolean;
  loadingConversation: boolean;
  sending: boolean;
  uploadingResume: boolean;
  error: string | null;
  onDismissError: () => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (id: string, title: string) => Promise<void>;
  onTogglePinConversation: (id: string, pinned: boolean) => Promise<void>;
  onDeleteConversation: (id: string) => void;
  onSendMessage: (text: string) => Promise<void>;
  onUploadResume: (file: File, note?: string) => Promise<void>;
  onSubmitFeedback: (messageId: string, sentiment: SentimentLabel, comment?: string) => Promise<void>;
  onToggleSaveJob: (job: JobRecommendation) => void;
  onOpenSavedJobs: () => void;
  onOpenPrograms: () => void;
  onOpenPrep: (job: JobRecommendation) => void;
}

export function ChatWorkspace({
  conversations,
  activeConversation,
  config,
  savedJobsCount,
  savedJobKeys,
  loadingList,
  loadingConversation,
  sending,
  uploadingResume,
  error,
  onDismissError,
  onSelectConversation,
  onNewConversation,
  onRenameConversation,
  onTogglePinConversation,
  onDeleteConversation,
  onSendMessage,
  onUploadResume,
  onSubmitFeedback,
  onToggleSaveJob,
  onOpenSavedJobs,
  onOpenPrograms,
  onOpenPrep,
}: ChatWorkspaceProps) {
  const [inputText, setInputText] = useState('');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [feedbackBusyId, setFeedbackBusyId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const canRecord =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';
    setVoiceSupported(canRecord);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, sending, uploadingResume]);

  const filteredConversations = conversations.filter((c) => {
    if (categoryFilter !== 'All' && c.primaryCategory !== categoryFilter) return false;
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.lastMessagePreview.toLowerCase().includes(q) ||
      c.primaryCategory.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || sending || uploadingResume) return;
    setInputText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSendMessage(trimmed);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file || uploadingResume || sending) return;
    const note = inputText.trim() || undefined;
    if (note) setInputText('');
    await onUploadResume(file, note);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFeedbackClick = async (
    messageId: string,
    sentiment: SentimentLabel,
    comment?: string
  ) => {
    setFeedbackBusyId(messageId);
    try {
      await onSubmitFeedback(messageId, sentiment, comment);
    } finally {
      setFeedbackBusyId(null);
    }
  };

  const handleExportMarkdown = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const lines: string[] = [
      `# ${activeConversation.title}`,
      '',
      `- Category: ${activeConversation.primaryCategory}`,
      `- Queries: ${activeConversation.queryCount}`,
      `- Tokens: ${activeConversation.totalTokens.toLocaleString()} (${activeConversation.totalInputTokens.toLocaleString()} in / ${activeConversation.totalOutputTokens.toLocaleString()} out)`,
      `- Estimated Cost: ${formatUsd(activeConversation.totalCostUsd)}`,
      '',
      '---',
      '',
    ];
    for (const msg of activeConversation.messages) {
      const role = msg.role === 'user' ? 'User' : 'Alumnx AI Labs Assistant';
      lines.push(`### ${role} (${formatTimeShort(msg.createdAt)})`);
      if (msg.attachment) {
        lines.push(`_Attachment: ${msg.attachment.fileName}_`);
      }
      lines.push(msg.content);
      if (msg.jobs && msg.jobs.length > 0) {
        lines.push('');
        lines.push('**Matched Jobs:**');
        for (const j of msg.jobs) {
          lines.push(`- **${j.title}** — ${j.company} (${j.location}) — ${j.url}`);
        }
      }
      if (msg.feedback) {
        lines.push('');
        lines.push(`_Feedback (Human Provided): ${msg.feedback.sentiment}${msg.feedback.comment ? ` — "${msg.feedback.comment}"` : ''}_`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = activeConversation.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    link.download = `${slug || 'alumnx-chat'}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stopActiveRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleToggleVoice = async () => {
    setVoiceError(null);
    if (isTranscribing) return;

    if (isRecording) {
      stopActiveRecording();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const { mimeType, ext } = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsRecording(false);

        const actualType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualType });
        audioChunksRef.current = [];

        if (blob.size < 400) {
          setVoiceError('Recording was too short. Tap the mic, speak your question, then tap stop.');
          return;
        }

        setIsTranscribing(true);
        try {
          const result = await transcribeAudio(blob, `voice.${ext}`);
          if (result.text) {
            setInputText((prev) => {
              const next = prev ? `${prev.trim()} ${result.text}` : result.text;
              requestAnimationFrame(() => {
                if (textareaRef.current) {
                  textareaRef.current.style.height = 'auto';
                  textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
                  textareaRef.current.focus();
                }
              });
              return next;
            });
          } else {
            setVoiceError('No speech detected. Please try again.');
          }
        } catch (err) {
          setVoiceError(
            err instanceof Error ? err.message : 'Unable to transcribe audio right now.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.onerror = () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsRecording(false);
        setVoiceError('Microphone recording encountered an error. Please try again.');
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecording(true);
      recorder.start();

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 59) {
            stopActiveRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      setIsRecording(false);
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceError(
          'Microphone permission was denied. Allow microphone access in your browser address bar and try again.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setVoiceError('No microphone detected on this device.');
      } else {
        setVoiceError(
          err instanceof Error ? `Microphone error: ${err.message}` : 'Unable to access microphone.'
        );
      }
    }
  };

  const handleCommitRename = async (id: string) => {
    const trimmed = renameDraft.trim();
    setRenamingId(null);
    if (!trimmed) return;
    await onRenameConversation(id, trimmed);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleFileChange(file);
    }
  };

  const messages = activeConversation?.messages || [];

  const renderSidebar = () => (
    <aside className="flex flex-col h-full bg-white border-r border-[#e4e7ec] w-full">
      <div className="p-3 border-b border-[#e4e7ec] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#111827]">Conversations</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onNewConversation();
                setMobileDrawerOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#0d6b5f] bg-[#eef4f3] hover:bg-[#dfecea] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="md:hidden p-1.5 text-[#667085] hover:text-[#111827] rounded-md"
              aria-label="Close conversation list"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#98a2b3] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Search chats..."
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[#f6f7f9] border border-[#e4e7ec] rounded-md text-[#111827] placeholder:text-[#98a2b3] focus:outline-none focus:border-[#0d6b5f]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter conversations by category"
          className="w-full px-2.5 py-1.5 text-[12px] bg-[#f6f7f9] border border-[#e4e7ec] rounded-md text-[#344054] focus:outline-none focus:border-[#0d6b5f]"
        >
          <option value="All">All categories</option>
          <option value="Programs & Courses">Programs &amp; Courses</option>
          <option value="Job Opportunities">Job Opportunities</option>
          <option value="Admission & Cohorts">Admission &amp; Cohorts</option>
          <option value="Career Guidance">Career Guidance</option>
          <option value="Projects & Success Stories">Projects &amp; Success Stories</option>
          <option value="FDE Talent Hunt">FDE Talent Hunt</option>
          <option value="Others">Others</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto subtle-scroll divide-y divide-[#f2f4f7]">
        {loadingList ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5 animate-pulse">
                <div className="h-3.5 w-2/3 bg-[#eaecf0] rounded" />
                <div className="h-3 w-full bg-[#f2f4f7] rounded" />
              </div>
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-6 text-center space-y-1.5">
            <p className="text-[13px] font-medium text-[#344054]">
              {sidebarSearch ? 'No matching conversations' : 'No saved chats yet'}
            </p>
            <p className="text-[12px] text-[#667085]">
              {sidebarSearch
                ? 'Try a different keyword.'
                : 'Send a message or attach a resume to start.'}
            </p>
          </div>
        ) : (
          filteredConversations.map((c) => {
            const isActive = c.id === activeConversation?.id;
            const sentiment = c.latestHumanFeedback?.sentiment || c.latestAiSentiment?.sentiment;
            return (
              <div
                key={c.id}
                className={`group flex items-start gap-2 px-3 py-3 transition-colors cursor-pointer ${
                  isActive ? 'bg-[#eef4f3]' : 'hover:bg-[#f9fafb]'
                }`}
                onClick={() => {
                  onSelectConversation(c.id);
                  setMobileDrawerOpen(false);
                }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    {renamingId === c.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCommitRename(c.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 flex-1 min-w-0"
                      >
                        <input
                          type="text"
                          value={renameDraft}
                          autoFocus
                          maxLength={120}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => handleCommitRename(c.id)}
                          className="flex-1 min-w-0 px-1.5 py-0.5 text-[12.5px] bg-white border border-[#0d6b5f] rounded text-[#111827] focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save conversation title"
                          className="p-0.5 text-[#0d6b5f] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <p
                        className={`text-[13px] font-semibold truncate flex items-center gap-1 ${
                          isActive ? 'text-[#075e54]' : 'text-[#111827]'
                        }`}
                      >
                        {c.pinned && <Pin className="w-3 h-3 text-[#0d6b5f] shrink-0" />}
                        <span className="truncate">{c.title}</span>
                      </p>
                    )}
                    <span className="text-[11px] text-[#667085] font-mono tabular-nums whitespace-nowrap shrink-0">
                      {formatRelativeDate(c.updatedAt)}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#667085] truncate mt-0.5">
                    {c.lastMessagePreview}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[#667085] font-mono tabular-nums">
                    <span className="truncate font-sans">{c.primaryCategory}</span>
                    {c.totalTokens > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">{formatUsd(c.totalCostUsd)}</span>
                      </>
                    )}
                    {sentiment && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-sans whitespace-nowrap ${
                            sentiment === 'Happy'
                              ? 'text-[#15803d]'
                              : sentiment === 'Not happy'
                                ? 'text-[#b91c1c]'
                                : 'text-[#b45309]'
                          }`}
                        >
                          {sentiment}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinConversation(c.id, !c.pinned);
                    }}
                    aria-label={c.pinned ? `Unpin ${c.title}` : `Pin ${c.title}`}
                    title={c.pinned ? 'Unpin conversation' : 'Pin conversation'}
                    className={`p-1 rounded cursor-pointer ${
                      c.pinned ? 'text-[#0d6b5f]' : 'text-[#98a2b3] hover:text-[#0d6b5f]'
                    }`}
                  >
                    {c.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(c.id);
                      setRenameDraft(c.title);
                    }}
                    aria-label={`Rename conversation ${c.title}`}
                    className="p-1 text-[#98a2b3] hover:text-[#0d6b5f] rounded cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(c.id);
                    }}
                    aria-label={`Delete conversation ${c.title}`}
                    className="p-1 text-[#98a2b3] hover:text-[#b91c1c] rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );

  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden bg-white border-t border-[#e4e7ec]">
      {/* Desktop sidebar */}
      <div className="hidden md:flex w-[300px] lg:w-[320px] shrink-0 h-full">
        {renderSidebar()}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-50 w-[85vw] max-w-[320px] h-full shadow-xl">
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* Main WhatsApp-style Chat Pane */}
      <section
        className="relative flex flex-col flex-1 min-w-0 h-full"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        {/* Drag overlay */}
        {dragActive && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#075e54]/85 text-white p-6 pointer-events-none">
            <div className="text-center space-y-2 border-2 border-dashed border-white/70 rounded-xl px-10 py-8">
              <FileText className="w-9 h-9 mx-auto" />
              <p className="text-[16px] font-semibold">Drop your resume to analyze</p>
              <p className="text-[13px] text-white/80">Supports PDF, DOCX, or TXT up to 5 MB</p>
            </div>
          </div>
        )}

        {/* Authentic WhatsApp-inspired Chat Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#075e54] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden p-2 -ml-2 text-white/90 hover:bg-white/10 rounded-md cursor-pointer"
              aria-label="Open chat history"
            >
              <History className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-full bg-white text-[#075e54] font-display font-bold text-[16px] flex items-center justify-center shrink-0">
              A
            </div>
            <div className="min-w-0">
              <p className="text-[14.5px] font-semibold leading-tight truncate">
                Alumnx AI Labs Assistant
              </p>
              <p className="text-[12px] text-white/80 truncate">
                Programs, cohorts, resume review &amp; job matching
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeConversation && activeConversation.totalTokens > 0 && (
              <div className="hidden lg:flex items-center gap-2 text-[12px] text-white/90 font-mono tabular-nums whitespace-nowrap pr-2 border-r border-white/20">
                <span>{formatTokens(activeConversation.totalTokens)} tok</span>
                <span aria-hidden="true" className="text-white/50">·</span>
                <span>{formatUsd(activeConversation.totalCostUsd)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenPrograms}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              title="Compare programs & fee calculator"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Programs</span>
            </button>

            <button
              type="button"
              onClick={onOpenSavedJobs}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              title="Open Job Tracker"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Jobs</span>
              {savedJobsCount > 0 && (
                <span className="font-mono tabular-nums text-[11px] opacity-90">
                  {savedJobsCount}
                </span>
              )}
            </button>

            {activeConversation && activeConversation.messages.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setThreadSearchOpen((prev) => !prev);
                    setThreadSearch('');
                  }}
                  className="inline-flex items-center justify-center p-1.5 text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
                  title="Search inside this chat"
                  aria-label="Search inside this chat"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  title="Export chat transcript as Markdown"
                  aria-label="Export chat transcript"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* In-chat message search bar */}
        {threadSearchOpen && (
          <div className="flex items-center gap-2 px-4 py-2 bg-[#f0f2f5] border-b border-[#d9dee4] shrink-0">
            <Search className="w-4 h-4 text-[#667085] shrink-0" />
            <input
              type="text"
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              autoFocus
              placeholder="Search messages in this thread..."
              className="flex-1 min-w-0 bg-white border border-[#d0d5dd] rounded-md px-2.5 py-1 text-[12.5px] text-[#111827] focus:outline-none focus:border-[#0d6b5f]"
            />
            {threadSearch.trim() && (
              <span className="text-[11.5px] text-[#667085] font-mono tabular-nums whitespace-nowrap">
                {
                  messages.filter((m) =>
                    m.content.toLowerCase().includes(threadSearch.trim().toLowerCase())
                  ).length
                }{' '}
                match
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setThreadSearchOpen(false);
                setThreadSearch('');
              }}
              aria-label="Close message search"
              className="p-1 text-[#667085] hover:text-[#111827] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Inline Error / Config Notice */}
        {error && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#fef2f2] border-b border-[#fecaca] text-[#991b1b] text-[13px] shrink-0">
            <span>{error}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="p-1 hover:bg-[#fee2e2] rounded cursor-pointer shrink-0"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {config && !config.geminiConfigured && (
          <div className="px-4 py-2 bg-[#fffbeb] border-b border-[#fde68a] text-[#92400e] text-[12.5px] shrink-0">
            Gemini API key is not configured in this environment. Set <code className="font-mono">GEMINI_API_KEY</code> in Settings &gt; Secrets to enable live responses.
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto subtle-scroll wa-wallpaper px-3 sm:px-6 lg:px-10 py-5">
          <div className="max-w-[820px] mx-auto space-y-3">
            {loadingConversation ? (
              <div className="flex justify-center py-12 text-[13px] text-[#667781]">
                Loading conversation...
              </div>
            ) : messages.length === 0 ? (
              <div className="py-6 sm:py-10 space-y-6">
                <div className="bg-white border border-[#e2e5e9] rounded-xl p-5 sm:p-6 max-w-[600px] mx-auto text-center space-y-2 shadow-[0_1px_2px_rgba(17,27,33,0.06)]">
                  <div className="w-11 h-11 rounded-full bg-[#eef4f3] text-[#075e54] font-display font-bold text-[20px] flex items-center justify-center mx-auto">
                    A
                  </div>
                  <h1 className="text-[19px] font-semibold text-[#111b21] tracking-tight">
                    Welcome to Alumnx AI Labs
                  </h1>
                  <p className="text-[13.5px] text-[#475467] leading-relaxed">
                    Ask anything about our programs, cohorts, fees, curriculum, Vijender Pochampally, or the FDE Talent Hunt. You can also attach your PDF or Word resume for skill analysis and job recommendations.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Paperclip className="w-4 h-4" />
                      Upload Resume (PDF / DOCX)
                    </button>
                  </div>
                </div>

                <div className="max-w-[680px] mx-auto">
                  <p className="text-[12px] font-medium text-[#54656f] mb-2.5 text-center">
                    Popular questions to get started
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => onSendMessage(prompt)}
                        disabled={sending || uploadingResume}
                        className="text-left px-3.5 py-2.5 rounded-lg bg-white border border-[#e2e5e9] hover:border-[#0d6b5f] text-[13px] text-[#111b21] leading-snug transition-colors cursor-pointer shadow-[0_1px_1px_rgba(17,27,33,0.04)] disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg, index) => {
                const prev = messages[index - 1];
                const dateLabel = formatDateDivider(msg.createdAt);
                const prevDateLabel = prev ? formatDateDivider(prev.createdAt) : '';
                const showDivider = dateLabel !== prevDateLabel;
                const isUser = msg.role === 'user';
                const searchQuery = threadSearch.trim().toLowerCase();
                const isSearchMatch =
                  Boolean(searchQuery) && msg.content.toLowerCase().includes(searchQuery);
                const isLastAssistant = !isUser && index === messages.length - 1;

                return (
                  <React.Fragment key={msg.id}>
                    {showDivider && (
                      <div className="flex justify-center my-3">
                        <span className="px-3 py-1 rounded-md bg-white/90 text-[#54656f] text-[11.5px] font-medium shadow-[0_1px_1px_rgba(17,27,33,0.08)]">
                          {dateLabel}
                        </span>
                      </div>
                    )}

                    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`rounded-lg px-3.5 py-2.5 shadow-[0_1px_1.5px_rgba(17,27,33,0.09)] transition-all ${
                          isUser
                            ? 'bg-[#d9fdd3] text-[#111b21] max-w-[88%] sm:max-w-[76%]'
                            : 'bg-white text-[#111b21] border border-[#e5e7eb]/70 max-w-[94%] sm:max-w-[84%]'
                        } ${isSearchMatch ? 'ring-2 ring-[#0d6b5f]' : searchQuery ? 'opacity-45' : ''}`}
                      >
                        {/* Uploaded Resume Attachment Bubble */}
                        {msg.attachment && (
                          <div className="flex items-center gap-2.5 mb-2 p-2.5 rounded-md bg-white/80 border border-[#cde6c7]">
                            <div className="w-9 h-9 rounded bg-[#b91c1c]/10 text-[#b91c1c] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#111b21] truncate">
                                {msg.attachment.fileName}
                              </p>
                              <p className="text-[11px] text-[#667781] font-mono tabular-nums">
                                {formatFileSize(msg.attachment.fileSizeBytes)}
                              </p>
                            </div>
                          </div>
                        )}

                        {isUser ? (
                          <p className="text-[14px] leading-[1.5] whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                        ) : (
                          <MarkdownText text={msg.content} />
                        )}

                        {/* Structured Resume Analysis + Job Cards */}
                        {!isUser && msg.resumeAnalysis && (
                          <ResumeAnalysisCard
                            analysis={msg.resumeAnalysis}
                            savedJobKeys={savedJobKeys}
                            onToggleSaveJob={onToggleSaveJob}
                            onOpenPrep={onOpenPrep}
                            onSearchKeyword={(kw) =>
                              onSendMessage(`Search Alumnx Jobs for "${kw}" roles`)
                            }
                          />
                        )}

                        {/* Standalone Keyword Job Search Results + Quick Search Box */}
                        {!isUser && !msg.resumeAnalysis && msg.jobs && msg.jobs.length > 0 && (
                          <JobCardsList
                            jobs={msg.jobs}
                            title="Alumnx Jobs Search Results"
                            savedJobKeys={savedJobKeys}
                            onToggleSaveJob={onToggleSaveJob}
                            onOpenPrep={onOpenPrep}
                          />
                        )}
                        {!isUser && !msg.resumeAnalysis && msg.jobSearchStatus && (
                          <JobPortalSearchBox
                            keywords={msg.jobSearchStatus.suggestedKeywords || []}
                            mcpStatus={msg.jobs && msg.jobs.length > 0 ? 'connected' : msg.jobSearchStatus.status}
                            mcpMessage={msg.jobSearchStatus.message}
                            onSearchKeyword={(kw) =>
                              onSendMessage(`Search Alumnx Jobs for "${kw}" roles`)
                            }
                          />
                        )}

                        {/* Message Timestamp */}
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10.5px] text-[#667781] font-mono tabular-nums">
                          <span>{formatTimeShort(msg.createdAt)}</span>
                          {isUser && <CheckCheck className="w-3.5 h-3.5 text-[#0284c7]" />}
                        </div>

                        {/* Inline Feedback & Token/Cost Breakdown on Assistant Turns */}
                        {!isUser && (
                          <MessageFooterMeta
                            message={msg}
                            onFeedback={handleFeedbackClick}
                            submittingFeedback={feedbackBusyId === msg.id}
                          />
                        )}
                      </div>
                    </div>

                    {/* Smart Contextual Follow-Up Suggestions under latest reply */}
                    {isLastAssistant &&
                      !sending &&
                      !uploadingResume &&
                      msg.followUpSuggestions &&
                      msg.followUpSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-1 pt-0.5">
                          {msg.followUpSuggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => onSendMessage(suggestion)}
                              className="px-3 py-1.5 text-[12px] text-[#0d6b5f] bg-white border border-[#0d6b5f]/30 hover:border-[#0d6b5f] hover:bg-[#eef4f3] rounded-md transition-colors cursor-pointer text-left shadow-[0_1px_1px_rgba(17,27,33,0.04)]"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                  </React.Fragment>
                );
              })
            )}

            {(sending || uploadingResume) && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#e5e7eb]/70 rounded-lg px-4 py-3 shadow-[0_1px_1.5px_rgba(17,27,33,0.08)]">
                  <p className="text-[13px] text-[#54656f]">
                    {uploadingResume
                      ? 'Analyzing your resume and checking Alumnx Jobs...'
                      : 'Thinking...'}
                  </p>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Composer Bar */}
        <form
          onSubmit={handleSubmit}
          className="px-3 sm:px-5 pt-2 pb-2.5 bg-[#f0f2f5] border-t border-[#d9dee4] shrink-0 space-y-2"
        >
          {/* Voice error notice */}
          {voiceError && (
            <div className="max-w-[820px] mx-auto flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-[#fef2f2] border border-[#fecaca] text-[12px] text-[#991b1b]">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                aria-label="Dismiss voice error"
                className="p-0.5 hover:bg-[#fee2e2] rounded cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Compact Quick Action Prompts when active chat has messages */}
          {messages.length > 0 && (
            <div className="max-w-[820px] mx-auto flex items-center gap-1.5 overflow-x-auto subtle-scroll pb-0.5">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  disabled={sending || uploadingResume || isRecording || isTranscribing}
                  onClick={() => onSendMessage(topic.prompt)}
                  className="px-2.5 py-1 text-[11.5px] font-medium text-[#344054] bg-white border border-[#d9dee4] hover:border-[#0d6b5f] hover:text-[#0d6b5f] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {topic.label}
                </button>
              ))}
            </div>
          )}

          <div className="max-w-[820px] mx-auto flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || uploadingResume || isRecording || isTranscribing}
              title="Attach resume (PDF, DOCX, or TXT)"
              aria-label="Attach resume"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656f] hover:bg-[#e1e5e9] hover:text-[#111b21] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <div className="flex-1 bg-white rounded-2xl border border-[#e2e5e9] px-4 py-2 flex items-center gap-2 focus-within:border-[#0d6b5f]">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  isRecording
                    ? `Recording 0:${String(recordingSeconds).padStart(2, '0')} — tap stop when done`
                    : isTranscribing
                      ? 'Transcribing speech...'
                      : 'Ask about Alumnx programs or attach a resume...'
                }
                disabled={isRecording || isTranscribing}
                className="w-full resize-none bg-transparent text-[14px] text-[#111b21] placeholder:text-[#667781] focus:outline-none max-h-[120px] disabled:opacity-75"
              />
            </div>

            {voiceSupported && (
              <button
                type="button"
                onClick={handleToggleVoice}
                disabled={sending || uploadingResume || isTranscribing}
                title={
                  isRecording
                    ? 'Stop recording and transcribe'
                    : isTranscribing
                      ? 'Transcribing...'
                      : 'Record voice question'
                }
                aria-label={isRecording ? 'Stop recording' : 'Record voice question'}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                  isRecording
                    ? 'bg-[#dc2626] text-white'
                    : isTranscribing
                      ? 'bg-[#eef4f3] text-[#0d6b5f]'
                      : 'text-[#54656f] hover:bg-[#e1e5e9] hover:text-[#111b21]'
                }`}
              >
                {isTranscribing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-3.5 h-3.5 fill-white" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="submit"
              disabled={!inputText.trim() || sending || uploadingResume || isRecording || isTranscribing}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#0d6b5f] hover:bg-[#075e54] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="max-w-[820px] mx-auto text-[11px] text-[#667781] px-12 hidden sm:block">
            Test with your own resume or a sample one (PDF, DOCX, or TXT, up to 5 MB). Shift+Enter for a new line.
          </p>
        </form>
      </section>
    </div>
  );
}
