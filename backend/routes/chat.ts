import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  getAlumnxMcpUrl,
  getGeminiApiKey,
  isSafeHttpUrl,
  MODEL_PRICING,
} from '../config/env.ts';
import { KNOWLEDGE_CHUNKS } from '../data/kbChunks.ts';
import { KNOWLEDGE_BASE_SECTIONS } from '../data/knowledgeBase.ts';
import { GeminiConfigError, transcribeAudioBuffer } from '../services/geminiClient.ts';
import { generateJobPrepKit } from '../services/jobPrepService.ts';
import { processUserChatMessage } from '../services/kbChatService.ts';
import { searchJobsByKeyword } from '../services/mcpJobsClient.ts';
import { processResumeUpload } from '../services/resumeService.ts';
import { asyncRoute } from '../utils/asyncRoute.ts';
import {
  deleteConversationById,
  getConversationById,
  listConversations,
  listSavedJobs,
  recalculateConversationTotals,
  removeSavedJob,
  saveConversation,
  saveJobBookmark,
  updateSavedJob,
} from '../services/store.ts';
import { searchKnowledgeBaseHybrid } from '../services/vectorStore.ts';
import type { ApplicationStatus, Conversation, SavedJob } from '../types.ts';

export const chatRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = new Set([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
    ]);
    const lower = file.originalname.toLowerCase();
    const allowedExt =
      lower.endsWith('.pdf') ||
      lower.endsWith('.docx') ||
      lower.endsWith('.doc') ||
      lower.endsWith('.txt');

    if (allowedMimes.has(file.mimetype) || allowedExt) {
      cb(null, true);
    } else {
      cb(new Error('Please upload a PDF (.pdf), Word (.docx), or text (.txt) resume file.'));
    }
  },
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max voice recording
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').split(';')[0].toLowerCase();
    if (
      mime.startsWith('audio/') ||
      mime === 'video/webm' ||
      /\.(webm|ogg|mp4|m4a|wav|mp3)$/i.test(file.originalname)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported audio format. Please record using your microphone.'));
    }
  },
});

const sendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(4000, 'Message is too long'),
});

const feedbackSchema = z.object({
  messageId: z.string().trim().min(1),
  sentiment: z.enum(['Happy', 'Neutral', 'Not happy']),
  comment: z.string().trim().max(500).optional(),
});

const createConversationSchema = z.object({
  title: z.string().trim().max(120).optional(),
});

const jobSearchSchema = z.object({
  keyword: z.string().trim().min(2).max(120),
});

const updateConversationSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(120, 'Title is too long').optional(),
    pinned: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.pinned !== undefined, {
    message: 'Provide a title or pinned state to update.',
  });

const kbSearchSchema = z.object({
  query: z.string().trim().min(2, 'Enter at least 2 characters').max(300),
  topK: z.number().int().min(1).max(6).optional(),
});

const APPLICATION_STATUS_VALUES = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Archived'] as const;

const saveJobSchema = z.object({
  id: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(180),
  company: z.string().trim().min(1).max(140),
  location: z.string().trim().max(140).default('See job posting'),
  workMode: z.string().trim().max(80).optional(),
  url: z.string().trim().min(1).max(500),
  matchReason: z.string().trim().max(600).default(''),
  missingSkill: z.string().trim().max(160).optional(),
  matchedSkills: z.array(z.string().trim().max(60)).max(12).default([]),
  matchScore: z.number().min(0).max(100).optional(),
  note: z.string().trim().max(400).optional(),
  status: z.enum(APPLICATION_STATUS_VALUES).optional(),
});

