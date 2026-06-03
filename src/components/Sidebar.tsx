import { useState } from "react";
import { 
  Building2, Calendar, ClipboardCheck, LayoutDashboard, 
  TrendingUp, Wallet, Download, Settings, LogOut, CheckSquare, 
  Menu, X, Bell, ShieldAlert, Award, User, RefreshCcw, ChevronsUpDown, Edit,
  HardDrive
} from "lucide-react";
import { UserRole } from "../types";

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  actingRole: UserRole;
  setActingRole: (role: UserRole) => void;
  originalRole: UserRole;
  pendingApprovalsCount: number;
  onLogout: () => void;
  userName: string;
  onEditUserName?: (newName: string) => void;
}

export default function Sidebar({
  currentTab,
  setTab,
  actingRole,
  setActingRole,
  originalRole,
  pendingApprovalsCount,
  onLogout,
  userName,
  onEditUserName,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isEditingSidebarName, setIsEditingSidebarName] = useState(false);
  const [newSidebarName, setNewSidebarName] = useState("");

  const handleSaveSidebarName = () => {
    if (newSidebarName.trim() && onEditUserName) {
      onEditUserName(newSidebarName.trim());
      setIsEditingSidebarName(false);
    }
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: "Admin" },
    { id: "events", label: "Event List", icon: Calendar, minRole: "Admin" },
    { id: "expenses", label: "Operational Expense", icon: Wallet, minRole: "Admin" },
    { id: "incomes", label: "Income Management", icon: TrendingUp, minRole: "Admin" },
    { id: "approvals", label: "Approval Center", icon: ClipboardCheck, minRole: "Admin", badge: pendingApprovalsCount },
    { id: "company_finance", label: "Company Finance", icon: Building2, minRole: "Project Officer" },
    { id: "workspace", label: "Workspace Hub", icon: HardDrive, minRole: "Admin" },
    { id: "export", label: "Export Center", icon: Download, minRole: "Admin" },
    { id: "settings", label: "Settings", icon: Settings, minRole: "Admin" },
  ];

  const handleSwitchTab = (tabId: string) => {
    setTab(tabId);
    setMobileOpen(false);
  };

  const toggleRoleView = () => {
    if (originalRole !== "Project Officer") return;
    const nextRole = actingRole === "Project Officer" ? "Admin" : "Project Officer";
    setActingRole(nextRole);
    setProfileOpen(false);
    
    // Auto re-route to dashboard upon role changing to avoid permission blocks
    setTab("dashboard");
  };

  return (
    <>
      {/* Mobile Top Responsive Navbar Header */}
      <header className="md:hidden bg-[#0c0c0e] border-b border-slate-800 h-16 px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center font-display font-bold text-white ring-2 ring-indigo-500/20">
            F
          </div>
          <span className="font-display font-semibold text-sm tracking-tight text-white">
            EO Finance <span className="text-indigo-400">System</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {actingRole === "Admin" && originalRole === "Project Officer" && (
            <span className="text-[9px] bg-indigo-500/10 text-indigo-400 font-mono px-2 py-0.5 rounded-full border border-indigo-500/20">
              Admin View
            </span>
          )}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 bg-[#09090b] border border-slate-800 rounded-lg text-slate-400 hover:text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Primary Desktop Sidebar Component */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0c0c0e] border-r border-slate-800 flex flex-col justify-between transform transition-transform duration-200 ease-in-out md:translate-x-0 ${
          mobileOpen ? "translate-x-0 top-16 md:top-0" : "-translate-x-full md:translate-x-0"
        }`}
        id="sidebar_nav"
      >
        {/* Upper Brand Section */}
        <div className="flex flex-col h-full overflow-y-auto">
          {/* Brand header - Hidden on mobile drawer layer since header is visible */}
          <div className="hidden md:flex items-center gap-3 px-6 py-5 border-b border-slate-800/80">
            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center font-display font-bold text-white ring-4 ring-indigo-500/10 shadow-lg shadow-indigo-500/10">
              F
            </div>
            <div>
              <h1 className="font-display text-base font-bold text-white tracking-tight leading-none">
                EO Finance <span className="text-indigo-400">System</span>
              </h1>
              <p className="text-[10px] text-slate-500 mt-0.5">Event & Concert Controller</p>
            </div>
          </div>

          {/* Current Mode Info Bar - Highlights Admin Switch status elegantly */}
          {originalRole === "Project Officer" && (
            <div className="px-4 py-3.5 mx-4 my-3 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-indigo-400" /> Mode:
                </span>
                <span className="font-mono font-bold text-white">
                  {actingRole}
                </span>
              </div>
              {actingRole === "Admin" ? (
                <div className="mt-2 text-center">
                  <span className="text-[9px] text-indigo-400 bg-indigo-950/40 border border-indigo-800/30 px-2 py-0.5 rounded block font-mono">
                    Currently using Admin View
                  </span>
                  <button
                    onClick={toggleRoleView}
                    className="mt-2 w-full text-[10px] bg-slate-800/80 hover:bg-slate-700 hover:text-white text-slate-300 font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1 transition-colors"
                  >
                    <RefreshCcw className="w-2.5 h-2.5" /> Back to PO Mode
                  </button>
                </div>
              ) : (
                <button
                  onClick={toggleRoleView}
                  className="w-full mt-3 bg-white text-black text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-2 shadow-lg shadow-white/5 active:scale-95 transition-transform"
                >
                  <RefreshCcw className="w-3 h-3 animate-spin-slow" /> Switch to Admin View
                </button>
              )}
            </div>
          )}

          {/* User blocked warnings if Admin Role is genuine without possibility of switching */}
          {originalRole === "Admin" && (
            <div className="px-4 py-2 mx-4 my-3 bg-slate-900/40 border border-slate-800/60 rounded-xl flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></div>
              <span className="text-[10px] text-slate-400">Logged in as Genuine Admin view</span>
            </div>
          )}

          {/* Navigation Links List */}
          <nav className="flex-1 px-3 py-2 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              
              // Filter options depending on Current Acting Role parameters
              if (item.minRole === "Project Officer" && actingRole !== "Project Officer") {
                return null; // Don't show PO-exclusive tabs like Company Finance to Acting Admins
              }

              // Special treatment for approvals badge highlight
              const badgeCount = item.badge || 0;

              return (
                <button
                  key={item.id}
                  onClick={() => handleSwitchTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors border group ${
                    currentTab === item.id
                      ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
                      : "bg-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${currentTab === item.id ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-400"}`} />
                    <span>{item.label}</span>
                  </div>
                  {badgeCount > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold leading-none ${
                      currentTab === item.id
                        ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                        : "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                    }`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Lower Credentials Profile Dropdown Section */}
        <div className="p-4 border-t border-slate-800 bg-[#0c0c0e]/80 backdrop-blur-md">
          <div className="relative">
            {profileOpen && (
              <div className="absolute bottom-12 left-0 right-0 bg-slate-900 border border-slate-800 rounded-xl p-2 shadow-2xl z-50">
                <div className="px-3 py-2 border-b border-slate-800 mb-1">
                  <p className="text-xs text-slate-500 uppercase font-mono">User Identity</p>
                  
                  {isEditingSidebarName ? (
                    <div className="space-y-1.5 mt-1.5">
                      <input
                        type="text"
                        value={newSidebarName}
                        onChange={(e) => setNewSidebarName(e.target.value)}
                        className="w-full bg-[#050506] border border-slate-700 rounded text-xs p-1.5 text-slate-200 focus:outline-none focus:border-indigo-500 font-sans"
                        placeholder="New Username..."
                      />
                      <div className="flex gap-1.5">
                        <button
                          onClick={handleSaveSidebarName}
                          className="flex-1 text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1 rounded transition-colors cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setIsEditingSidebarName(false)}
                          className="flex-1 text-[10px] bg-slate-800 hover:bg-slate-750 text-slate-300 py-1 rounded transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mt-1">
                      <div className="overflow-hidden mr-2">
                        <p className="text-sm font-semibold text-slate-200 truncate pr-1">{userName}</p>
                        <p className="text-[10px] text-slate-400 font-mono italic truncate">
                          {originalRole === "Project Officer" ? "po" : "admin"}@eofinance.com
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setNewSidebarName(userName);
                          setIsEditingSidebarName(true);
                        }}
                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer"
                        title="Edit Name"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                
                {originalRole === "Project Officer" && (
                  <button
                    onClick={toggleRoleView}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white rounded-lg flex items-center gap-2"
                  >
                    <RefreshCcw className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Switch Role View</span>
                  </button>
                )}

                <button
                  onClick={onLogout}
                  className="w-full text-left px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 rounded-lg flex items-center gap-2 border-t border-slate-800 mt-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            )}

            <div 
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center justify-between p-2 bg-slate-900/50 hover:bg-slate-800/80 border border-slate-800/85 rounded-xl cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-left overflow-hidden">
                  <p className="text-xs font-semibold text-slate-200 truncate pr-2">{userName}</p>
                  <p className="text-[10px] text-slate-500 truncate">{actingRole}</p>
                </div>
              </div>
              <ChevronsUpDown className="w-3.5 h-3.5 text-slate-500 mr-1" />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
