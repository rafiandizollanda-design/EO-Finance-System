import React, { useState, useEffect } from "react";
import { 
  Building2, Calendar, ClipboardCheck, LayoutDashboard, 
  TrendingUp, Wallet, Download, Settings, LogOut, CheckSquare, 
  Menu, X, Bell, ShieldAlert, Award, RefreshCcw, 
  FileText, Plus, Edit, Trash2, CheckCircle2, AlertTriangle, 
  Info, Sparkles, MapPin, Landmark, Coins, TrendingDown, ArrowRight, Lock
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import DashboardOverview from "./components/DashboardOverview";
import FinanceTables from "./components/FinanceTables";
import EventDetailModal from "./components/EventDetailModal";
import ExportModal from "./components/ExportModal";
import WorkspaceHub from "./components/WorkspaceHub";
import { Event, Expense, Income, ActivityLog, UserRole, User, CompanyFinanceItem } from "./types";
import { formatCurrency, formatDate } from "./utils/format";

export default function App() {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  
  // Role Switching Acting override state (for PO users simulating Admin access)
  const [actingRole, setActingRole] = useState<UserRole>("Project Officer");

  // Core synchronized database state
  const [users, setUsers] = useState<User[]>([]);
  const [profileNameInput, setProfileNameInput] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [companyFinance, setCompanyFinance] = useState<CompanyFinanceItem[]>([]);
  const [assets, setAssets] = useState<any[]>([]);

  // Navigation tab
  const [currentTab, setCurrentTab] = useState("dashboard");

  // Detailed Modal overlays states
  const [selectedEventDetail, setSelectedEventDetail] = useState<Event | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);

  // Settings Threshold States
  const [overbudgetAlertThreshold, setOverbudgetAlertThreshold] = useState(80); // trigger warn at 80%

  // Toast systems
  const [toast, setToast] = useState<{ message: string; type: "success" | "warning" | "error" | "info" } | null>(null);

  // Loading indicator for database syncing
  const [isLoading, setIsLoading] = useState(true);

  // Login form entries
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Fetch Database from container back-end Express API upon initiation
  useEffect(() => {
    fetchData();
    
    // Check local storage for authenticated sessions
    const savedUser = localStorage.getItem("eo_session_user");
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setSessionUser(parsed);
        setActingRole(parsed.role);
        setIsAuthenticated(true);
      } catch (e) {
        localStorage.removeItem("eo_session_user");
      }
    }
  }, []);

  useEffect(() => {
    if (sessionUser) {
      setProfileNameInput(sessionUser.name);
    }
  }, [sessionUser]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/db/get");
      if (response.ok) {
        const db = await response.json();
        setEvents(db.events || []);
        setExpenses(db.expenses || []);
        setIncomes(db.incomes || []);
        setActivityLogs(db.activityLogs || []);
        setCompanyFinance(db.companyFinance || []);
        setAssets(db.assets || []);
        
        const fetchedUsers = db.users || [
          { id: "usr_po", email: "po@eofinance.com", name: "Rafian Dizon", role: "Project Officer" },
          { id: "usr_admin", email: "admin@eofinance.com", name: "Budi Santoso", role: "Admin" }
        ];
        setUsers(fetchedUsers);

        // Also update sessionUser's name if it was edited in the database
        const savedUser = localStorage.getItem("eo_session_user");
        if (savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            const freshUser = fetchedUsers.find((u: User) => u.id === parsed.id);
            if (freshUser) {
              setSessionUser(freshUser);
            }
          } catch (e) {}
        }
      }
    } catch (e) {
      console.error("Gagal sinkronisasi data dengan backend API:", e);
      showToast("Gagal mengambil data dari server database.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Helper: Persist updated database state directly back to db.json on express container!
  const syncDatabaseWithBackend = async (params: {
    events?: Event[];
    expenses?: Expense[];
    incomes?: Income[];
    activityLogs?: ActivityLog[];
    companyFinance?: CompanyFinanceItem[];
    assets?: any[];
    users?: User[];
  } = {}) => {
    const payloadEvents = params.events !== undefined ? params.events : events;
    const payloadExpenses = params.expenses !== undefined ? params.expenses : expenses;
    const payloadIncomes = params.incomes !== undefined ? params.incomes : incomes;
    const payloadLogs = params.activityLogs !== undefined ? params.activityLogs : activityLogs;
    const payloadCf = params.companyFinance !== undefined ? params.companyFinance : companyFinance;
    const payloadAssets = params.assets !== undefined ? params.assets : assets;
    const payloadUsers = params.users !== undefined ? params.users : users;

    try {
      const response = await fetch("/api/db/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          users: payloadUsers,
          events: payloadEvents,
          expenses: payloadExpenses,
          incomes: payloadIncomes,
          activityLogs: payloadLogs,
          companyFinance: payloadCf,
          assets: payloadAssets
        })
      });
      if (!response.ok) {
        throw new Error("Gagal menyimpan ke server");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Perubahan gagal ditulis secara permanen ke server database.", "warning");
    }
  };

  const showToast = (message: string, type: "success" | "warning" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  /**
   * Action trigger logs to Activity Logs & DB realtime
   */
  const handleTriggerLog = (
    text: string, 
    type: "info" | "warning" | "success" | "danger" = "info",
    customParams?: {
      events?: Event[];
      expenses?: Expense[];
      incomes?: Income[];
      companyFinance?: CompanyFinanceItem[];
      assets?: any[];
      users?: User[];
    }
  ) => {
    const newLog: ActivityLog = {
      id: `act_${Math.random().toString(36).substr(2, 9)}`,
      text,
      type,
      timestamp: new Date().toISOString()
    };
    const nextLogs = [newLog, ...activityLogs];
    setActivityLogs(nextLogs);
    
    // Auto sync state to backend Express
    syncDatabaseWithBackend({
      ...customParams,
      activityLogs: nextLogs
    });
  };

  /**
   * Handle credential authorizations
   */
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);

    setTimeout(() => {
      // Direct demo validation loops for quick evaluative bypass checks
      let validatedUser: User | null = null;
      
      const foundUser = users.find(u => u.email.toLowerCase() === emailInput.toLowerCase());
      if (foundUser) {
        validatedUser = foundUser;
      } else if (emailInput.toLowerCase().includes("po") || emailInput === "po") {
        validatedUser = users.find(u => u.id === "usr_po") || { id: "usr_po", email: "po@eofinance.com", name: "Rafian Dizon", role: "Project Officer" };
      } else if (emailInput.toLowerCase().includes("admin") || emailInput === "admin") {
        validatedUser = users.find(u => u.id === "usr_admin") || { id: "usr_admin", email: "admin@eofinance.com", name: "Budi Santoso", role: "Admin" };
      } else {
        // Fallback generic login matching PO access parameters
        validatedUser = { id: "user_gen", email: emailInput, name: "Tamu Keuangan Model", role: "Project Officer" };
      }

      setSessionUser(validatedUser);
      setActingRole(validatedUser.role);
      localStorage.setItem("eo_session_user", JSON.stringify(validatedUser));
      setIsAuthenticated(true);
      setLoginLoading(false);
      showToast(`Selamat datang kembali, ${validatedUser.name}!`, "success");
      
      // Seed an activity log representation
      handleTriggerLog(`User ${validatedUser.name} (${validatedUser.role}) melakukan login ke dalam Dashboard System`, "success");
    }, 1000);
  };

  const handleLogout = () => {
    if (!sessionUser) return;
    const oldName = sessionUser.name;
    localStorage.removeItem("eo_session_user");
    setIsAuthenticated(false);
    setSessionUser(null);
    setEmailInput("");
    setPasswordInput("");
    showToast("Berhasil logout dari sistem.", "info");
  };

  const handleUpdateProfileName = (newName: string) => {
    if (!sessionUser) return;
    if (!newName.trim()) {
      showToast("Nama pengguna tidak boleh kosong!", "error");
      return;
    }

    const updatedUsers = users.map(u => {
      if (u.id === sessionUser.id) {
        return { ...u, name: newName.trim() };
      }
      return u;
    });

    const updatedSession = { ...sessionUser, name: newName.trim() };

    setUsers(updatedUsers);
    setSessionUser(updatedSession);
    localStorage.setItem("eo_session_user", JSON.stringify(updatedSession));

    showToast("Nama pengguna berhasil diperbarui!", "success");
    handleTriggerLog(
      `Nama pengguna diubah menjadi "${newName.trim()}"`, 
      "info",
      { users: updatedUsers }
    );
  };

  // Event CRUD actions
  const handleSaveEvent = (e: React.FormEvent, eventForm: any) => {
    e.preventDefault();
    
    // Validate role constraint
    const hasPermission = sessionUser?.role === "Admin" || sessionUser?.role === "Project Officer" || actingRole === "Admin" || actingRole === "Project Officer";
    if (!hasPermission) {
      showToast("Akses Ditolak: Hanya Project Officer atau Admin yang dapat membuat/mengedit Event!", "error");
      return;
    }

    if (!eventForm.name || !eventForm.budgetLimit || !eventForm.targetRevenue) {
      showToast("Mohon isi parameter wajib!", "error");
      return;
    }

    let nextEvents = [...events];
    let logMsg = "";
    let logType: "success" | "info" = "success";

    if (editingEvent) {
      // Edit Mode
      nextEvents = events.map(ev => {
        if (ev.id === editingEvent.id) {
          return {
            ...ev,
            name: eventForm.name,
            location: eventForm.location,
            date: eventForm.date,
            PIC: eventForm.PIC,
            description: eventForm.description,
            budgetLimit: parseInt(eventForm.budgetLimit),
            targetRevenue: parseInt(eventForm.targetRevenue),
            marginTargetPercent: parseInt(eventForm.marginTargetPercent),
            status: eventForm.status
          };
        }
        return ev;
      });
      showToast(`Proyek target "${eventForm.name}" berhasil diubah!`, "success");
      logMsg = `Project Officer mengedit metadata rincian event "${eventForm.name}"`;
      logType = "info";
    } else {
      // Create Mode
      const newEvent: Event = {
        id: `evt_${Math.random().toString(36).substr(2, 9)}`,
        name: eventForm.name,
        location: eventForm.location,
        date: eventForm.date,
        PIC: eventForm.PIC,
        description: eventForm.description,
        budgetLimit: parseInt(eventForm.budgetLimit),
        targetRevenue: parseInt(eventForm.targetRevenue),
        marginTargetPercent: parseInt(eventForm.marginTargetPercent),
        status: eventForm.status as any
      };
      nextEvents = [newEvent, ...events];
      showToast(`Event baru "${eventForm.name}" terdaftar dalam database!`, "success");
      logMsg = `Project Officer membuat proyek event baru: "${eventForm.name}" dengan RAB ${formatCurrency(newEvent.budgetLimit)}`;
      logType = "success";
    }

    setEvents(nextEvents);
    setEditingEvent(null);
    setShowAddEventModal(false);
    handleTriggerLog(logMsg, logType, { events: nextEvents });
  };

  const handleDeleteEvent = (eventId: string) => {
    const hasPermission = sessionUser?.role === "Admin" || sessionUser?.role === "Project Officer" || actingRole === "Admin" || actingRole === "Project Officer";
    if (!hasPermission) {
      showToast("Akses Ditolak: Hanya Project Officer atau Admin yang dapat menghapus event!", "error");
      return;
    }

    const itemEv = events.find(e => e.id === eventId);
    if (!itemEv) return;

    setEventToDelete(itemEv);
  };

  const confirmDeleteEvent = (eventId: string) => {
    const itemEv = events.find(e => e.id === eventId);
    if (!itemEv) return;

    const nextEvents = events.filter(e => e.id !== eventId);
    const nextExpenses = expenses.filter(e => e.eventId !== eventId);
    const nextIncomes = incomes.filter(i => i.eventId !== eventId);
    
    setEvents(nextEvents);
    setExpenses(nextExpenses);
    setIncomes(nextIncomes);
    
    showToast(`Event "${itemEv.name}" telah dihapus secara menyeluruh.`, "warning");
    handleTriggerLog(
      `${actingRole || 'Project Officer'} menghapus Event "${itemEv.name}" beserta seluruh log anggarannya.`, 
      "danger",
      {
        events: nextEvents,
        expenses: nextExpenses,
        incomes: nextIncomes
      }
    );
    setEventToDelete(null);
  };

  // Callback updating Expense Lists
  const handleUpdateExpenses = (nextExpenses: Expense[], logText?: string, logType?: "info" | "warning" | "success" | "danger") => {
    setExpenses(nextExpenses);
    
    // Check if any event has newly broken overbudget limits to raise a smart dashboard alert!
    let overbudgetWarningFound = false;
    let overbudgetWarningText = "";

    nextExpenses.forEach(exp => {
      const parentEvent = events.find(ev => ev.id === exp.eventId);
      if (parentEvent) {
        const eventSpend = nextExpenses.filter(e => e.eventId === parentEvent.id && e.status === "Approved").reduce((sum, item) => sum + item.amount, 0);
        const utilization = Math.round((eventSpend / parentEvent.budgetLimit) * 100);
        
        if (utilization >= overbudgetAlertThreshold && utilization - Math.round((exp.amount / parentEvent.budgetLimit) * 100) < overbudgetAlertThreshold) {
          // just crossed threshold
          overbudgetWarningText = `WARNING: Pemakaian anggaran event "${parentEvent.name}" menyentuh angka kritis ${utilization}%!`;
          overbudgetWarningFound = true;
          showToast(`Event ${parentEvent.name} menyentuh batas kritis budget!`, "warning");
        }
      }
    });

    if (overbudgetWarningFound) {
      handleTriggerLog(overbudgetWarningText, "warning", { expenses: nextExpenses });
    } else if (logText) {
      handleTriggerLog(logText, logType || "info", { expenses: nextExpenses });
    } else {
      syncDatabaseWithBackend({ expenses: nextExpenses });
    }
  };

  // Callback updating Incomes List
  const handleUpdateIncomes = (nextIncomes: Income[], logText?: string, logType?: "info" | "warning" | "success" | "danger") => {
    setIncomes(nextIncomes);
    if (logText) {
      handleTriggerLog(logText, logType || "success", { incomes: nextIncomes });
    } else {
      syncDatabaseWithBackend({ incomes: nextIncomes });
    }
  };

  // Form states container helper inside DOM for creation
  const defaultEventForm = {
    name: "",
    location: "Sanskarta Hall, Jakarta",
    date: new Date().toISOString().split('T')[0],
    PIC: sessionUser?.name || "Budi Santoso",
    description: "Pertemuan festival modern.",
    budgetLimit: "150000000",
    targetRevenue: "250000000",
    marginTargetPercent: "30",
    status: "Planning"
  };

  const [eventForm, setEventForm] = useState(defaultEventForm);

  const openAddEvent = () => {
    setEditingEvent(null);
    setEventForm(defaultEventForm);
    setShowAddEventModal(true);
  };

  const openEditEvent = (ev: Event) => {
    setEditingEvent(ev);
    setEventForm({
      name: ev.name,
      location: ev.location,
      date: ev.date,
      PIC: ev.PIC,
      description: ev.description,
      budgetLimit: ev.budgetLimit.toString(),
      targetRevenue: ev.targetRevenue.toString(),
      marginTargetPercent: ev.marginTargetPercent.toString(),
      status: ev.status
    });
    setShowAddEventModal(true);
  };

  // Company Balance Sheet Totals helpers
  const totalCfIncomes = companyFinance.filter(c => c.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const totalCfExpenses = companyFinance.filter(c => c.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  
  // outstanding receivables monitor
  const pendingIncomesSum = incomes.filter(i => i.status === "Pending").reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="min-h-screen text-stone-100 font-sans antialiased bg-stone-950 flex flex-col md:flex-row relative">
      
      {/* Dynamic Floating Toast Alerts overlay */}
      {toast && (
        <div className="fixed top-5 right-5 z-55 max-w-sm bg-stone-900 border border-stone-800 p-4 rounded-xl shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`p-1 rounded-full shrink-0 ${
            toast.type === "success" ? "bg-emerald-500/10 text-emerald-400" :
            toast.type === "warning" ? "bg-amber-500/10 text-amber-400" :
            toast.type === "error" ? "bg-rose-500/10 text-rose-400" :
            "bg-blue-500/10 text-blue-400"
          }`}>
            {toast.type === "success" ? <CheckCircle2 className="w-5 h-5" /> :
             toast.type === "warning" ? <AlertTriangle className="w-5 h-5" /> :
             toast.type === "error" ? <ShieldAlert className="w-5 h-5" /> :
             <Info className="w-5 h-5" />}
          </div>
          <div>
            <strong className="text-xs font-semibold text-stone-100 block">Sistem Finansial</strong>
            <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
        </div>
      )}

      {/* RENDER LOGIN PORTAL SCREEN IF NOT AUTHENTICATED */}
      {!isAuthenticated ? (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-stone-950 relative overflow-hidden" id="login_portal">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="w-full max-w-md bg-stone-900 border border-stone-850 rounded-2xl p-6 shadow-2xl space-y-6 relative">
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center font-display font-bold text-lg text-stone-150 ring-4 ring-blue-500/20 shadow-lg shadow-blue-900/40">
                F
              </div>
              <h1 className="font-display text-xl font-bold text-stone-100 tracking-tight">
                EO Finance <span className="text-blue-500">System</span>
              </h1>
              <p className="text-xs text-stone-400">Portal Keuangan Kepegawaian & Festival Musik Utama</p>
            </div>

            <div className="bg-stone-950 p-4 rounded-lg border border-stone-850 text-xs text-stone-500">
              <span className="font-semibold block text-stone-350 mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Demo Akun Pengguna Terintegrasi:
              </span>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => { setEmailInput("po@eofinance.com"); setPasswordInput("password_po"); }}
                  className="bg-stone-900 hover:bg-stone-850 text-[10px] text-stone-300 border border-stone-800 p-1.5 rounded flex flex-col items-center gap-1 transition-colors"
                >
                  <strong className="font-bold">Project Officer Mode</strong>
                  <span className="text-stone-500 font-mono italic">po@eofinance.com</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setEmailInput("admin@eofinance.com"); setPasswordInput("password_admin"); }}
                  className="bg-stone-900 hover:bg-stone-850 text-[10px] text-stone-300 border border-stone-800 p-1.5 rounded flex flex-col items-center gap-1 transition-colors"
                >
                  <strong className="font-bold">Admin Mode (Pencatat)</strong>
                  <span className="text-stone-500 font-mono italic">admin@eofinance.com</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-stone-400 font-semibold block">Email Pegawai / Operator</label>
                <input
                  type="text"
                  required
                  placeholder="name@eofinance.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2.5 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-stone-400 font-semibold">Kata Sandi</label>
                  <span className="text-[10px] text-stone-550 italic">Hanya Sandbox Mode</span>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2.5 text-stone-200 focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded-lg font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-900/30 transition-all border border-blue-500"
              >
                {loginLoading ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin-slow" /> Sedang Masuk...
                  </>
                ) : (
                  <>
                    Masuk Ke Panel Keuangan <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center text-[10px] text-stone-600 pt-2 border-t border-stone-900">
              Copyright © PT Kreasi Musik Utama • Bali & Jakarta Corporate • 2026
            </div>
          </div>
        </div>
      ) : (
        // RENDER CENTRAL SYSTEM WORKSPACE IF AUTHENTICATED
        <>
          {/* Left Sidebar Menu */}
          <Sidebar
            currentTab={currentTab}
            setTab={setCurrentTab}
            actingRole={actingRole}
            setActingRole={setActingRole}
            originalRole={sessionUser?.role || "Admin"}
            pendingApprovalsCount={expenses.filter(e => e.status === "Pending").length}
            onLogout={handleLogout}
            userName={sessionUser?.name || "Budi S."}
            onEditUserName={handleUpdateProfileName}
          />

          {/* Right Main Content Viewer Workspace */}
          <main className="flex-1 md:pl-64 min-w-0" id="main_content_workstation">
            <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
              
              {/* Header Action Navbar bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-stone-850 pb-4 gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 font-mono px-2 py-0.5 rounded border border-blue-500/10 uppercase">
                      Portal Keuangan Utama
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] text-stone-500">Live Server Connected</span>
                  </div>
                  <h2 className="font-display font-extrabold text-stone-100 text-lg md:text-xl capitalize">
                    {currentTab.replace("_", " ")} Workspace
                  </h2>
                </div>

                {/* Right utility info actions */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-400">
                    Acting as: <strong className="text-stone-300 font-mono font-bold uppercase">{actingRole}</strong>
                  </span>
                  
                  {/* Shortcut triggering modal buttons */}
                  {(sessionUser?.role === "Project Officer" || actingRole === "Project Officer" || sessionUser?.role === "Admin" || actingRole === "Admin") && (
                    <button
                      onClick={openAddEvent}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-stone-100 rounded border border-stone-700 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Event Baru
                    </button>
                  )}
                  
                  <button
                    onClick={() => setShowExportModal(true)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded text-xs font-semibold flex items-center gap-1 transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" /> Export LPJ
                  </button>
                </div>
              </div>

              {/* ROUTING OF MAIN TABS CONTENT PANELS */}
              {isLoading ? (
                <div className="text-center py-20 flex flex-col items-center justify-center">
                  <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin mb-3" />
                  <p className="text-xs text-stone-400 font-mono">Sinkronisasi database server express...</p>
                </div>
              ) : currentTab === "dashboard" ? (
                <DashboardOverview
                  events={events}
                  expenses={expenses}
                  incomes={incomes}
                  activityLogs={activityLogs}
                  onOpenEventDetail={setSelectedEventDetail}
                  actingRole={actingRole}
                />
              ) : currentTab === "events" ? (
                // ----------------------------------------------------
                // TABPANEL: Events Management list
                // ----------------------------------------------------
                <div className="space-y-4" id="events_tabpanel">
                  <div className="p-4 bg-stone-900 border border-stone-850 rounded-xl flex items-center justify-between">
                    <div>
                      <h3 className="font-display font-semibold text-sm">Organisasi Agenda & Rencana Proyek</h3>
                      <p className="text-xs text-stone-500 mt-0.5">Tambah, ubah, dan monitoring budget event terdaftar</p>
                    </div>
                    {(sessionUser?.role === "Project Officer" || actingRole === "Project Officer" || sessionUser?.role === "Admin" || actingRole === "Admin") && (
                      <button
                        onClick={openAddEvent}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded text-xs font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Event Baru
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {events.map(ev => {
                      const evExpenses = expenses.filter(e => e.eventId === ev.id && e.status === "Approved");
                      const evIncomes = incomes.filter(i => i.eventId === ev.id && i.status === "Approved");
                      const actualSpent = evExpenses.reduce((sum, item) => sum + item.amount, 0);
                      const currentSales = evIncomes.reduce((sum, item) => sum + item.amount, 0);
                      const usedPercent = Math.round((actualSpent / ev.budgetLimit) * 100);

                      return (
                        <div key={ev.id} className="bg-stone-900 border border-stone-850 rounded-xl p-4 flex flex-col justify-between relative group">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold font-mono border ${
                                ev.status === "Planning" ? "bg-amber-500/15 text-amber-300 border-amber-550/20" :
                                ev.status === "Running" ? "bg-sky-500/15 text-sky-300 border-sky-550/20 animate-pulse" :
                                "bg-emerald-500/15 text-emerald-300 border-emerald-550/20"
                              }`}>
                                {ev.status}
                              </span>
                              <span className="text-[10px] font-mono text-stone-500">{formatDate(ev.date)}</span>
                            </div>

                            <h4 
                              onClick={() => setSelectedEventDetail(ev)}
                              className="font-display font-bold text-stone-200 group-hover:text-blue-400 cursor-pointer transition-colors text-sm line-clamp-1"
                            >
                              {ev.name}
                            </h4>
                            <p className="text-xs text-stone-400 mt-1 line-clamp-2 min-h-[32px]">{ev.description}</p>

                            <div className="grid grid-cols-2 gap-2 my-3 text-[11px] font-mono bg-stone-950 p-2 rounded">
                              <div>
                                <span className="text-stone-500 block uppercase text-[9px]">Budget Limit</span>
                                <span className="text-stone-300 font-semibold">{formatCurrency(ev.budgetLimit)}</span>
                              </div>
                              <div>
                                <span className="text-stone-500 block uppercase text-[9px]">Realisasi</span>
                                <span className={`font-semibold ${actualSpent > ev.budgetLimit ? "text-rose-400" : "text-stone-300"}`}>
                                  {formatCurrency(actualSpent)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="space-y-1 mb-3">
                              <div className="flex justify-between items-center text-[10px] font-mono text-stone-500">
                                <span>Pemakaian budget:</span>
                                <span className={usedPercent > 100 ? "text-rose-400" : "text-stone-350"}>{usedPercent}%</span>
                              </div>
                              <div className="w-full h-1 bg-stone-800 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded ${usedPercent > 90 ? "bg-rose-500" : "bg-blue-600"}`}
                                  style={{ width: `${Math.min(usedPercent, 100)}%` }}
                                ></div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-stone-820 pt-2.5">
                              <button
                                onClick={() => setSelectedEventDetail(ev)}
                                className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
                              >
                                Detail Audit & RAB
                              </button>

                              {(sessionUser?.role === "Project Officer" || actingRole === "Project Officer" || sessionUser?.role === "Admin" || actingRole === "Admin") && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openEditEvent(ev)}
                                    className="p-1 hover:bg-stone-800 rounded text-stone-400 hover:text-stone-200 border border-stone-820"
                                    title="Edit Informasi Event"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteEvent(ev.id)}
                                    className="p-1 hover:bg-rose-500/10 rounded text-stone-400 hover:text-rose-400 border border-stone-820"
                                    title="Hapus Event"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : currentTab === "expenses" ? (
                <FinanceTables
                  events={events}
                  expenses={expenses}
                  incomes={incomes}
                  actingRole={actingRole}
                  userName={sessionUser?.name || "Budi S."}
                  onUpdateExpenses={handleUpdateExpenses}
                  onUpdateIncomes={handleUpdateIncomes}
                  onTriggerLog={handleTriggerLog}
                  tabScope="expenses"
                />
              ) : currentTab === "incomes" ? (
                <FinanceTables
                  events={events}
                  expenses={expenses}
                  incomes={incomes}
                  actingRole={actingRole}
                  userName={sessionUser?.name || "Budi S."}
                  onUpdateExpenses={handleUpdateExpenses}
                  onUpdateIncomes={handleUpdateIncomes}
                  onTriggerLog={handleTriggerLog}
                  tabScope="incomes"
                />
              ) : currentTab === "approvals" ? (
                <FinanceTables
                  events={events}
                  expenses={expenses}
                  incomes={incomes}
                  actingRole={actingRole}
                  userName={sessionUser?.name || "Budi S."}
                  onUpdateExpenses={handleUpdateExpenses}
                  onUpdateIncomes={handleUpdateIncomes}
                  onTriggerLog={handleTriggerLog}
                  tabScope="approvals"
                />
              ) : currentTab === "company_finance" ? (
                // ----------------------------------------------------
                // TABPANEL: Company Finance
                // ----------------------------------------------------
                <div className="space-y-6" id="company_finance_tabpanel">
                  
                  {/* Financial overview ledger */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-stone-900 border border-stone-850 p-5 rounded-xl">
                      <span className="text-[10px] text-stone-500 uppercase font-mono block">Arus Kas Masuk Kantor HQ</span>
                      <strong className="text-xl font-mono text-emerald-400 block mt-1.5">{formatCurrency(totalCfIncomes)}</strong>
                      <span className="text-[10px] text-stone-400 block mt-1">Suntikan dana dividen festival</span>
                    </div>

                    <div className="bg-stone-900 border border-stone-850 p-5 rounded-xl">
                      <span className="text-[10px] text-stone-500 uppercase font-mono block">Arus Kas Keluar Kantor HQ</span>
                      <strong className="text-xl font-mono text-rose-450 block mt-1.5">{formatCurrency(totalCfExpenses)}</strong>
                      <span className="text-[10px] text-stone-400 block mt-1">Operasional server, sewa HQ & utility</span>
                    </div>

                    <div className="bg-stone-900 border border-stone-850 p-5 rounded-xl bg-gradient-to-br from-blue-950/15 to-stone-900">
                      <span className="text-[10px] text-stone-500 uppercase font-mono block">Total Pendapatan Tertunda (Receivables)</span>
                      <strong className="text-xl font-mono text-blue-400 block mt-1.5">{formatCurrency(pendingIncomesSum)}</strong>
                      <span className="text-[10px] text-stone-400 block mt-1">Outstanding tagihan sponsor partner</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* HQ Office Balance Ledger list */}
                    <div className="bg-stone-900 border border-stone-850 rounded-xl p-5 space-y-4">
                      <h3 className="text-xs font-semibold uppercase text-stone-400 tracking-wider border-b border-stone-850 pb-2 flex items-center gap-1.5">
                        <Landmark className="w-4 h-4 text-blue-400" /> Rincian Transaksi Pengeluaran Company HQ
                      </h3>

                      <div className="space-y-2 max-h-[290px] overflow-y-auto">
                        {companyFinance.map(item => (
                          <div key={item.id} className="p-3 bg-stone-950/50 rounded-lg border border-stone-850 flex items-center justify-between text-xs font-sans">
                            <div>
                              <strong className="text-stone-200 block">{item.name}</strong>
                              <span className="text-[10px] text-stone-500 font-mono mt-0.5 block">{item.date} • {item.category}</span>
                            </div>
                            <strong className={`font-mono ${item.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                              {item.type === "income" ? "+" : "-"}{formatCurrency(item.amount)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Resources Portfolio Assets */}
                    <div className="bg-stone-900 border border-stone-850 rounded-xl p-5 space-y-4">
                      <h3 className="text-xs font-semibold uppercase text-stone-400 tracking-wider border-b border-stone-850 pb-2 flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-amber-500" /> Monitoring Aset & Sumber Likuiditas
                      </h3>

                      <div className="space-y-3">
                        {assets.map(asset => {
                          let catColor = "text-blue-400 bg-blue-500/10";
                          if (asset.category === "Receivable") catColor = "text-amber-400 bg-amber-500/10";
                          else if (asset.category === "Deposit") catColor = "text-purple-400 bg-purple-500/10";

                          return (
                            <div key={asset.id} className="p-3 bg-stone-950/40 rounded-lg border border-stone-850 flex items-center justify-between text-xs">
                              <div>
                                <strong className="text-stone-300 block">{asset.name}</strong>
                                <span className={`text-[9px] font-mono font-medium px-2 py-0.5 rounded-full inline-block mt-1 ${catColor}`}>
                                  {asset.category}
                                </span>
                              </div>
                              <strong className="font-mono text-stone-200 text-sm">{formatCurrency(asset.value)}</strong>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                </div>
              ) : currentTab === "workspace" ? (
                // ----------------------------------------------------
                // TABPANEL: Google Workspace Hub
                // ----------------------------------------------------
                <WorkspaceHub
                  events={events}
                  expenses={expenses}
                  incomes={incomes}
                  actingRole={actingRole}
                  userName={sessionUser?.name || "User"}
                  onAddEvent={(newEvent) => {
                    const nextEvents = [newEvent, ...events];
                    setEvents(nextEvents);
                    syncDatabaseWithBackend({ events: nextEvents });
                  }}
                  onTriggerLog={handleTriggerLog}
                  showToast={showToast}
                />
              ) : currentTab === "export" ? (
                // ----------------------------------------------------
                // TABPANEL: Export Center Main Menu
                // ----------------------------------------------------
                <div className="bg-stone-900 border border-stone-850 rounded-xl p-8 max-w-xl mx-auto text-center space-y-4" id="export_center_tabpanel">
                  <Download className="w-12 h-12 text-blue-500 mx-auto animate-bounce" />
                  <h3 className="font-display font-semibold text-stone-200">Export Center & File Compilers</h3>
                  <p className="text-xs text-stone-400 leading-relaxed max-w-md mx-auto">
                    Keluarkan laporan pertanggungjawaban dalam modul PDF modern dengan bubuhan stempel tanda tangan digital, atau ekspor database rincian anggaran ke spreadsheet Excel (.xlsx).
                  </p>
                  <button
                    onClick={() => setShowExportModal(true)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-stone-100 font-bold rounded-lg text-xs"
                  >
                    Mulai Ekspor Dokumen
                  </button>
                </div>
              ) : (
                // ----------------------------------------------------
                // TABPANEL: System Settings
                // ----------------------------------------------------
                <div className="bg-stone-900 border border-stone-850 rounded-xl p-6 max-w-2xl mx-auto space-y-6" id="settings_tabpanel">
                  <div className="border-b border-stone-850 pb-3">
                    <h3 className="font-display font-semibold text-stone-200">Sistem Konfigurasi Keuangan</h3>
                    <p className="text-xs text-stone-500 mt-0.5">Atur limitasi sistem & alert warning budget</p>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="space-y-1.5">
                      <label className="text-stone-400 font-semibold block">Persentase Batas Warning Penggunaan Anggaran (%)</label>
                      <input
                        type="number"
                        min={50}
                        max={95}
                        value={overbudgetAlertThreshold}
                        onChange={(e) => setOverbudgetAlertThreshold(parseInt(e.target.value))}
                        className="w-48 bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none focus:border-blue-500"
                      />
                      <span className="text-[10px] text-stone-500 block mt-1">
                        Sistem akan membangkitkan alert warning jika belanja event menyentuh angka overbudget ini.
                      </span>
                    </div>

                    {/* Profil Pengguna section bar */}
                    {sessionUser && (
                      <div className="space-y-2 pt-4 border-t border-stone-850">
                        <span className="text-stone-400 font-semibold block">Edit Nama Pengguna (Profil)</span>
                        <p className="text-[10px] text-stone-500 block">
                          Ubah nama lengkap Anda yang terdaftar pada sistem keuangan di sini. Perubahan akan langsung disinkronkan ke seluruh database log dan laporan.
                        </p>
                        <div className="flex gap-2 max-w-md pt-1">
                          <input
                            type="text"
                            value={profileNameInput}
                            onChange={(e) => setProfileNameInput(e.target.value)}
                            className="flex-1 bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none focus:border-blue-500 font-sans text-xs"
                            placeholder="Nama Lengkap Baru..."
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateProfileName(profileNameInput)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-stone-100 font-semibold rounded text-xs transition-colors cursor-pointer"
                          >
                            Simpan Perubahan
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5 pt-4 border-t border-stone-850">
                      <span className="text-stone-400 font-semibold block">Database Reset & Demo Seed</span>
                      <p className="text-[10px] text-stone-500 block">
                        Ingin mengulang simulasi transaksi atau membutuhkan set dummy data awal festival yang fresh?
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm("Reset ulang database & data transaksi ke dummy data default awal?")) {
                            setIsLoading(true);
                            const res = await fetch("/api/db/reset", { method: "POST" });
                            if (res.ok) {
                              showToast("Database disetel ulang ke sample data default festival!", "info");
                              fetchData();
                            }
                          }
                        }}
                        className="px-4 py-2 bg-rose-600/10 hover:bg-rose-600/25 border border-rose-500/20 text-rose-400 rounded font-semibold text-xs transition-all mt-2"
                      >
                        Reset Database & Seeding Fresh
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </main>

          {/* EVENT DETAIL AUDIT OVERLAY MODAL */}
          {selectedEventDetail && (
            <EventDetailModal
              event={selectedEventDetail}
              expenses={expenses}
              incomes={incomes}
              onClose={() => setSelectedEventDetail(null)}
            />
          )}

          {/* EXPORT OVERLAY MODAL */}
          {showExportModal && (
            <ExportModal
              events={events}
              expenses={expenses}
              incomes={incomes}
              onClose={() => setShowExportModal(false)}
              onSuccess={(msg) => showToast(msg, "success")}
            />
          )}

          {/* EVENT ADD/EDIT OVERLAY MODAL */}
          {showAddEventModal && (
            <div className="fixed inset-0 z-55 flex items-center justify-center bg-stone-950/85 backdrop-blur-md p-4">
              <div className="bg-stone-900 border border-stone-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-stone-100 text-xs">
                    {editingEvent ? "Edit Agenda Event" : "Daftarkan Event Baru"}
                  </h3>
                  <button
                    onClick={() => setShowAddEventModal(false)}
                    className="p-1 rounded bg-stone-950 border border-stone-820 text-stone-400 hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={(e) => handleSaveEvent(e, eventForm)} className="p-5 space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Nama Event / Konser Musik *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Pravaha Electronic Music Festival 2026"
                      value={eventForm.name}
                      onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Batas Anggaran (Budget Limit) *</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 150000000"
                        value={eventForm.budgetLimit}
                        onChange={(e) => setEventForm({ ...eventForm, budgetLimit: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Target Pemasukan (Revenue) *</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 250000000"
                        value={eventForm.targetRevenue}
                        onChange={(e) => setEventForm({ ...eventForm, targetRevenue: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Rencana Tanggal Pelaksanaan</label>
                      <input
                        type="date"
                        value={eventForm.date}
                        onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none font-sans"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Event Status</label>
                      <select
                        value={eventForm.status}
                        onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                      >
                        <option value="Planning">Planning</option>
                        <option value="Running">Running</option>
                        <option value="Finished">Finished</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Nama PIC Pelaksana</label>
                      <input
                        type="text"
                        placeholder="Contoh: Rafian D."
                        value={eventForm.PIC}
                        onChange={(e) => setEventForm({ ...eventForm, PIC: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-stone-400 font-semibold block">Target Margin Laba Bersih (%)</label>
                      <input
                        type="number"
                        placeholder="Contoh: 30"
                        value={eventForm.marginTargetPercent}
                        onChange={(e) => setEventForm({ ...eventForm, marginTargetPercent: e.target.value })}
                        className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 font-mono focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 font-semibold block">Lokasi Venue / Gedung Konser</label>
                    <input
                      type="text"
                      placeholder="Contoh: GWK Cultural Park, Bali"
                      value={eventForm.location}
                      onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-stone-400 block font-semibold">Deskripsi Tambahan Event</label>
                    <textarea
                      rows={2}
                      placeholder="Tulis ringkasan singkat event.."
                      value={eventForm.description}
                      onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                      className="w-full bg-stone-950 border border-stone-800 rounded p-2 text-stone-200 focus:outline-none"
                    />
                  </div>

                  <div className="pt-3 border-t border-stone-800 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddEventModal(false)}
                      className="flex-1 py-1.5 bg-stone-850 hover:bg-stone-800 text-stone-300 rounded font-semibold text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-stone-100 rounded font-bold text-xs shadow-md"
                    >
                      Daftarkan Event
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* CUSTOM EVENT DELETE CONFIRMATION MODAL (Non-blocking Iframe friendly) */}
          {eventToDelete && (
            <div className="fixed inset-0 z-55 flex items-center justify-center bg-stone-950/85 backdrop-blur-md p-4">
              <div className="bg-stone-900 border border-stone-800 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-rose-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    Konfirmasi Hapus Event
                  </h3>
                  <button
                    onClick={() => setEventToDelete(null)}
                    className="p-1 rounded bg-stone-950 border border-stone-820 text-stone-400 hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4 text-xs">
                  <p className="text-stone-300 leading-relaxed font-sans">
                    Apakah Anda yakin ingin menghapus proyek event <strong className="text-white">"{eventToDelete.name}"</strong> beserta seluruh data keuangan (belanja, pendapatan) dan rencana anggaran biayanya secara permanen dari database?
                  </p>
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 p-3 rounded text-[10px] space-y-1">
                    <span className="font-bold block text-rose-400">PERINGATAN KERAS:</span>
                    <p className="leading-tight text-stone-400">Tindakan ini permanen dan tidak dapat dibatalkan. Seluruh history transaksi keuangan di dalamnya juga akan terhapus secara menyeluruh.</p>
                  </div>
                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setEventToDelete(null)}
                      className="flex-1 py-2 bg-stone-850 hover:bg-stone-850/80 text-stone-300 rounded font-semibold transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDeleteEvent(eventToDelete.id)}
                      className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded shadow-md transition-colors cursor-pointer"
                    >
                      Ya, Hapus Permanen
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CUSTOM DATABASE RESET CONFIRMATION MODAL */}
          {showResetConfirmModal && (
            <div className="fixed inset-0 z-55 flex items-center justify-center bg-stone-950/85 backdrop-blur-md p-4">
              <div className="bg-stone-900 border border-stone-800 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-rose-400 text-xs flex items-center gap-2">
                    <RefreshCcw className="w-4 h-4 text-amber-500" />
                    Reset & Seed Database
                  </h3>
                  <button
                    onClick={() => setShowResetConfirmModal(false)}
                    className="p-1 rounded bg-stone-950 border border-stone-820 text-stone-400 hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-4 text-xs">
                  <p className="text-stone-300 leading-relaxed font-sans">
                    Apakah Anda yakin ingin menyetel ulang (reset) database dan data transaksi finansial Anda kembali ke sample data default bawaan?
                  </p>
                  <p className="text-[10px] text-stone-500 leading-tight">
                    Tindakan ini akan mengembalikan user, event, pengeluaran, pemasukan, log, dsb ke setingan demo EO Finance semula.
                  </p>
                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowResetConfirmModal(false)}
                      className="flex-1 py-2 bg-stone-850 hover:bg-stone-850/80 text-stone-300 rounded font-semibold transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setShowResetConfirmModal(false);
                        setIsLoading(true);
                        try {
                          const res = await fetch("/api/db/reset", { method: "POST" });
                          if (res.ok) {
                            showToast("Database disetel ulang ke sample data default festival!", "info");
                            fetchData();
                          } else {
                            throw new Error();
                          }
                        } catch (err) {
                          showToast("Gagal melakukan reset database.", "error");
                        } finally {
                          setIsLoading(false);
                        }
                      }}
                      className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded shadow-md transition-colors cursor-pointer"
                    >
                      Ya, Reset Database
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