const updateSavedJobSchema = z
  .object({
    status: z.enum(APPLICATION_STATUS_VALUES).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.status !== undefined || data.note !== undefined, {
    message: 'Provide a status or note to update.',
  });

const jobPrepSchema = z.object({
  title: z.string().trim().min(1).max(180),
  company: z.string().trim().min(1).max(140),
  location: z.string().trim().max(140).optional(),
  matchReason: z.string().trim().max(600).optional(),
  missingSkill: z.string().trim().max(180).optional(),
  matchedSkills: z.array(z.string().trim().max(60)).max(12).optional(),
  conversationId: z.string().trim().max(120).optional(),
});

chatRouter.get('/config/status', (_req, res) => {
  res.json({
    geminiConfigured: Boolean(getGeminiApiKey()),
    mcpConfigured: Boolean(getAlumnxMcpUrl()),
    pricing: MODEL_PRICING,
  });
});

chatRouter.get('/knowledge-base', (_req, res) => {
  res.json({
    sections: KNOWLEDGE_BASE_SECTIONS,
    totalChunks: KNOWLEDGE_CHUNKS.length,
  });
});

chatRouter.post('/knowledge-base/search', async (req, res) => {
  const parsed = kbSearchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid search query.' });
    return;
  }
  try {
    const result = await searchKnowledgeBaseHybrid(parsed.data.query, parsed.data.topK ?? 4);
    res.json({
      query: parsed.data.query,
      mode: result.mode,
      totalChunks: KNOWLEDGE_CHUNKS.length,
      chunks: result.chunks.map((c) => ({
        id: c.id,
        headingPath: c.headingPath,
        title: c.title,
        content: c.content,
        score: c.score,
        vectorScore: c.vectorScore,
        keywordScore: c.keywordScore,
      })),
      embeddingUsage: result.embeddingUsage || null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Retrieval search failed.';
    res.status(500).json({ error: message });
  }
});

chatRouter.get('/conversations', asyncRoute(async (_req, res) => {
  const conversations = (await listConversations()).map((c) => ({
    id: c.id,
    title: c.title,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    primaryCategory: c.primaryCategory,
    messageCount: c.messageCount,
    queryCount: c.queryCount,
    totalInputTokens: c.totalInputTokens,
    totalOutputTokens: c.totalOutputTokens,
    totalTokens: c.totalTokens,
    totalCostUsd: c.totalCostUsd,
    lastMessagePreview: c.lastMessagePreview,
    latestHumanFeedback: c.latestHumanFeedback,
    latestAiSentiment: c.latestAiSentiment,
    pinned: Boolean(c.pinned),
  }));
  res.json({ conversations });
}));

chatRouter.post('/conversations', asyncRoute(async (req, res) => {
  const parsed = createConversationSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payload.' });
    return;
  }

  const now = new Date().toISOString();
  const conv: Conversation = {
    id: crypto.randomUUID(),
    title: parsed.data.title || 'New conversation',
    createdAt: now,
    updatedAt: now,
    primaryCategory: 'Others',
    messageCount: 0,
    queryCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    lastMessagePreview: 'Start a conversation or upload your resume',
    messages: [],
  };

  await saveConversation(conv);
  res.status(201).json({ conversation: conv });
}));

chatRouter.get('/conversations/:id', asyncRoute(async (req, res) => {
  const conv = await getConversationById(req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  res.json({ conversation: conv });
}));

chatRouter.patch('/conversations/:id', asyncRoute(async (req, res) => {
  const parsed = updateConversationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    return;
  }
  const conv = await getConversationById(req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  if (parsed.data.title !== undefined) {
    conv.title = parsed.data.title;
  }
  if (parsed.data.pinned !== undefined) {
    conv.pinned = parsed.data.pinned;
  }
  await saveConversation(conv);
  res.json({ conversation: conv });
}));

chatRouter.delete('/conversations/:id', asyncRoute(async (req, res) => {
  const deleted = await deleteConversationById(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  res.json({ deleted: true });
}));

chatRouter.post('/conversations/:id/messages', asyncRoute(async (req, res) => {
  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
    return;
  }

  const conv = await getConversationById(req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  try {
    const { userMessage, assistantMessage } = await processUserChatMessage(conv, parsed.data.text);

    if (conv.messages.length === 0) {
      conv.title = parsed.data.text.slice(0, 56) + (parsed.data.text.length > 56 ? '…' : '');
      conv.primaryCategory = assistantMessage.category || 'Others';
    } else if (conv.primaryCategory === 'Others' && assistantMessage.category) {
      conv.primaryCategory = assistantMessage.category;
    }

    conv.messages.push(userMessage, assistantMessage);
    recalculateConversationTotals(conv);
    await saveConversation(conv);

    res.status(201).json({
      conversation: conv,
      userMessage,
      assistantMessage,
    });
  } catch (err: unknown) {
    const status = err instanceof GeminiConfigError ? err.statusCode : 500;
    const message =
      err instanceof Error ? err.message : 'Unable to process your message right now.';
    res.status(status).json({ error: message });
  }
}));

chatRouter.post(
  '/conversations/:id/resume',
  (req, res, next) => {
    upload.single('resume')(req, res, (uploadErr: unknown) => {
      if (uploadErr) {
        const msg =
          uploadErr instanceof Error ? uploadErr.message : 'Resume file upload failed.';
        res.status(400).json({ error: msg });
        return;
      }
      next();
    });
  },
  asyncRoute(async (req, res) => {
    const conv = await getConversationById(req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF, DOCX, or TXT resume file to upload.' });
      return;
    }

    try {
      const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 500) : undefined;
      const { userMessage, assistantMessage } = await processResumeUpload({
        conversationId: conv.id,
        fileName: file.originalname.replace(/[^\w.\- ()]/g, '_').slice(0, 120),
        mimeType: file.mimetype,
        buffer: file.buffer,
        note,
      });

      if (conv.messages.length === 0) {
        conv.title = `Resume: ${file.originalname.slice(0, 42)}`;
        conv.primaryCategory = 'Job Opportunities';
      }

      conv.messages.push(userMessage, assistantMessage);
      recalculateConversationTotals(conv);
      await saveConversation(conv);

      res.status(201).json({
        conversation: conv,
        userMessage,
        assistantMessage,
      });
    } catch (err: unknown) {
      const status = err instanceof GeminiConfigError ? err.statusCode : 500;
      const message =
        err instanceof Error ? err.message : 'Unable to analyze your resume right now.';
      res.status(status).json({ error: message });
    }
  })
);

chatRouter.post('/conversations/:id/feedback', asyncRoute(async (req, res) => {
  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid feedback.' });
    return;
  }

  const conv = await getConversationById(req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const targetMsg = conv.messages.find(
    (m) => m.id === parsed.data.messageId && m.role === 'assistant'
  );
  if (!targetMsg) {
    res.status(404).json({ error: 'Assistant message not found.' });
    return;
  }

  targetMsg.feedback = {
    sentiment: parsed.data.sentiment,
    source: 'Human Provided',
    comment: parsed.data.comment,
    submittedAt: new Date().toISOString(),
  };

  recalculateConversationTotals(conv);
  await saveConversation(conv);

  res.json({
    message: targetMsg,
    conversation: conv,
  });
}));

chatRouter.post('/jobs/search', async (req, res) => {
  const parsed = jobSearchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid keyword.' });
    return;
  }
  const result = await searchJobsByKeyword(parsed.data.keyword);
  res.json(result);
});

chatRouter.get('/jobs/saved', asyncRoute(async (_req, res) => {
  res.json({ jobs: await listSavedJobs() });
}));

chatRouter.post('/jobs/saved', asyncRoute(async (req, res) => {
  const parsed = saveJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid job data.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.url)) {
    res.status(400).json({ error: 'Only valid http/https job URLs can be saved.' });
    return;
  }
  const savedJob: SavedJob = {
    ...parsed.data,
    status: (parsed.data.status || 'Saved') as ApplicationStatus,
    source: 'alumnx_mcp',
    savedAt: new Date().toISOString(),
  };
  await saveJobBookmark(savedJob);
  res.status(201).json({ job: savedJob, jobs: await listSavedJobs() });
}));

