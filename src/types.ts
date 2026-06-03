export type UserRole = 'Project Officer' | 'Admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export type EventStatus = 'Planning' | 'Running' | 'Finished';
export type FinancialHealth = 'Safe' | 'Warning' | 'Critical';

export interface Event {
  id: string;
  name: string;
  location: string;
  date: string;
  PIC: string;
  description: string;
  budgetLimit: number;
  targetRevenue: number;
  marginTargetPercent: number; // e.g. 30 for 30%
  status: EventStatus;
}

export type IncomeCategory = 'Sponsor' | 'Ticketing' | 'Tenant' | 'Investor' | 'Merchandise' | 'Brand activation';

export interface Income {
  id: string;
  eventId: string;
  eventName: string;
  name: string;
  amount: number;
  category: IncomeCategory;
  description: string;
  date: string;
  receiptUrl?: string;
  status: 'Pending' | 'Approved';
  uploaderName: string;
  uploaderRole: UserRole;
  timestamp: string;
}

export type ExpenseCategory = 
  | 'Production' 
  | 'Marketing' 
  | 'Operational' 
  | 'Hospitality' 
  | 'Transport' 
  | 'Crew' 
  | 'Documentation' 
  | 'F&B' 
  | 'Talent' 
  | 'Logistik' 
  | 'Miscellaneous';

export interface Expense {
  id: string;
  eventId: string;
  eventName: string;
  name: string;
  category: ExpenseCategory;
  subcategory: string;
  division: string;
  amount: number;
  paymentMethod: string;
  description: string;
  date: string;
  receiptUrl?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Reimbursed';
  rejectReason?: string;
  uploaderName: string;
  uploaderRole: UserRole;
  timestamp: string;
  approvalTimestamp?: string;
  approvalHistory?: Array<{
    status: string;
    adminName: string;
    timestamp: string;
    notes?: string;
  }>;
}

export interface ActivityLog {
  id: string;
  text: string;
  type: 'info' | 'warning' | 'success' | 'danger';
  timestamp: string;
}

export interface CompanyFinanceItem {
  id: string;
  type: 'income' | 'expense';
  name: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  referenceId?: string; // e.g., event ID
}

export interface CompanyFinanceSummary {
  cashflow: CompanyFinanceItem[];
  assets: Array<{
    id: string;
    name: string;
    value: number;
    category: 'Liquid Cash' | 'Receivable' | 'Equipment' | 'Deposit';
    lastUpdated: string;
  }>;
}

export interface DashboardStats {
  totalBudget: number;
  totalExpense: number;
  remainingBudget: number;
  targetRevenue: number;
  currentRevenue: number;
  marginProgress: number;
  estimatedProfit: number;
}
