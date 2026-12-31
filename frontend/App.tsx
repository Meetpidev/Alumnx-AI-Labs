import { Menu, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  createConversation,
  deleteConversation,
  deleteSavedJob,
  fetchAnalytics,
  fetchConfigStatus,
  fetchConversation,
  fetchConversations,
  fetchKnowledgeBase,
  fetchSavedJobs,
  renameConversation,
  saveJob,
  sendChatMessage,
  submitFeedback,
  togglePinConversation,
  updateSavedJobDetails,
  uploadResume,
} from './api/client.ts';
import { AnalyticsDashboard } from './components/AnalyticsDashboard.tsx';
import { ArchitectureView } from './components/ArchitectureView.tsx';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { JobPrepDrawer } from './components/JobPrepDrawer.tsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.tsx';
import { ProgramCompareDrawer } from './components/ProgramCompareDrawer.tsx';
import { SavedJobsDrawer } from './components/SavedJobsDrawer.tsx';
import type {
  AnalyticsOverview,
  ApplicationStatus,
  ConfigStatus,
  ConversationDetail,
  ConversationSummary,
  JobRecommendation,
  KnowledgeBaseSection,
  SavedJob,
  SentimentLabel,
} from './types.ts';

type ActiveTab = 'chat' | 'analytics' | 'kb' | 'architecture';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'kb', label: 'Knowledge Base' },
  { id: 'architecture', label: 'Architecture' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationDetail | null>(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [analyticsRange, setAnalyticsRange] = useState<'7d' | '30d' | 'all'>('all');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsOverview | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [kbSections, setKbSections] = useState<KnowledgeBaseSection[]>([]);
  const [kbTotalChunks, setKbTotalChunks] = useState<number>(36);
  const [loadingKb, setLoadingKb] = useState(false);

  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [programsDrawerOpen, setProgramsDrawerOpen] = useState(false);
  const [prepJob, setPrepJob] = useState<JobRecommendation | null>(null);

  const syncConversationIntoList = useCallback((conv: ConversationDetail) => {
    const summary: ConversationSummary = {
      id: conv.id,
      title: conv.title,
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
      primaryCategory: conv.primaryCategory,
      messageCount: conv.messageCount,
      queryCount: conv.queryCount,
      totalInputTokens: conv.totalInputTokens,
      totalOutputTokens: conv.totalOutputTokens,
      totalTokens: conv.totalTokens,
      totalCostUsd: conv.totalCostUsd,
      lastMessagePreview: conv.lastMessagePreview,
      latestHumanFeedback: conv.latestHumanFeedback,
      latestAiSentiment: conv.latestAiSentiment,
      pinned: Boolean(conv.pinned),
    };
    setConversations((prev) => {
      const rest = prev.filter((c) => c.id !== conv.id);
      return [summary, ...rest].sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        if (pinDiff !== 0) return pinDiff;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    });
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [cfg, list, saved] = await Promise.all([
        fetchConfigStatus(),
        fetchConversations(),
        fetchSavedJobs().catch(() => [] as SavedJob[]),
      ]);
      setConfig(cfg);
      setConversations(list);
      setSavedJobs(saved);
      if (list.length > 0) {
        setLoadingConversation(true);
        const detail = await fetchConversation(list[0].id);
        setActiveConversation(detail);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoadingList(false);
      setLoadingConversation(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const loadAnalytics = useCallback(async (range: '7d' | '30d' | 'all') => {
    setLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      const overview = await fetchAnalytics(range);
      setAnalyticsData(overview);
    } catch (err) {
      setAnalyticsError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalytics(analyticsRange);
    }
  }, [activeTab, analyticsRange, loadAnalytics]);

  useEffect(() => {
    if (activeTab === 'kb' && kbSections.length === 0) {
      setLoadingKb(true);
      fetchKnowledgeBase()
        .then((res) => {
          setKbSections(res.sections);
          setKbTotalChunks(res.totalChunks);
        })
        .catch(() => {})
        .finally(() => setLoadingKb(false));
    }
  }, [activeTab, kbSections.length]);

  const handleSelectConversation = async (id: string) => {
    setChatError(null);
    setLoadingConversation(true);
    try {
      const detail = await fetchConversation(id);
      setActiveConversation(detail);
      setActiveTab('chat');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to open conversation.');
    } finally {
      setLoadingConversation(false);
    }
  };

  const ensureActiveConversation = async (): Promise<ConversationDetail> => {
    if (activeConversation) return activeConversation;
    const created = await createConversation();
    setActiveConversation(created);
    syncConversationIntoList(created);
    return created;
  };

  const handleNewConversation = async () => {
    setChatError(null);
    setActiveTab('chat');
    try {
      const created = await createConversation();
      setActiveConversation(created);
      syncConversationIntoList(created);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to create conversation.');
    }
  };

  const handleRenameConversation = async (id: string, title: string) => {
    try {
      const updated = await renameConversation(id, title);
      if (activeConversation?.id === id) {
        setActiveConversation(updated);
      }
      syncConversationIntoList(updated);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to rename conversation.');
    }
  };

  const handleTogglePinConversation = async (id: string, pinned: boolean) => {
    try {
      const updated = await togglePinConversation(id, pinned);
      if (activeConversation?.id === id) {
        setActiveConversation(updated);
      }
      syncConversationIntoList(updated);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to pin conversation.');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await deleteConversation(id);
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConversation?.id === id) {
          if (next.length > 0) {
            fetchConversation(next[0].id).then(setActiveConversation).catch(() => setActiveConversation(null));
          } else {
            setActiveConversation(null);
          }
        }
        return next;
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to delete conversation.');
    }
  };

  const savedJobKeys = new Set<string>();
  for (const j of savedJobs) {
    savedJobKeys.add(j.id);
    savedJobKeys.add(j.url);
  }

  const handleToggleSaveJob = async (job: JobRecommendation) => {
    try {
      const existing = savedJobs.find((s) => s.id === job.id || s.url === job.url);
      if (existing) {
        const next = await deleteSavedJob(existing.id);
        setSavedJobs(next);
      } else {
        const next = await saveJob(job);
        setSavedJobs(next);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to update saved jobs.');
    }
  };

  const handleUpdateSavedJob = async (
    id: string,
    updates: { status?: ApplicationStatus; note?: string }
  ) => {
    try {
      const next = await updateSavedJobDetails(id, updates);
      setSavedJobs(next);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to update saved job.');
    }
  };

  const handleRemoveSavedJob = async (id: string) => {
    try {
      const next = await deleteSavedJob(id);
      setSavedJobs(next);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to remove saved job.');
    }
  };

  const handleSendMessage = async (text: string) => {
    setChatError(null);
    setSending(true);
    let conv: ConversationDetail | null = null;
    const tempId = `temp-${Date.now()}`;
    try {
      conv = await ensureActiveConversation();
      const optimisticMsg = {
        id: tempId,
        conversationId: conv.id,
        role: 'user' as const,
        content: text,
        createdAt: new Date().toISOString(),
      };
      setActiveConversation((prev) =>
        prev && prev.id === conv!.id
          ? {
              ...prev,
              title: prev.messages.length === 0 ? text.slice(0, 56) : prev.title,
              messages: [...prev.messages, optimisticMsg],
            }
          : prev
      );
      const result = await sendChatMessage(conv.id, text);
      setActiveConversation(result.conversation);
      syncConversationIntoList(result.conversation);
    } catch (err) {
      if (conv) {
        setActiveConversation((prev) =>
          prev && prev.id === conv!.id
            ? { ...prev, messages: prev.messages.filter((m) => m.id !== tempId) }
            : prev
        );
      }
      setChatError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleUploadResume = async (file: File, note?: string) => {
    setChatError(null);
    setUploadingResume(true);
    let conv: ConversationDetail | null = null;
    const tempId = `temp-resume-${Date.now()}`;
    try {
      conv = await ensureActiveConversation();
      const optimisticMsg = {
        id: tempId,
        conversationId: conv.id,
        role: 'user' as const,
        content: note || `Please review my resume (${file.name}) and suggest relevant job opportunities.`,
        createdAt: new Date().toISOString(),
        attachment: {
          fileName: file.name,
          fileSizeBytes: file.size,
          mimeType: file.type,
        },
      };
      setActiveConversation((prev) =>
        prev && prev.id === conv!.id
          ? { ...prev, messages: [...prev.messages, optimisticMsg] }
          : prev
      );
      const result = await uploadResume(conv.id, file, note);
      setActiveConversation(result.conversation);
      syncConversationIntoList(result.conversation);
    } catch (err) {
      if (conv) {
        setActiveConversation((prev) =>
          prev && prev.id === conv!.id
            ? { ...prev, messages: prev.messages.filter((m) => m.id !== tempId) }
            : prev
        );
      }
      setChatError(err instanceof Error ? err.message : 'Failed to analyze resume.');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmitFeedback = async (
    messageId: string,
    sentiment: SentimentLabel,
    comment?: string
  ) => {
    if (!activeConversation) return;
    setChatError(null);
    try {
      const result = await submitFeedback(activeConversation.id, messageId, sentiment, comment);
      setActiveConversation(result.conversation);
      syncConversationIntoList(result.conversation);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Failed to save feedback.');
    }
  };

  const handleAskFromKb = async (question: string) => {
    setActiveTab('chat');
    setChatError(null);
    setSending(true);
    let created: ConversationDetail | null = null;
    const tempId = `temp-kb-${Date.now()}`;
    try {
      created = await createConversation(question.slice(0, 56));
      setActiveConversation({
        ...created,
        messages: [
          {
            id: tempId,
            conversationId: created.id,
            role: 'user',
            content: question,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      syncConversationIntoList(created);
      const result = await sendChatMessage(created.id, question);
      setActiveConversation(result.conversation);
      syncConversationIntoList(result.conversation);
    } catch (err) {
      if (created) {
        setActiveConversation((prev) =>
          prev && prev.id === created!.id
            ? { ...prev, messages: prev.messages.filter((m) => m.id !== tempId) }
            : prev
        );
      }
      setChatError(err instanceof Error ? err.message : 'Failed to ask question.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-dvh w-full bg-[#f6f7f9] text-[#111827] overflow-hidden">
      {/* Top Bar Contract: 3 zones — Wordmark / 4 nav links / 1 primary action */}
      <header className="bg-white h-14 px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className="font-display font-bold text-[17px] tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Alumnx AI Labs
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#0d6b5f]' : 'text-[#475467] hover:text-[#111827]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#0d6b5f]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleNewConversation}
            className="px-4 py-1.5 text-[13px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Chat
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#475467] hover:text-[#111827] rounded-md cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <nav className="md:hidden bg-white border-t border-[#e4e7ec] px-4 py-2 flex flex-wrap gap-1 shrink-0">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 text-[13px] font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  isActive ? 'bg-[#eef4f3] text-[#0d6b5f]' : 'text-[#475467]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Main Content */}
      <main className="flex flex-1 min-h-0 overflow-hidden">
        {activeTab === 'chat' && (
          <ChatWorkspace
            conversations={conversations}
            activeConversation={activeConversation}
            config={config}
            savedJobsCount={savedJobs.length}
            savedJobKeys={savedJobKeys}
            loadingList={loadingList}
            loadingConversation={loadingConversation}
            sending={sending}
            uploadingResume={uploadingResume}
            error={chatError}
            onDismissError={() => setChatError(null)}
            onSelectConversation={handleSelectConversation}
            onNewConversation={handleNewConversation}
            onRenameConversation={handleRenameConversation}
            onTogglePinConversation={handleTogglePinConversation}
            onDeleteConversation={handleDeleteConversation}
            onSendMessage={handleSendMessage}
            onUploadResume={handleUploadResume}
            onSubmitFeedback={handleSubmitFeedback}
            onToggleSaveJob={handleToggleSaveJob}
            onOpenSavedJobs={() => setSavedDrawerOpen(true)}
            onOpenPrograms={() => setProgramsDrawerOpen(true)}
            onOpenPrep={(job) => setPrepJob(job)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            data={analyticsData}
            range={analyticsRange}
            loading={loadingAnalytics}
            error={analyticsError}
            onChangeRange={setAnalyticsRange}
            onRefresh={() => loadAnalytics(analyticsRange)}
            onOpenConversation={handleSelectConversation}
            onStartChat={handleNewConversation}
          />
        )}

        {activeTab === 'kb' && (
          <KnowledgeBaseView
            sections={kbSections}
            totalChunks={kbTotalChunks}
            loading={loadingKb}
            onAskQuestion={handleAskFromKb}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView config={config} />}
      </main>

      <SavedJobsDrawer
        open={savedDrawerOpen}
        jobs={savedJobs}
        onClose={() => setSavedDrawerOpen(false)}
        onRemove={handleRemoveSavedJob}
        onUpdateJob={handleUpdateSavedJob}
        onOpenPrep={(job) => setPrepJob(job)}
      />

      <ProgramCompareDrawer
        open={programsDrawerOpen}
        onClose={() => setProgramsDrawerOpen(false)}
        onAskQuestion={handleSendMessage}
      />

      <JobPrepDrawer
        job={prepJob}
        conversationId={activeConversation?.id}
        hasResumeContext={Boolean(activeConversation?.messages.some((m) => m.resumeAnalysis))}
        onClose={() => setPrepJob(null)}
      />
    </div>
  );
}