chatRouter.patch('/jobs/saved/:id', asyncRoute(async (req, res) => {
  const parsed = updateSavedJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid job update.' });
    return;
  }
  const updated = await updateSavedJob(req.params.id, {
    status: parsed.data.status as ApplicationStatus | undefined,
    note: parsed.data.note,
  });
  if (!updated) {
    res.status(404).json({ error: 'Saved job not found.' });
    return;
  }
  res.json({ job: updated, jobs: await listSavedJobs() });
}));

chatRouter.delete('/jobs/saved/:id', asyncRoute(async (req, res) => {
  const removed = await removeSavedJob(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Saved job not found.' });
    return;
  }
  res.json({ deleted: true, jobs: await listSavedJobs() });
}));

chatRouter.post('/jobs/prep', async (req, res) => {
  const parsed = jobPrepSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid job details.' });
    return;
  }
  try {
    const conv = parsed.data.conversationId
      ? await getConversationById(parsed.data.conversationId)
      : undefined;
    const latestResumeMsg = conv
      ? [...conv.messages].reverse().find((m) => m.resumeAnalysis)
      : undefined;

    const plan = await generateJobPrepKit({
      jobTitle: parsed.data.title,
      company: parsed.data.company,
      location: parsed.data.location,
      matchReason: parsed.data.matchReason,
      missingSkill: parsed.data.missingSkill,
      matchedSkills: parsed.data.matchedSkills,
      resumeAnalysis: latestResumeMsg?.resumeAnalysis,
    });
    res.json({ plan });
  } catch (err: unknown) {
    const status = err instanceof GeminiConfigError ? err.statusCode : 500;
    const message =
      err instanceof Error ? err.message : 'Unable to generate interview prep right now.';
    res.status(status).json({ error: message });
  }
});

chatRouter.post('/transcribe', (req, res) => {
  audioUpload.single('audio')(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      const msg = uploadErr instanceof Error ? uploadErr.message : 'Audio upload failed.';
      res.status(400).json({ error: msg });
      return;
    }
    const file = req.file;
    if (!file || file.buffer.length === 0) {
      res.status(400).json({ error: 'No audio recording received. Please try speaking again.' });
      return;
    }
    try {
      const mime = file.mimetype === 'video/webm' ? 'audio/webm' : file.mimetype;
      const result = await transcribeAudioBuffer(file.buffer, mime);
      if (!result.text) {
        res.status(422).json({ error: 'Could not detect clear speech. Please try again.' });
        return;
      }
      res.json(result);
    } catch (err: unknown) {
      const status = err instanceof GeminiConfigError ? err.statusCode : 500;
      const message =
        err instanceof Error ? err.message : 'Unable to transcribe audio right now.';
      res.status(status).json({ error: message });
    }
  });
});
