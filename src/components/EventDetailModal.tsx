import { X, Calendar, MapPin, AlertTriangle, TrendingUp, Sparkles, CheckCircle2, ChevronRight, BarChart2 } from "lucide-react";
import { Event, Expense, Income, FinancialHealth } from "../types";
import { formatCurrency, formatDate } from "../utils/format";

interface EventDetailModalProps {
  event: Event;
  expenses: Expense[];
  incomes: Income[];
  onClose: () => void;
}

export default function EventDetailModal({ event, expenses, incomes, onClose }: EventDetailModalProps) {
  // Filter records belonging to this specific event
  const eventExpenses = expenses.filter(e => e.eventId === event.id && e.status === "Approved");
  const eventIncomes = incomes.filter(i => i.eventId === event.id && i.status === "Approved");

  // Sum calculations
  const totalRealisasi = eventExpenses.reduce((sum, item) => sum + item.amount, 0);
  const currentRevenue = eventIncomes.reduce((sum, item) => sum + item.amount, 0);

  const remainingBudget = event.budgetLimit - totalRealisasi;
  const budgetUtilizationPercent = event.budgetLimit > 0 
    ? Math.round((totalRealisasi / event.budgetLimit) * 100) 
    : 0;

  // Realized profit calculation
  const realizedProfit = currentRevenue - totalRealisasi;

  // Automated financial health detection
  let financialHealth: FinancialHealth = "Safe";
  let healthMessage = "Keuangan event dalam kondisi aman & terkontrol.";
  let healthBadgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

  if (budgetUtilizationPercent > 90 || remainingBudget < 0) {
    financialHealth = "Critical";
    healthMessage = "WARNING: Anggaran melebihi batas (Overbudget)! Evaluasi pengeluaran segera.";
    healthBadgeColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
  } else if (budgetUtilizationPercent > 75) {
    financialHealth = "Warning";
    healthMessage = "Perhatian: Penggunaan anggaran mendekati limit maksimal (>75%).";
    healthBadgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/25";
  }

  // Pre-calculated stats
  const estimatedProfitDefault = event.targetRevenue - event.budgetLimit;
  const targetProfitMarginResult = Math.round((estimatedProfitDefault / event.targetRevenue) * 100);

  // Group expenses by category for mini visual allocation list
  const categorySummary: { [key: string]: number } = {};
  eventExpenses.forEach(exp => {
    categorySummary[exp.category] = (categorySummary[exp.category] || 0) + exp.amount;
  });

  const categoriesAllocated = Object.entries(categorySummary).sort((a, b) => b[1] - a[1]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-md" id="event_details_modal">
      <div className="relative w-full max-w-3xl bg-stone-900 border border-stone-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Banner/Header Block */}
        <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/20 p-6 border-b border-stone-800 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                event.status === "Planning" ? "bg-amber-500/20 text-amber-300" :
                event.status === "Running" ? "bg-sky-500/20 text-sky-300 animate-pulse" :
                "bg-emerald-500/20 text-emerald-300"
              }`}>
                ● Event {event.status}
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${healthBadgeColor}`}>
                Health: {financialHealth}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-stone-100">{event.name}</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-400 mt-2 font-mono">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" /> {formatDate(event.date)}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-400" /> {event.location}
              </span>
              <span className="text-stone-500">
                PIC: <strong className="text-stone-300">{event.PIC}</strong>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-stone-950/40 hover:bg-stone-800 border border-stone-800 text-stone-400 hover:text-stone-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Inner Workspace */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
          
          {/* Health Alert Bar */}
          <div className={`p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            financialHealth === "Safe" ? "bg-emerald-500/5 text-emerald-400 border-emerald-500/10" :
            financialHealth === "Warning" ? "bg-amber-500/5 text-amber-300 border-amber-500/10" :
            "bg-rose-500/5 text-rose-300 border-rose-500/10"
          }`}>
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{healthMessage}</span>
            </span>
            <span className="font-mono font-bold">{budgetUtilizationPercent}% Terpakai</span>
          </div>

          {/* Key Financial Ledger Bento-Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-stone-950 p-3 rounded-lg border border-stone-850">
              <span className="text-[10px] text-stone-500 uppercase font-mono">Anggaran Awal</span>
              <p className="text-sm font-bold text-stone-200 font-mono mt-0.5">{formatCurrency(event.budgetLimit)}</p>
            </div>
            <div className="bg-stone-950 p-3 rounded-lg border border-stone-850">
              <span className="text-[10px] text-stone-500 uppercase font-mono">Realisasi Belanja</span>
              <p className="text-sm font-bold text-stone-200 font-mono mt-0.5">{formatCurrency(totalRealisasi)}</p>
            </div>
            <div className="bg-stone-950 p-3 rounded-lg border border-stone-850">
              <span className="text-[10px] text-stone-500 uppercase font-mono">Sisa Anggaran</span>
              <p className={`text-sm font-bold font-mono mt-0.5 ${remainingBudget < 0 ? "text-rose-400" : "text-emerald-400"}`}>
                {formatCurrency(remainingBudget)}
              </p>
            </div>
            <div className="bg-stone-950 p-3 rounded-lg border border-stone-850">
              <span className="text-[10px] text-stone-500 uppercase font-mono">Rencana Margin</span>
              <p className="text-sm font-bold text-blue-400 font-mono mt-0.5">{event.marginTargetPercent}%</p>
            </div>
          </div>

          {/* Budget Progress Meter */}
          <div className="bg-stone-950/40 p-5 rounded-lg border border-stone-850">
            <div className="flex items-center justify-between mb-2 text-xs">
              <span className="text-stone-400 font-medium font-mono">Alokasi & Pemakaian Anggaran</span>
              <span className={`font-bold font-mono ${budgetUtilizationPercent > 85 ? "text-rose-400" : "text-stone-300"}`}>
                {budgetUtilizationPercent}% ({formatCurrency(totalRealisasi)} / {formatCurrency(event.budgetLimit)})
              </span>
            </div>
            <div className="w-full h-3 bg-stone-800 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetUtilizationPercent > 90 ? "bg-rose-500" :
                  budgetUtilizationPercent > 75 ? "bg-amber-500" :
                  "bg-blue-600"
                }`}
                style={{ width: `${Math.min(budgetUtilizationPercent, 100)}%` }}
              ></div>
            </div>
            {budgetUtilizationPercent > 100 && (
              <p className="text-[10px] text-rose-400 mt-2 font-semibold">
                * Anggaran telah melampaui limit sebesar {formatCurrency(Math.abs(remainingBudget))}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Revenue Analytics Block */}
            <div className="bg-stone-950/20 border border-stone-850 rounded-lg p-4 space-y-4">
              <h3 className="text-xs font-semibold uppercase text-stone-400 tracking-wider flex items-center gap-1 border-b border-stone-850 pb-2">
                <TrendingUp className="w-3.5 h-3.5 text-blue-500" /> Analisis Margin Pendapatan
              </h3>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-400">Target Revenue Event</span>
                  <span className="font-mono font-semibold text-stone-200">{formatCurrency(event.targetRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Revenue Masuk (Disetujui)</span>
                  <span className="font-mono font-semibold text-stone-200">{formatCurrency(currentRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Estimasi Laba Bersih</span>
                  <span className="font-mono font-semibold text-blue-400">{formatCurrency(estimatedProfitDefault)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-stone-850 text-stone-300 font-semibold">
                  <span>Realisasi Laba (Saat Ini)</span>
                  <span className={`font-mono ${realizedProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {formatCurrency(realizedProfit)}
                  </span>
                </div>
              </div>

              <div className="bg-stone-900 p-3 rounded-lg border border-stone-850 text-center">
                <span className="text-[10px] text-stone-500 block uppercase font-mono">Presentase Target Margin</span>
                <span className="text-xl font-bold font-display text-blue-400">{targetProfitMarginResult}%</span>
                <p className="text-[9px] text-stone-400 italic mt-0.5">Laba bersih awal ditargetkan Rp {estimatedProfitDefault?.toLocaleString()}</p>
              </div>
            </div>

            {/* Spent Distribution Allocations block */}
            <div className="bg-stone-950/20 border border-stone-850 rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase text-stone-400 tracking-wider flex items-center gap-1 border-b border-stone-850 pb-2">
                <BarChart2 className="w-3.5 h-3.5 text-amber-500" /> Distribusi Pengeluaran Real
              </h3>

              {categoriesAllocated.length === 0 ? (
                <div className="text-center py-8 text-stone-500 text-xs">
                  Belum ada transaksi operasional terlaporkan & disetujui.
                </div>
              ) : (
                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                  {categoriesAllocated.map(([cat, amt]) => {
                    const percentOfUsed = Math.round((amt / totalRealisasi) * 100);
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-stone-300 font-medium">{cat}</span>
                          <span className="text-stone-400 font-mono text-[11px]">
                            {percentOfUsed}% ({formatCurrency(amt)})
                          </span>
                        </div>
                        <div className="w-full h-1 bg-stone-800 rounded-full overflow-hidden">
                          <div 
                            className="bg-purple-500 h-full rounded" 
                            style={{ width: `${percentOfUsed}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Event description block */}
          <div className="bg-stone-950/40 p-4 rounded-lg border border-stone-850 text-xs">
            <span className="text-stone-500 uppercase block font-mono text-[10px] mb-1">Deskripsi Tambahan Event</span>
            <p className="text-stone-300 leading-relaxed font-sans">{event.description}</p>
          </div>

          {/* Mini elegant Gantt Event Timeline Tracker section */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase text-stone-400 tracking-wider">Tahapan Timeline Proyek</h4>
            <div className="grid grid-cols-3 gap-2">
              <div className={`p-2.5 rounded border text-center relative overflow-hidden ${
                event.status === "Planning" 
                  ? "bg-blue-500/10 border-blue-500/40 text-blue-300"
                  : "bg-stone-950/40 border-stone-850/60 text-stone-500"
              }`}>
                <span className="text-[10px] font-mono block">M-3 Tahap</span>
                <span className="text-xs font-bold block mt-1">Sponsor & Rencana</span>
                {event.status !== "Planning" && <div className="absolute top-1 right-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /></div>}
              </div>

              <div className={`p-2.5 rounded border text-center relative overflow-hidden ${
                event.status === "Running" 
                  ? "bg-blue-500/15 border-blue-500/40 text-blue-300 animate-[pulse_2s_infinite]"
                  : "bg-stone-950/40 border-stone-850/60 text-stone-500"
              }`}>
                <span className="text-[10px] font-mono block font-bold">M-1 Hari H</span>
                <span className="text-xs font-bold block mt-1">Produksi & Main</span>
                {event.status === "Finished" && <div className="absolute top-1 right-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /></div>}
              </div>

              <div className={`p-2.5 rounded border text-center relative overflow-hidden ${
                event.status === "Finished" 
                  ? "bg-blue-500/10 border-blue-500/40 text-blue-300"
                  : "bg-stone-950/40 border-stone-850/60 text-stone-500"
              }`}>
                <span className="text-[10px] font-mono block text-center">M+1 Tahap</span>
                <span className="text-xs font-bold block mt-1">Realisasi LPJ</span>
                {event.status === "Finished" && <div className="absolute top-1 right-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /></div>}
              </div>
            </div>
          </div>

        </div>

        {/* Footer info actions */}
        <div className="bg-stone-950 p-4 border-t border-stone-850 flex items-center justify-between text-[11px] text-stone-500">
          <span>Realtime event sync on database • 2026</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-750 text-stone-200 hover:text-stone-50 rounded font-semibold text-xs"
          >
            Tutup Detail
          </button>
        </div>

      </div>
    </div>
  );
}
