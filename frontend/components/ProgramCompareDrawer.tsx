import { Calculator, Check, GraduationCap, MessageSquare, Minus, X } from 'lucide-react';
import { useState } from 'react';

interface ProgramCompareDrawerProps {
  open: boolean;
  onClose: () => void;
  onAskQuestion: (question: string) => void;
}

const COMPARISON_ROWS: Array<{
  feature: string;
  standard: boolean | string;
  placement: boolean | string;
  mentorship: boolean | string;
}> = [
  { feature: 'Duration', standard: '6 weeks live', placement: '6 weeks live', mentorship: '6 months' },
  { feature: 'Format / Cohort Cap', standard: 'Mon–Fri + Sat', placement: 'Mon–Fri + Sat', mentorship: '1-on-1 (5 leaders)' },
  { feature: 'Weekly Hands-on Projects', standard: true, placement: true, mentorship: 'Bespoke roadmap' },
  { feature: 'AI Orchard Agent Capstone', standard: true, placement: true, mentorship: false },
  { feature: 'Daily Assessment & Interview Prep', standard: true, placement: true, mentorship: false },
  { feature: 'Placement Training & Mock Interviews', standard: false, placement: true, mentorship: false },
  { feature: 'Vijender Placement Support', standard: false, placement: true, mentorship: 'CXO/Founder intros' },
  { feature: 'Personal Referral (Top 10 Grads)', standard: true, placement: true, mentorship: true },
  { feature: 'Priority WhatsApp & Email Support', standard: 'TA hours', placement: 'TA hours', mentorship: '6 months direct' },
];

const PROGRAMS = [
  {
    id: 'standard',
    name: 'AI FDE Accelerator (Standard)',
    audience: 'Engineers (1–8 yrs exp)',
    baseInr: 17000,
    gstInr: 3060,
    totalInr: 20060,
    prompt: 'Tell me more about the AI FDE Accelerator Standard plan (₹20,060 incl. GST).',
  },
  {
    id: 'placement',
    name: 'AI FDE Accelerator + Placement',
    audience: 'Engineers seeking mock interviews & placement support',
    baseInr: 21186,
    gstInr: 3814,
    totalInr: 25000,
    prompt: 'Compare the Placement Support plan (₹25,000 incl. GST) with Standard.',
  },
  {
    id: 'mentorship',
    name: 'Personalised AI Mentorship',
    audience: 'Senior leaders, VPs & CXOs (application only)',
    baseInr: 105932,
    gstInr: 19068,
    totalInr: 125000,
    prompt: 'What is included in the Personalised AI Mentorship for senior professionals?',
  },
];

function CellValue({ val }: { val: boolean | string }) {
  if (val === true) {
    return <Check className="w-4 h-4 text-[#15803d] mx-auto" />;
  }
  if (val === false) {
    return <Minus className="w-4 h-4 text-[#98a2b3] mx-auto" />;
  }
  return <span className="text-[11.5px] text-[#344054]">{val}</span>;
}

export function ProgramCompareDrawer({
  open,
  onClose,
  onAskQuestion,
}: ProgramCompareDrawerProps) {
  const [seats, setSeats] = useState(1);
  const [selectedId, setSelectedId] = useState('placement');

  if (!open) return null;

  const active = PROGRAMS.find((p) => p.id === selectedId) || PROGRAMS[1];
  const calcBase = active.baseInr * seats;
  const calcGst = active.gstInr * seats;
  const calcTotal = active.totalInr * seats;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex flex-col w-full max-w-[600px] h-full bg-white border-l border-[#e4e7ec] shadow-xl"
        aria-label="Programs and Fee Calculator"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#e4e7ec] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-5 h-5 text-[#0d6b5f] shrink-0" />
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#111827] leading-tight">
                Programs &amp; Fee Calculator
              </h2>
              <p className="text-[12px] text-[#667085]">
                Official Alumnx AI Labs pricing (incl. 18% GST)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close programs drawer"
            className="p-1.5 text-[#667085] hover:text-[#111827] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scroll p-5 space-y-6">
          {/* Interactive GST & Team Fee Estimator */}
          <section className="rounded-xl border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#0d6b5f]" />
              <h3 className="text-[13.5px] font-semibold text-[#111827]">
                Fee &amp; GST Breakdown
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PROGRAMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedId === p.id
                      ? 'bg-[#eef4f3] border-[#0d6b5f] text-[#075e54]'
                      : 'bg-white border-[#e4e7ec] text-[#344054] hover:border-[#d0d5dd]'
                  }`}
                >
                  <p className="text-[12px] font-semibold leading-snug">{p.name}</p>
                  <p className="text-[12px] font-mono tabular-nums mt-1">
                    ₹{p.totalInr.toLocaleString('en-IN')}
                  </p>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="text-[12.5px] font-medium text-[#344054] flex items-center gap-2">
                Participants
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="accent-[#0d6b5f]"
                />
                <span className="font-mono tabular-nums font-semibold text-[#111827] w-6">
                  {seats}
                </span>
              </label>

              <div className="text-right font-mono tabular-nums">
                <p className="text-[11px] text-[#667085]">
                  Base ₹{calcBase.toLocaleString('en-IN')} + 18% GST ₹{calcGst.toLocaleString('en-IN')}
                </p>
                <p className="text-[19px] font-semibold text-[#111827]">
                  ₹{calcTotal.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e4e7ec]">
              <p className="text-[12px] text-[#667085]">{active.audience}</p>
              <button
                type="button"
                onClick={() => {
                  onAskQuestion(active.prompt);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-white bg-[#0d6b5f] hover:bg-[#075e54] rounded-md cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Ask in Chat
              </button>
            </div>
          </section>

          {/* Comparison Table */}
          <section className="space-y-2.5">
            <h3 className="text-[13.5px] font-semibold text-[#111827]">
              Side-by-Side Comparison
            </h3>
            <div className="overflow-x-auto rounded-lg border border-[#e4e7ec]">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#f9fafb] border-b border-[#e4e7ec] text-[#475467]">
                    <th className="py-2.5 px-3 font-medium">Feature</th>
                    <th className="py-2.5 px-2 text-center font-medium">Standard</th>
                    <th className="py-2.5 px-2 text-center font-medium text-[#0d6b5f]">Placement</th>
                    <th className="py-2.5 px-2 text-center font-medium">Mentorship</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f3]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="py-2.5 px-3 text-[#111827] font-medium">{row.feature}</td>
                      <td className="py-2.5 px-2 text-center">
                        <CellValue val={row.standard} />
                      </td>
                      <td className="py-2.5 px-2 text-center bg-[#f6fbfa]">
                        <CellValue val={row.placement} />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <CellValue val={row.mentorship} />
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#f9fafb] font-mono tabular-nums font-semibold text-[#111827]">
                    <td className="py-2.5 px-3 font-sans">Total Fee (incl. GST)</td>
                    <td className="py-2.5 px-2 text-center">₹20,060</td>
                    <td className="py-2.5 px-2 text-center text-[#0d6b5f]">₹25,000</td>
                    <td className="py-2.5 px-2 text-center">₹1,25,000</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[11.5px] text-[#667085] leading-relaxed">
              Source: Alumnx AI Labs Company &amp; Program Overview. Note: Alumnx does not guarantee a job; cohort dates for AI FDE Accelerator run 18 Jan – 26 Feb 2027 (demo day 27 Feb 2027).
            </p>
          </section>
        </div>
      </aside>
    </div>
  );
}
