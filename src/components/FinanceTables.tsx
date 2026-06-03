import React, { useState } from "react";
import { 
  Search, ArrowUpDown, ChevronLeft, ChevronRight, Check, X, Filter, 
  Trash2, Edit, Plus, FileText, CheckCircle, Clock, AlertTriangle, 
  HelpCircle, Image, ListFilter, UserPlus, FileSignature, Receipt, Sparkles
} from "lucide-react";
import { Expense, Income, Event, ExpenseCategory, IncomeCategory, UserRole } from "../types";
import { formatCurrency, formatDate } from "../utils/format";
import OCRScanner from "./OCRScanner";

interface FinanceTablesProps {
  events: Event[];
  expenses: Expense[];
  incomes: Income[];
  actingRole: UserRole;
  userName: string;
  onUpdateExpenses: (newExpenses: Expense[], logText?: string, logType?: "info" | "warning" | "success" | "danger") => void;
  onUpdateIncomes: (newIncomes: Income[], logText?: string, logType?: "info" | "warning" | "success" | "danger") => void;
  onTriggerLog: (text: string, type: 'info' | 'warning' | 'success' | 'danger') => void;
  tabScope?: "expenses" | "incomes" | "approvals";
}

export default function FinanceTables({
  events,
  expenses,
  incomes,
  actingRole,
  userName,
  onUpdateExpenses,
  onUpdateIncomes,
  onTriggerLog,
  tabScope = "expenses"
}: FinanceTablesProps) {
  
  // Tab states (can override depending on sidebar route selection)
  const [activeTab, setActiveTab] = useState<"expenses" | "incomes" | "approvals">(tabScope);

  // Common ledger filters
  const [search, setSearch] = useState("");
  const [filterEventId, setFilterEventId] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortField, setSortField] = useState<string>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Drawer / Add Record side sheet states
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddIncome, setShowAddIncome] = useState(false);
  const [showOcrDrawer, setShowOcrDrawer] = useState(false);

  // Rejection notes modal state
  const [rejectingExpenseId, setRejectingExpenseId] = useState<string | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState("");

  // Add Expense form states
  const [expEventId, setExpEventId] = useState("");
  const [expName, setExpName] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("Operational");
  const [expSubcategory, setExpSubcategory] = useState("");
  const [expDivision, setExpDivision] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState("Bank Transfer");
  const [expDesc, setExpDesc] = useState("");
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [expImageUrl, setExpImageUrl] = useState("");

  // Add Income form states
  const [incEventId, setIncEventId] = useState("");
  const [incName, setIncName] = useState("");
  const [incAmount, setIncAmount] = useState("");
  const [incCategory, setIncCategory] = useState<IncomeCategory>("Sponsor");
  const [incDesc, setIncDesc] = useState("");
  const [incDate, setIncDate] = useState(new Date().toISOString().split('T')[0]);

  // Sync tabScope prop changes
  if (tabScope !== activeTab && (tabScope === "approvals" || tabScope === "incomes" || tabScope === "expenses")) {
    // Prevent infinite loop by checking current state
    setTimeout(() => {
      setActiveTab(tabScope);
      // Reset search/filters inside the tab to provide refreshing results
      setSearch("");
      setFilterEventId("all");
      setFilterCategory("all");
      setFilterStatus("all");
    }, 10);
  }

  // Handle OCR auto-fill mapping
  const handleOcrAutoFill = (data: {
    amount: number;
    date: string;
    merchant: string;
    category: string;
    subcategory: string;
    description: string;
  }) => {
    setExpAmount(data.amount.toString());
    setExpDate(data.date);
    setExpName(`${data.merchant} (AI Scan)`);
    setExpCategory(data.category as ExpenseCategory);
    setExpSubcategory(data.subcategory);
    setExpDesc(data.description);
    // Use a realistic mock receipt attachment image
    setExpImageUrl("https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500&auto=format&fit=crop");
    setShowOcrDrawer(false);
    onTriggerLog(`AI mendeteksi nota senilai Rp ${data.amount.toLocaleString()} dari ${data.merchant}`, "success");
  };

  /**
   * Action: Save Expense Transaction (Admin / PO both permitted!)
   */
  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expEventId || !expName || !expAmount) {
      alert("Harap isi semua kolom wajib!");
      return;
    }

    const selectedEvent = events.find(ev => ev.id === expEventId);
    const amountNum = parseInt(expAmount);

    const newExpense: Expense = {
      id: `exp_${Math.random().toString(36).substr(2, 9)}`,
      eventId: expEventId,
      eventName: selectedEvent ? selectedEvent.name : "Kolektif Event",
      name: expName,
      category: expCategory,
      subcategory: expSubcategory || "Lain-lain",
      division: expDivision || "Umum",
      amount: amountNum,
      paymentMethod: expMethod,
      description: expDesc || "No descriptions.",
      date: expDate,
      receiptUrl: expImageUrl || undefined,
      status: actingRole === "Project Officer" ? "Approved" : "Pending", // Auto-approved if PO adds it!
      uploaderName: userName,
      uploaderRole: actingRole,
      timestamp: new Date().toISOString()
    };

    const nextExpenses = [newExpense, ...expenses];
    const logText = `${userName} (${actingRole}) membuat pencatatan pengeluaran "${expName}" senilai Rp ${amountNum.toLocaleString()}`;
    const logType: "success" | "info" = actingRole === "Project Officer" ? "success" : "info";
    onUpdateExpenses(nextExpenses, logText, logType);

    // Reset fields
    setShowAddExpense(false);
    setExpName("");
    setExpAmount("");
    setExpSubcategory("");
    setExpDivision("");
    setExpDesc("");
    setExpImageUrl("");
  };

  /**
   * Action: Save Income Transaction
   */
  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incEventId || !incName || !incAmount) {
      alert("Harap isi semua kolom wajib!");
      return;
    }

    const selectedEvent = events.find(ev => ev.id === incEventId);
    const amountNum = parseInt(incAmount);

    const newIncome: Income = {
      id: `inc_${Math.random().toString(36).substr(2, 9)}`,
      eventId: incEventId,
      eventName: selectedEvent ? selectedEvent.name : "Kolektif Event",
      name: incName,
      amount: amountNum,
      category: incCategory,
      description: incDesc || "No descriptions.",
      date: incDate,
      status: "Approved", // incomes are typically auto-valid
      uploaderName: userName,
      uploaderRole: actingRole,
      timestamp: new Date().toISOString()
    };

    const nextIncomes = [newIncome, ...incomes];
    const logText = `${userName} memasukkan nominal pendapatan "${incName}" senilai Rp ${amountNum.toLocaleString()}`;
    onUpdateIncomes(nextIncomes, logText, "success");

    setShowAddIncome(false);
    setIncName("");
    setIncAmount("");
    setIncDesc("");
  };

  /**
   * Action: Approval Process (ONLY Project Officer)
   */
  const handleProcessApproval = (id: string, decision: "Approved" | "Rejected" | "Reimbursed") => {
    if (actingRole !== "Project Officer") {
      alert("Akses Ditolak: Hanya Project Officer yang dapat memproses transaksi!");
      return;
    }

    let textLogMsg = "";
    let textLogStyle: "success" | "warning" = "success";

    const nextExpenses = expenses.map(exp => {
      if (exp.id === id) {
        if (decision === "Approved") {
          textLogMsg = `Project Officer ${userName} memberi APPROVAL pada pengeluran "${exp.name}" [Rp ${exp.amount.toLocaleString()}]`;
          textLogStyle = "success";
        } else if (decision === "Rejected") {
          textLogMsg = `Project Officer ${userName} melakukan REJECT pada pengeluaran "${exp.name}" karena: ${rejectionNotes || "Belum ada alasan tertulis."}`;
          textLogStyle = "warning";
        } else {
          textLogMsg = `Pencairan dana REIMBURSE berhasil diproses untuk belanja "${exp.name}"`;
          textLogStyle = "success";
        }

        return {
          ...exp,
          status: decision,
          rejectReason: decision === "Rejected" ? (rejectionNotes || "Ditolak oleh Project Officer.") : undefined,
          approvalTimestamp: new Date().toISOString()
        };
      }
      return exp;
    });

    onUpdateExpenses(nextExpenses, textLogMsg, textLogStyle);
    setRejectingExpenseId(null);
    setRejectionNotes("");
  };

  /**
   * Action: Delete transaction item (PO ONLY!)
   */
  const handleDeleteItem = (id: string, isExpense: boolean) => {
    if (actingRole !== "Project Officer") {
      alert("Akses Ditolak: Admin tidak diizinkan menghapus transaksi!");
      return;
    }

    if (isExpense) {
      const expItem = expenses.find(e => e.id === id);
      const nextExpenses = expenses.filter(e => e.id !== id);
      const logText = expItem ? `${userName} menghapus riwayat pengeluaran "${expItem.name}"` : undefined;
      onUpdateExpenses(nextExpenses, logText, "danger");
    } else {
      const incItem = incomes.find(i => i.id === id);
      const nextIncomes = incomes.filter(i => i.id !== id);
      const logText = incItem ? `${userName} menghapus riwayat pendapatan "${incItem.name}"` : undefined;
      onUpdateIncomes(nextIncomes, logText, "danger");
    }
  };

  // ------------------------------------------------------------------------
  // Data Filtering & Ordering Pipeline
  // ------------------------------------------------------------------------
  const getFilteredItems = () => {
    if (activeTab === "expenses") {
      return expenses.filter(exp => {
        const matchesSearch = exp.name.toLowerCase().includes(search.toLowerCase()) || 
                              exp.category.toLowerCase().includes(search.toLowerCase()) ||
                              exp.subcategory.toLowerCase().includes(search.toLowerCase());
        const matchesEvent = filterEventId === "all" ? true : exp.eventId === filterEventId;
        const matchesCategory = filterCategory === "all" ? true : exp.category === filterCategory;
        const matchesStatus = filterStatus === "all" ? true : exp.status === filterStatus;
        return matchesSearch && matchesEvent && matchesCategory && matchesStatus;
      });
    } else if (activeTab === "incomes") {
      return incomes.filter(inc => {
        const matchesSearch = inc.name.toLowerCase().includes(search.toLowerCase()) || 
                              inc.category.toLowerCase().includes(search.toLowerCase());
        const matchesEvent = filterEventId === "all" ? true : inc.eventId === filterEventId;
        const matchesCategory = filterCategory === "all" ? true : inc.category === filterCategory;
        const matchesStatus = filterStatus === "all" ? true : inc.status === filterStatus;
        return matchesSearch && matchesEvent && matchesCategory && matchesStatus;
      });
    } else {
      // Approvals tab - filters only Pending or Reimbursable items
      return expenses.filter(exp => {
        const matchesPending = exp.status === "Pending" || exp.status === "Approved";
        const matchesSearch = exp.name.toLowerCase().includes(search.toLowerCase()) || 
                              exp.eventName.toLowerCase().includes(search.toLowerCase());
        const matchesEvent = filterEventId === "all" ? true : exp.eventId === filterEventId;
        return matchesPending && matchesSearch && matchesEvent;
      });
    }
  };

  const filteredItems = getFilteredItems();

  // Sorting
  const sortedItems = [...filteredItems].sort((a: any, b: any) => {
    const valA = a[sortField];
    const valB = b[sortField];
    
    if (typeof valA === "number") {
      return sortDirection === "asc" ? valA - valB : valB - valA;
    }
    
    const strA = String(valA).toLowerCase();
    const strB = String(valB).toLowerCase();
    return sortDirection === "asc"
      ? strA.localeCompare(strB)
      : strB.localeCompare(strA);
  });

  // Pagination bounds
  const totalItems = sortedItems.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedItems = sortedItems.slice(indexOfFirstItem, indexOfLastItem);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
    setCurrentPage(1);
  };

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-lg shadow-black/15 animate-in fade-in duration-300" id="ledger_workbook">
      
      {/* Upper Tab Selection */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4 mb-5 gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-950/60 rounded-xl border border-slate-800/80">
          <button
            onClick={() => { setActiveTab("expenses"); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "expenses"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/10"
                : "bg-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Pengeluaran Operasional
          </button>
          <button
            onClick={() => { setActiveTab("incomes"); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "incomes"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/10"
                : "bg-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Penerimaan Keuangan
          </button>
          <button
            onClick={() => { setActiveTab("approvals"); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === "approvals"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/10"
                : "bg-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Persetujuan Keuangan
            {expenses.filter(e => e.status === "Pending").length > 0 && (
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></span>
            )}
          </button>
        </div>

        {/* Global Action items for inserts */}
        <div className="flex items-center gap-2">
          {activeTab === "expenses" && (
            <button
              onClick={() => { setShowAddExpense(true); setShowOcrDrawer(false); }}
              className="px-4 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all border border-indigo-500/20 shadow-md shadow-indigo-500/10 hover:scale-[1.02] active:scale-95"
            >
              <Plus className="w-4 h-4" /> Catat Belanja
            </button>
          )}
          {activeTab === "incomes" && (
            <button
              onClick={() => setShowAddIncome(true)}
              className="px-4 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all border border-indigo-500/20 shadow-md shadow-indigo-500/10 hover:scale-[1.02] active:scale-95"
            >
              <Plus className="w-4 h-4" /> Catat Pemasukan
            </button>
          )}
        </div>
      </div>

      {/* Filter Options block */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-950/40 p-5 rounded-2xl border border-slate-805 mb-6 shadow-md shadow-black/5">
        
        {/* Search tool */}
        <div className="relative text-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search keywords..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#09090b] border border-slate-800 rounded-xl py-2 pl-9 pr-3 text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/15 font-sans"
          />
        </div>

        {/* Event scope select */}
        <div className="text-xs">
          <select
            value={filterEventId}
            onChange={(e) => { setFilterEventId(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#09090b] border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/15"
          >
            <option value="all">Saring Event (Semua)</option>
            {events.map(ev => (
              <option key={ev.id} value={ev.id}>{ev.name.slice(0, 30)}...</option>
            ))}
          </select>
        </div>

        {/* Exclusive Category Selection depending on tab */}
        <div className="text-xs">
          {activeTab === "expenses" ? (
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#09090b] border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/15"
            >
              <option value="all">Saring Kategori (Semua)</option>
              <option value="Production">Production</option>
              <option value="Marketing">Marketing</option>
              <option value="Operational">Operational</option>
              <option value="Hospitality">Hospitality</option>
              <option value="Transport">Transport</option>
              <option value="Crew">Crew</option>
              <option value="Documentation">Documentation</option>
              <option value="F&B">F&B</option>
              <option value="Talent">Talent</option>
              <option value="Logistik">Logistik</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>
          ) : activeTab === "incomes" ? (
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#09090b] border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/15"
            >
              <option value="all">Saring Kategori Pemasukan</option>
              <option value="Sponsor">Sponsor</option>
              <option value="Ticketing">Ticketing</option>
              <option value="Tenant">Tenant</option>
              <option value="Investor">Investor</option>
              <option value="Merchandise">Merchandise</option>
              <option value="Brand activation">Brand Activation</option>
            </select>
          ) : (
            <span className="text-[11px] block text-slate-500 py-1.5 font-mono italic">
              Saringan Persetujuan Aktif
            </span>
          )}
        </div>

        {/* Status code filter select */}
        <div className="text-xs">
          <select
            value={filterStatus}
            disabled={activeTab === "approvals"}
            onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#09090b] border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/15 disabled:opacity-40"
          >
            <option value="all">Saring Status (Semua)</option>
            <option value="Pending">Pending (Review)</option>
            <option value="Approved">Approved (Selesai)</option>
            <option value="Rejected">Rejected (Ditolak)</option>
            <option value="Reimbursed">Reimbursed</option>
          </select>
        </div>

      </div>

      {/* Primary Table Output Layer */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/20 shadow-md shadow-black/15 animate-in fade-in duration-300" id="main_ledger_table">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#0b0b0d] text-slate-400 font-mono tracking-wider border-b border-slate-800">
              <th className="p-3.5 select-none font-semibold cursor-pointer" onClick={() => handleSort("name")}>
                Item Transaksi <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-500" />
              </th>
              <th className="p-3.5 select-none font-semibold cursor-pointer" onClick={() => handleSort("eventName")}>
                Nama Proyek <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-500" />
              </th>
              <th className="p-3.5 select-none font-semibold cursor-pointer scroll-px-1" onClick={() => handleSort("category")}>
                Kategori <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-500" />
              </th>
              <th className="p-3.5 select-none font-semibold cursor-pointer" onClick={() => handleSort("date")}>
                Tanggal <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-500" />
              </th>
              <th className="p-3.5 select-none font-semibold cursor-pointer text-right" onClick={() => handleSort("amount")}>
                Nominal <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-500" />
              </th>
              <th className="p-3.5 font-semibold text-center">Status</th>
              <th className="p-3.5 font-semibold text-center">Tindakan</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-800/80">
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-slate-500">
                  Tidak ditemukan kecocokan transaksi dalam database.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
                
                // Income specific attributes mapped
                const isInc = !("paymentMethod" in item);
 
                // Row colors
                let statusBadge = "Pending";
                let statusBadgeClass = "text-amber-400 bg-amber-500/10 border-amber-500/10";
                
                if (item.status === "Approved") {
                  statusBadge = "Approved";
                  statusBadgeClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/15";
                } else if (item.status === "Rejected") {
                  statusBadge = "Rejected";
                  statusBadgeClass = "text-rose-400 bg-rose-500/10 border-rose-500/15";
                } else if (item.status === "Reimbursed") {
                  statusBadge = "Reimbursed";
                  statusBadgeClass = "text-purple-400 bg-purple-500/10 border-purple-500/15";
                }
 
                return (
                  <tr key={item.id} className="hover:bg-slate-800/20 relative group transition-colors duration-150">
                    <td className="p-3.5 font-medium text-slate-200">
                      <div className="flex flex-col">
                        <span className="truncate max-w-[180px]">{item.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono italic">
                          ID: {item.id} • Uploader: {item.uploaderName}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-300">
                      <span className="truncate max-w-[140px] block">{item.eventName}</span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-col gap-0.5 items-start">
                        <span className="px-1.5 py-0.5 bg-slate-900 border border-slate-800/80 rounded font-mono text-[10px] text-slate-400">
                          {item.category}
                        </span>
                        {!isInc && (
                          <span className="text-[9px] text-slate-500 truncate max-w-[100px] block">
                            {(item as Expense).subcategory} • {(item as Expense).division}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-400 font-mono">
                      {formatDate(item.date)}
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold">
                      {isInc ? (
                        <span className="text-emerald-400">+{formatCurrency(item.amount)}</span>
                      ) : (
                        <span className="text-rose-400">-{formatCurrency(item.amount)}</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium border ${statusBadgeClass}`}>
                        {statusBadge}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      {activeTab === "approvals" ? (
                        // Special triggers inside Persetujuan Keuangan
                        <div className="flex items-center justify-center gap-1">
                          {item.status === "Pending" && actingRole === "Project Officer" ? (
                            <>
                              <button
                                onClick={() => handleProcessApproval(item.id, "Approved")}
                                className="p-1 text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded"
                                title="Approve Transaksi"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setRejectingExpenseId(item.id)}
                                className="p-1 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded"
                                title="Reject Transaksi"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : item.status === "Approved" && actingRole === "Project Officer" ? (
                            <button
                              onClick={() => handleProcessApproval(item.id, "Reimbursed")}
                              className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[9px] font-bold uppercase transition-colors"
                              title="Tandai Reimburse telah Cair"
                            >
                              Reimburse
                            </button>
                          ) : (
                            <span className="text-[10px] text-stone-600 italic">No action</span>
                          )}
                        </div>
                      ) : (
                        // Standard action modifiers with role limitations
                        <div className="flex items-center justify-center gap-1.5">
                          {actingRole === "Project Officer" ? (
                            <>
                              <button
                                onClick={() => handleDeleteItem(item.id, !isInc)}
                                className="p-1 text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all"
                                title="Hapus Riwayat"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] text-stone-600 italic select-none" title="Admin tidak memiliki hak hapus/edit">
                              Protected
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-800 pt-5 mt-5 text-xs text-slate-400">
          <span>
            Menampilkan {indexOfFirstItem + 1} s/d {Math.min(indexOfLastItem, totalItems)} dari {totalItems} entri
          </span>

          <div className="flex items-center gap-1 font-mono">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-800 bg-slate-950/40 rounded-xl hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-slate-200">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-800 bg-slate-950/40 rounded-xl hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL POPUP (PO ONLY) */}
      {rejectingExpenseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-[#0c0c0e] border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in duration-100">
            <h3 className="font-display font-bold text-white text-sm flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" /> Alasan Menolak Pengeluaran
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Tulis alasan penolakan agar tercatat dalam riwayat approval & log sistem realtime.
            </p>
            <textarea
              rows={3}
              placeholder="Contoh: Lampiran nota buram atau harga melebihi batas standard maximum..."
              value={rejectionNotes}
              onChange={(e) => setRejectionNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-rose-500 mb-4 font-sans"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setRejectingExpenseId(null)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => handleProcessApproval(rejectingExpenseId, "Rejected")}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Tolak Pengajuan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD EXPENDITURE FORM LAYOUT PANEL (DRAWER MODAL) */}
      {showAddExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-[#0c0c0e] border border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="bg-indigo-500/10 text-indigo-400 p-2 rounded-xl">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-white text-sm">Pencatatan Baru (Expenses)</h3>
                  <p className="text-[10px] text-slate-400">Formulir isian operasional event & crew</p>
                </div>
              </div>
              <button
                onClick={() => { setShowAddExpense(false); setShowOcrDrawer(false); }}
                className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Trigger OCR Drawer option button with glowing label */}
              <div className="bg-gradient-to-r from-indigo-950/40 to-slate-950/20 border border-indigo-500/20 rounded-2xl p-4 flex items-center justify-between text-xs gap-3">
                <div>
                  <strong className="text-slate-200 font-semibold block flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> Ambil dari Foto Nota Otomatis
                  </strong>
                  <span className="text-[10px] text-slate-450 block mt-0.5 leading-relaxed">Letakkan file nota atau buka kamera HP untuk instant scan</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOcrDrawer(!showOcrDrawer)}
                  className="px-3 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-transform active:scale-95 shadow shadow-indigo-500/10"
                >
                  <Receipt className="w-3.5 h-3.5" /> {showOcrDrawer ? "Tutup" : "AI Scan"}
                </button>
              </div>

              {showOcrDrawer && (
                <div className="border border-slate-800 rounded-2xl overflow-hidden animate-in slide-in-from-top-2 duration-200">
                  <OCRScanner onScanComplete={handleOcrAutoFill} actingRole={actingRole} />
                </div>
              )}

              <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Event Wajib *</label>
                    <select
                      value={expEventId}
                      onChange={(e) => setExpEventId(e.target.value)}
                      required
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
                    >
                      <option value="">Pilih Event..</option>
                      {events.map(ev => (
                        <option key={ev.id} value={ev.id}>{ev.name} ({ev.status})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Tanggal Berkas *</label>
                    <input
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400 font-semibold block">Nama Item Transaksi (Merchant) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Sewa Main Stage Melodi Kreasindo Term 1"
                    value={expName}
                    onChange={(e) => setExpName(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Kategori Belanja *</label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    >
                      <option value="Production">Production</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Operational">Operational</option>
                      <option value="Hospitality">Hospitality</option>
                      <option value="Transport">Transport</option>
                      <option value="Crew">Crew</option>
                      <option value="Documentation">Documentation</option>
                      <option value="F&B">F&B</option>
                      <option value="Talent">Talent</option>
                      <option value="Logistik">Logistik</option>
                      <option value="Miscellaneous">Miscellaneous</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Subkategori</label>
                    <input
                      type="text"
                      placeholder="Contoh: Talent fee"
                      value={expSubcategory}
                      onChange={(e) => setExpSubcategory(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Divisi Pelaksana</label>
                    <input
                      type="text"
                      placeholder="Contoh: Talent Div."
                      value={expDivision}
                      onChange={(e) => setExpDivision(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Nominal Keluar (IDR) *</label>
                    <input
                      type="number"
                      required
                      placeholder="Contoh: 1500000"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Metode Pembayaran</label>
                    <select
                      value={expMethod}
                      onChange={(e) => setExpMethod(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Petty Cash">Petty Cash</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400 font-semibold block">Tautan Upload Nota / URL Bukti Belanja</label>
                  <input
                    type="text"
                    placeholder="Tautan eksternal s3/bukti bayar (Gunakan AI Scanner otomatis untuk autocomplete)"
                    value={expImageUrl}
                    onChange={(e) => setExpImageUrl(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400 font-semibold block">Keterangan Memo</label>
                  <textarea
                    rows={2}
                    placeholder="Tulis ringkasan rincian tambahan.."
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-stone-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowAddExpense(false); setShowOcrDrawer(false); }}
                    className="px-4 py-1.5 bg-stone-850 hover:bg-stone-800 text-stone-300 rounded font-semibold text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded font-bold text-xs shadow-md"
                  >
                    Simpan & Catat
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ADD REVENUE FORM LAYOUT PANEL (DRAWER MODAL) */}
      {showAddIncome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-md p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="p-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
              <h3 className="font-display font-semibold text-stone-100 text-xs">Catat Pemasukan Baru</h3>
              <button
                onClick={() => setShowAddIncome(false)}
                className="p-1 rounded bg-stone-950 border border-stone-820 text-stone-400 hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveIncome} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-stone-400 font-semibold block">Target Event *</label>
                <select
                  value={incEventId}
                  onChange={(e) => setIncEventId(e.target.value)}
                  required
                  className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                >
                  <option value="">Pilih Event..</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.name} ({ev.status})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-stone-400 font-semibold block">Nama Transaksi Pendapatan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Sponsor Term 1 Teh Botol Sosro"
                  value={incName}
                  onChange={(e) => setIncName(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-stone-400 font-semibold block">Kategori Pemasukan</label>
                  <select
                    value={incCategory}
                    onChange={(e) => setIncCategory(e.target.value as IncomeCategory)}
                    className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Sponsor">Sponsor</option>
                    <option value="Ticketing">Ticketing</option>
                    <option value="Tenant">Tenant</option>
                    <option value="Investor">Investor</option>
                    <option value="Merchandise">Merchandise</option>
                    <option value="Brand activation">Brand Activation</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400 font-semibold block">Tanggal Terima *</label>
                  <input
                    type="date"
                    value={incDate}
                    onChange={(e) => setIncDate(e.target.value)}
                    required
                    className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-stone-400 font-semibold block">Nominal Diterima (IDR) *</label>
                <input
                  type="number"
                  required
                  placeholder="Contoh: 85000000"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-stone-400 block font-semibold">Memo Catatan</label>
                <textarea
                  rows={2}
                  placeholder="Memo ringkasan.."
                  value={incDesc}
                  onChange={(e) => setIncDesc(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-stone-800 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddIncome(false)}
                  className="flex-1 py-1.5 bg-stone-800 hover:bg-stone-750 text-stone-300 rounded font-semibold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded font-bold text-xs shadow-md"
                >
                  Simpan Pendapatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
