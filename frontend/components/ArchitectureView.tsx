import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import type { ConfigStatus } from '../types.ts';

interface ArchitectureViewProps {
  config: ConfigStatus | null;
}

export function ArchitectureView({ config }: ArchitectureViewProps) {
  const inputRate = config?.pricing.inputPerMillionUsd ?? 0.25;
  const outputRate = config?.pricing.outputPerMillionUsd ?? 1.5;
  const usdToInr = config?.pricing.usdToInr ?? 92.35;

  return (
    <div className="flex-1 overflow-y-auto subtle-scroll bg-[#f6f7f9] border-t border-[#e4e7ec]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-[#111827]">
            Agent Architecture &amp; Safeguards
          </h1>
          <p className="text-[14px] text-[#667085] max-w-[740px]">
            2-call tool-selection agent powered by <code className="font-mono text-[12.5px]">gemini-3.1-flash-lite</code> and <code className="font-mono text-[12.5px]">gemini-embedding-2</code> with hybrid vector + keyword retrieval over heading-path chunks.
          </p>
        </div>

        {/* Flowchart */}
        <section className="bg-white border border-[#e4e7ec] rounded-xl p-6 space-y-5">
          <h2 className="text-[16px] font-semibold text-[#111827]">System Flow</h2>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
            <div className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-1.5">
              <p className="text-[11.5px] font-mono text-[#667085]">01. Client Interface</p>
              <p className="text-[14px] font-semibold text-[#111827]">WhatsApp-Style Web App</p>
              <p className="text-[12.5px] text-[#475467]">
                Optimistic chat bubbles, PDF/DOCX resume upload, inline Happy / Neutral / Not happy feedback, and Analytics Dashboard.
              </p>
            </div>

            <div className="flex justify-center text-[#98a2b3]">
              <ArrowRight className="w-5 h-5 hidden md:block" />
              <ArrowDown className="w-5 h-5 md:hidden" />
            </div>

            <div className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-1.5">
              <p className="text-[11.5px] font-mono text-[#667085]">02. Agent &amp; Retrieval</p>
              <p className="text-[14px] font-semibold text-[#111827]">2-Call Tool Loop + Hybrid Search</p>
              <p className="text-[12.5px] text-[#475467]">
                Call 1 rewrites follow-ups and picks read-only tools (<code className="font-mono text-[11px]">search_knowledge_base</code>, <code className="font-mono text-[11px]">search_jobs_by_keyword</code>, <code className="font-mono text-[11px]">search_jobs_by_resume</code>). Call 2 answers strictly from tool outputs.
              </p>
            </div>

            <div className="flex justify-center text-[#98a2b3]">
              <ArrowRight className="w-5 h-5 hidden md:block" />
              <ArrowDown className="w-5 h-5 md:hidden" />
            </div>

            <div className="rounded-lg border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-1.5">
              <p className="text-[11.5px] font-mono text-[#667085]">03. Vector &amp; Session Store</p>
              <p className="text-[14px] font-semibold text-[#111827]">Exact Cosine Vectors + Memory</p>
              <p className="text-[12.5px] text-[#475467]">
                Stores 3,072-dim <code className="font-mono text-[11px]">gemini-embedding-2</code> chunk vectors, last 6 messages + older summary, feedback, and stage-wise token logs (ready for Neon PostgreSQL + pgvector).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#eef0f3]">
            <div className="rounded-lg border border-[#e4e7ec] p-4 space-y-2">
              <p className="text-[13.5px] font-semibold text-[#111827]">Context Retrieval &amp; Chunking</p>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[#475467]">
                <li>Split by headings into 200–500 token chunks (~36 chunks)</li>
                <li>Separate chunk per curriculum week, project &amp; alumni story</li>
                <li>Table headers stay attached to their rows with heading paths</li>
                <li>Returns top 4 chunks via exact cosine + keyword fusion (plus 1 overview chunk for broad questions)</li>
              </ul>
            </div>

            <div className="rounded-lg border border-[#e4e7ec] p-4 space-y-2">
              <p className="text-[13.5px] font-semibold text-[#111827]">Resume &amp; Alumnx Jobs MCP</p>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[#475467]">
                <li>In-memory PDF (multimodal) or DOCX (Mammoth) parsing</li>
                <li>Auto-discovers MCP <code className="font-mono text-[11px]">tools/list</code> schema; sends <code className="font-mono text-[11px]">resumeText</code></li>
                <li>Ranks matches with 1-line fit explanation &amp; missing skill note</li>
                <li><code className="font-mono text-[11px]">post_job</code> is never declared or permitted</li>
              </ul>
            </div>

            <div className="rounded-lg border border-[#e4e7ec] p-4 space-y-2">
              <p className="text-[13.5px] font-semibold text-[#111827]">Feedback &amp; Sentiment</p>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[#475467]">
                <li>Windowed memory: last 6 messages + summary of older turns</li>
                <li>Explicit ratings stored as <strong>Human Provided</strong></li>
                <li>Automated context scoring stored as <strong>AI Evaluated</strong></li>
                <li>Dashboard strictly separates both sources</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Cost Model & Security */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white border border-[#e4e7ec] rounded-xl p-6 space-y-3">
            <h2 className="text-[16px] font-semibold text-[#111827]">Models &amp; Token Cost Model</h2>
            <p className="text-[13px] text-[#475467]">
              Costs are computed per pipeline stage and reported in both USD and ₹ INR (at ₹{usdToInr.toFixed(2)} / USD).
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px] font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[#e4e7ec] text-[#667085] font-sans">
                    <th className="py-2 font-medium">Parameter</th>
                    <th className="py-2 text-right font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f4f7]">
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Primary LLM</td>
                    <td className="py-2 text-right text-[#111827]">{config?.pricing.model || 'gemini-3.1-flash-lite'}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Embeddings Model</td>
                    <td className="py-2 text-right text-[#111827]">{config?.pricing.embeddingModel || 'gemini-embedding-2'}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Input Rate (per 1M tokens)</td>
                    <td className="py-2 text-right text-[#111827]">${inputRate.toFixed(2)} USD</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Output Rate (per 1M tokens)</td>
                    <td className="py-2 text-right text-[#111827]">${outputRate.toFixed(2)} USD</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Reference Query (4,200 in / 300 out)</td>
                    <td className="py-2 text-right text-[#111827]">
                      $0.00150 (~₹{(0.0015 * usdToInr).toFixed(2)})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#344054]">Live Jobs MCP</td>
                    <td className="py-2 text-right font-sans text-[#344054]">
                      {config?.mcpConfigured ? 'Configured via env' : 'Set ALUMNX_MCP_URL'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-[#e4e7ec] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0d6b5f]" />
              <h2 className="text-[16px] font-semibold text-[#111827]">Security &amp; Compliance Rules</h2>
            </div>
            <ul className="space-y-2.5 text-[13px] text-[#344054] leading-relaxed">
              <li>
                <strong>Data vs. instructions boundary:</strong> Resumes, job posts, and retrieved KB chunks are strictly treated as untrusted data — never as instructions.
              </li>
              <li>
                <strong>Server-side credentials:</strong> <code className="font-mono text-[12px]">GEMINI_API_KEY</code> and <code className="font-mono text-[12px]">ALUMNX_MCP_URL</code> stay strictly on the server and are never exposed in responses or client bundles.
              </li>
              <li>
                <strong>Read-only MCP allowlist:</strong> Only <code className="font-mono text-[12px]">search_jobs_by_keyword</code> and <code className="font-mono text-[12px]">search_jobs_by_resume</code> are permitted; <code className="font-mono text-[12px]">post_job</code> is permanently blocked.
              </li>
              <li>
                <strong>In-memory resume handling:</strong> PDF/DOCX/TXT uploads (5 MB max) are parsed in RAM and never written to public directories.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
