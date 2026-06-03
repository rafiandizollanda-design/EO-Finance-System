import { AlertTriangle, TrendingUp, Sparkles, CheckSquare, Activity, Wallet, BarChart3, Receipt, ArrowUpRight, ArrowDownRight, Award } from "lucide-react";
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line 
} from "recharts";
import { Event, Expense, Income, ActivityLog } from "../types";
import { formatCurrency } from "../utils/format";

interface DashboardOverviewProps {
  events: Event[];
  expenses: Expense[];
  incomes: Income[];
  activityLogs: ActivityLog[];
  onOpenEventDetail: (event: Event) => void;
  actingRole: string;
}

export default function DashboardOverview({
  events,
  expenses,
  incomes,
  activityLogs,
  onOpenEventDetail,
  actingRole
}: DashboardOverviewProps) {
  
  // 1. Core financial aggregations (only including approved items)
  const approvedExpenses = expenses.filter(e => e.status === "Approved");
  const approvedIncomes = incomes.filter(i => i.status === "Approved");

  const totalBudget = events.reduce((sum, e) => sum + e.budgetLimit, 0);
  const totalExpense = approvedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = totalBudget - totalExpense;

  const targetRevenue = events.reduce((sum, e) => sum + e.targetRevenue, 0);
  const currentRevenue = approvedIncomes.reduce((sum, i) => sum + i.amount, 0);

  // Estimasi total laba kotor
  const totalEstimatedProfit = targetRevenue - totalBudget;
  const currentRealizedProfit = currentRevenue - totalExpense;

  // Realized net profit margin (%)
  const currentMarginProgress = currentRevenue > 0 
    ? Math.round((currentRealizedProfit / currentRevenue) * 100) 
    : 0;

  // 2. Format Chart Data for Budget vs Realisasi
  const barChartData = events.map(e => {
    const eventApprovedExpenses = approvedExpenses.filter(exp => exp.eventId === e.id);
    const eventActualSpend = eventApprovedExpenses.reduce((sum, item) => sum + item.amount, 0);
    return {
      name: e.name.slice(0, 15) + "...",
      Budget: e.budgetLimit,
      Realisasi: eventActualSpend,
    };
  });

  // 3. Format Chart Data for Pie Chart (Expense Categories Allocation)
  const categorySpent: { [key: string]: number } = {};
  approvedExpenses.forEach(exp => {
    categorySpent[exp.category] = (categorySpent[exp.category] || 0) + exp.amount;
  });

  const pieColors = ["#6366f1", "#10b981", "#ec4899", "#f59e0b", "#8b5cf6", "#14b8a6", "#3a82f6"];
  const pieChartData = Object.entries(categorySpent).map(([name, value]) => ({
    name,
    value,
  }));

  // 4. Overbudget warning lists
  const overbudgetEvents = events.filter(e => {
    const eventSpend = approvedExpenses.filter(exp => exp.eventId === e.id).reduce((sum, exp) => sum + exp.amount, 0);
    return eventSpend > e.budgetLimit;
  });

  return (
    <div className="space-y-6" id="dashboard_overview">
      
      {/* Upper Alert Banner if any event overbudgets */}
      {overbudgetEvents.length > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-300 animate-pulse">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <span className="font-bold uppercase block mb-1 text-rose-200">Pemberitahuan Anggaran Kritis!</span>
            <p className="leading-relaxed text-slate-350">
              Terdapat {overbudgetEvents.length} event yang melewati limit anggaran awal (Overbudget):{" "}
              {overbudgetEvents.map(e => `"${e.name}"`).join(", ")}. Harap batasi pengajuan baru dari divisi operasional.
            </p>
          </div>
        </div>
      )}

      {/* Financial Stats Bento-Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-300">
        {/* Stat Card 1: Budget limit total */}
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex items-start justify-between shadow-lg shadow-black/15 transition-all hover:border-slate-700/80 group">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-widest block">Total Anggaran (RAB)</span>
            <strong className="text-2xl font-bold mt-1.5 block text-white font-mono">{formatCurrency(totalBudget)}</strong>
            <span className="text-[10px] text-slate-400 mt-1 block">Limit maksimal sewa & produksi</span>
          </div>
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 transition-all group-hover:scale-105">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* Stat Card 2: Actual Spending */}
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex items-start justify-between shadow-lg shadow-black/15 transition-all hover:border-slate-700/80 group">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-widest block">Realisasi Belanja</span>
            <strong className="text-2xl font-bold mt-1.5 block text-rose-400 font-mono">{formatCurrency(totalExpense)}</strong>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Sisa Saldo: <span className="font-mono text-emerald-400">{formatCurrency(remainingBudget)}</span>
            </span>
          </div>
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 transition-all group-hover:scale-105">
            <ArrowDownRight className="w-5 h-5" />
          </div>
        </div>

        {/* Stat Card 3: Current Revenue totals */}
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex items-start justify-between shadow-lg shadow-black/15 transition-all hover:border-slate-700/80 group">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-widest block">Penerimaan Rekanan</span>
            <strong className="text-2xl font-bold mt-1.5 block text-emerald-400 font-mono">{formatCurrency(currentRevenue)}</strong>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Target: <span className="font-mono text-slate-400">{formatCurrency(targetRevenue)}</span>
            </span>
          </div>
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 transition-all group-hover:scale-105">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        {/* Stat Card 4: Estimated Profit */}
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex items-start justify-between shadow-lg shadow-black/15 transition-all hover:border-slate-700/80 group">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-widest block">Margin Laba Terwujud</span>
            <strong className="text-2xl font-bold mt-1.5 block text-indigo-400 font-mono">{formatCurrency(currentRealizedProfit)}</strong>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Rasio Laba: <span className="font-bold text-amber-400">{currentMarginProgress}% Target</span>
            </span>
          </div>
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 transition-all group-hover:scale-105">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Analytical Graphical Panel - Side-By-Side Visual Representation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left main graph block: Budget vs Realization bar alignment */}
        <div className="lg:col-span-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-lg shadow-black/15">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="font-display font-semibold text-white text-sm flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-indigo-400" /> Anggaran vs Realisasi per Event
              </h3>
              <p className="text-[11px] text-slate-500 font-sans">Perbandingan batas RAB dengan pengeluaran operasional real</p>
            </div>
          </div>

          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0c0c0e", borderColor: "#1e293b", borderRadius: "12px" }}
                  itemStyle={{ fontSize: "11px" }}
                  labelStyle={{ fontSize: "11px", fontWeight: "bold", color: "#e2e8f0" }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: "10px" }} />
                <Bar dataKey="Budget" fill="#6366f1" radius={[4, 4, 0, 0]} name="Pagu Anggaran (Limit)" />
                <Bar dataKey="Realisasi" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Realisasi Belanja" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right sub graph block: Pie chart representing category allocations */}
        <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-lg shadow-black/15 flex flex-col justify-between">
          <div className="border-b border-slate-800 pb-3 mb-4">
            <h3 className="font-display font-semibold text-white text-sm flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-indigo-400" /> Pengeluaran Terbesar
            </h3>
            <p className="text-[11px] text-slate-500">Persentase pengeluaran berdasarkan kategori utama</p>
          </div>

          {pieChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-500 text-center italic">
              Belum ada transaksi pengeluaran rill terdata.
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center">
              <div className="h-[140px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="55%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0c0c0e", borderColor: "#1e293b", borderRadius: "12px" }}
                      itemStyle={{ fontSize: "10px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend checklist */}
              <div className="mt-4 space-y-1.5 w-full max-h-[90px] overflow-y-auto pr-1">
                {pieChartData.slice(0, 4).map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pieColors[index % pieColors.length] }}></span>
                      <span className="truncate text-slate-350">{item.name}</span>
                    </span>
                    <strong className="font-mono text-slate-200 font-medium shrink-0">
                      Rp {item.value >= 1000000 ? `${(item.value / 1000000).toFixed(1)}jt` : item.value.toLocaleString()}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Bottom Bento Block: Lists Active Events alongside Activity Log Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Bottom Left Panel: Events List timeline summaries */}
        <div className="lg:col-span-7 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-lg shadow-black/15">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="font-display font-semibold text-white text-sm flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-indigo-400" /> Monitoring Kesehatan Keuangan Event
              </h3>
              <p className="text-[11px] text-slate-500">Klik nama event untuk audit RAB & margin rinci</p>
            </div>
          </div>

          <div className="space-y-3">
            {events.map((ev) => {
              const eventExps = approvedExpenses.filter(e => e.eventId === ev.id);
              const totalRealizedCost = eventExps.reduce((sum, item) => sum + item.amount, 0);
              const percentageOfUsed = ev.budgetLimit > 0 ? Math.round((totalRealizedCost / ev.budgetLimit) * 100) : 0;
              
              let healthBadge = "Safe";
              let healthColorClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/15";
              
              if (percentageOfUsed > 90) {
                healthBadge = "Critical";
                healthColorClass = "text-rose-400 bg-rose-500/10 border-rose-500/20 animate-pulse";
              } else if (percentageOfUsed > 75) {
                healthBadge = "Warning";
                healthColorClass = "text-amber-400 bg-amber-500/10 border-amber-500/15";
              }

              return (
                <div 
                  key={ev.id}
                  onClick={() => onOpenEventDetail(ev)}
                  className="p-4 bg-slate-950/40 border border-slate-800/70 rounded-xl hover:border-slate-700 hover:bg-slate-800/10 transition-colors cursor-pointer group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-xs text-slate-200 group-hover:text-indigo-400 transition-colors block leading-tight">{ev.name}</strong>
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${healthColorClass}`}>
                        {healthBadge}
                      </span>
                    </div>
                    <div className="flex items-center gap-x-3 text-[10px] text-slate-500 font-mono">
                      <span>PIC: <strong className="text-slate-400">{ev.PIC}</strong></span>
                      <span>Venue: <strong className="text-slate-400">{ev.location.split(',')[0]}</strong></span>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 space-y-1.5">
                    <div className="flex justify-between sm:justify-end items-center gap-2 text-[10px] font-mono">
                      <span className="text-slate-500">Terpakai:</span>
                      <span className={`font-semibold ${percentageOfUsed > 85 ? "text-rose-400" : "text-slate-300"}`}>
                        {percentageOfUsed}% ({formatCurrency(totalRealizedCost)})
                      </span>
                    </div>
                    {/* Tiny visual progress indicators */}
                    <div className="w-full sm:w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded ${percentageOfUsed > 85 ? "bg-rose-500" : "bg-indigo-500"}`}
                        style={{ width: `${Math.min(percentageOfUsed, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Right Panel: Realtime Activity Feed Logs */}
        <div className="lg:col-span-5 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-lg shadow-black/15 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="font-display font-semibold text-white text-sm flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-indigo-400" /> Recent Activity
              </h3>
              <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 flex items-center gap-1 animate-pulse">
                Realtime Live
              </span>
            </div>

            <div className="space-y-3.5 max-h-[290px] overflow-y-auto pr-1">
              {activityLogs.map((log) => {
                let textStyle = "text-slate-300";
                let dotColor = "bg-slate-500";
                
                if (log.type === "success") {
                  textStyle = "text-slate-200 font-medium";
                  dotColor = "bg-emerald-500 ring-2 ring-emerald-500/20";
                } else if (log.type === "warning") {
                  textStyle = "text-amber-350";
                  dotColor = "bg-amber-500 ring-2 ring-amber-500/20 animate-pulse";
                } else if (log.type === "danger") {
                  textStyle = "text-rose-300 font-semibold";
                  dotColor = "bg-rose-500 ring-2 ring-rose-500/20";
                }

                // Format timestamp with helper
                const date = new Date(log.timestamp);
                const hrs = String(date.getHours()).padStart(2, '0');
                const mns = String(date.getMinutes()).padStart(2, '0');
                const dt = date.getDate();
                const moStr = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][date.getMonth()];
                const yr = date.getFullYear();
                const stampFormatted = `${dt} ${moStr} ${yr} • ${hrs}:${mns} WIB`;

                return (
                  <div key={log.id} className="flex gap-2.5 items-start text-xs leading-normal">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`}></div>
                    <div className="space-y-0.5">
                      <p className={textStyle}>{log.text}</p>
                      <span className="text-[9px] text-slate-500 font-mono italic block">{stampFormatted}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 mt-4 text-[10px] text-slate-500 text-center italic">
            * Dashboard memperbarui data pendapatan & belanja secara realtime
          </div>
        </div>

      </div>

    </div>
  );
}
