/**
 * PG Mate — Multi-PG Owner Operations Service
 * Powers: Multi-PG Properties, UPI QR Verification, Expense Ledger, Staff & RBAC,
 * Weekly Mess Menu, Visitor Logs, Leave Requests, Reports & Audit Logs.
 */

export interface PgPropertyRecord {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  description: string;
  facilities: string[];
  rules: string;
  checkin_time: string;
  checkout_time: string;
  default_rent: number;
  upi_id: string;
  upi_qr_image?: string; // base64 uploaded QR
  status: 'Active' | 'Inactive';
  created_at: string;
}

export interface UpiSubmissionRecord {
  id: string;
  property_id: string;
  resident_name: string;
  resident_phone: string;
  room_number: string;
  amount: number;
  billing_month: string;
  utr_number: string;
  screenshot_data?: string;
  status: 'Pending Verification' | 'Verified' | 'Rejected';
  submitted_at: string;
  verified_at?: string;
}

export type ExpenseCategory =
  | 'Electricity'
  | 'Water'
  | 'Internet'
  | 'Grocery'
  | 'Food'
  | 'Staff Salaries'
  | 'Maintenance'
  | 'Cleaning'
  | 'Other';

export interface ExpenseRecord {
  id: string;
  property_id: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  bill_image?: string;
}

export type StaffRole =
  | 'Manager'
  | 'Accountant'
  | 'Warden'
  | 'Cleaner'
  | 'Security'
  | 'Cook'
  | 'Maintenance';

export interface StaffRecord {
  id: string;
  property_id: string;
  full_name: string;
  phone: string;
  role: StaffRole;
  salary: number;
  daily_task: string;
  task_done_today: boolean;
  present_today: boolean;
  joined_date: string;
}

export interface DayMessMenu {
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export interface VisitorRecord {
  id: string;
  property_id: string;
  visitor_name: string;
  visitor_phone: string;
  resident_name: string;
  room_number: string;
  entry_time: string;
  exit_time?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Exited';
}

export interface LeaveRequestRecord {
  id: string;
  property_id: string;
  resident_name: string;
  resident_phone: string;
  room_number: string;
  departure_date: string;
  return_date: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface AuditLogRecord {
  id: string;
  action: string;
  module: string;
  timestamp: string;
}

const KEYS = {
  PROPERTIES: 'pg_ops_properties_v1',
  UPI: 'pg_ops_upi_submissions_v1',
  EXPENSES: 'pg_ops_expenses_v1',
  STAFF: 'pg_ops_staff_v1',
  MESS: 'pg_ops_mess_menu_v1',
  VISITORS: 'pg_ops_visitors_v1',
  LEAVES: 'pg_ops_leaves_v1',
  AUDIT: 'pg_ops_audit_logs_v1',
};

const todayReadable = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const nowTimeReadable = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const DEFAULT_MESS_MENU: DayMessMenu[] = [
  { day: 'Monday', breakfast: 'Idli, Vada & Sambar', lunch: 'Rice, Dal Tadka, Mix Veg, Curd', snacks: 'Tea & Samosa', dinner: 'Chapati, Paneer Butter Masala, Rice' },
  { day: 'Tuesday', breakfast: 'Poha & Boiled Eggs / Fruits', lunch: 'Jeera Rice, Rajma, Salad', snacks: 'Coffee & Biscuits', dinner: 'Phulka, Aloo Gobi, Dal Fry' },
  { day: 'Wednesday', breakfast: 'Masala Dosa & Chutney', lunch: 'Rice, Sambar, Bhindi Fry', snacks: 'Tea & Pakoda', dinner: 'Veg Pulao / Egg Curry & Raita' },
  { day: 'Thursday', breakfast: 'Aloo Paratha & Curd', lunch: 'Rice, Chole, Cucumber Salad', snacks: 'Tea & Sandwich', dinner: 'Chapati, Dal Makhani, Rice' },
  { day: 'Friday', breakfast: 'Upma & Kesari Bath', lunch: 'Rice, Kadhi Pakoda, Dry Sabzi', snacks: 'Coffee & Puffs', dinner: 'Chapati, Veg Kurma, Fried Rice' },
  { day: 'Saturday', breakfast: 'Puri Bhaji', lunch: 'Lemon Rice, Dal, Papad', snacks: 'Tea & Bhel', dinner: 'Chapati, Matar Paneer, Sweet' },
  { day: 'Sunday', breakfast: 'Chole Bhature / Bread Omelette', lunch: 'Special Veg/Chicken Biryani & Raita', snacks: 'Tea & Cake', dinner: 'Light Khichdi, Roti & Sabzi' },
];

export const ROLE_PERMISSIONS_MATRIX: {
  role: string;
  properties: boolean;
  rooms: boolean;
  residents: boolean;
  finance: boolean;
  complaints: boolean;
  staff: boolean;
}[] = [
  { role: 'Owner', properties: true, rooms: true, residents: true, finance: true, complaints: true, staff: true },
  { role: 'Manager', properties: true, rooms: true, residents: true, finance: false, complaints: true, staff: true },
  { role: 'Accountant', properties: false, rooms: false, residents: true, finance: true, complaints: false, staff: false },
  { role: 'Warden', properties: false, rooms: true, residents: true, finance: false, complaints: true, staff: false },
  { role: 'Staff', properties: false, rooms: false, residents: false, finance: false, complaints: true, staff: false },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {}
  return fallback;
}

export const ownerOpsService = {
  // ─── AUDIT LOGS ───
  getAuditLogs(): AuditLogRecord[] {
    return readJson<AuditLogRecord[]>(KEYS.AUDIT, []);
  },

  logAudit(module: string, action: string): void {
    const list = this.getAuditLogs();
    list.unshift({
      id: `aud-${Date.now()}`,
      module,
      action,
      timestamp: `${todayReadable()} ${nowTimeReadable()}`,
    });
    localStorage.setItem(KEYS.AUDIT, JSON.stringify(list.slice(0, 60)));
  },

  // ─── MODULE 2: MULTI-PG PROPERTIES ───
  getProperties(defaultPgName?: string, defaultPhone?: string): PgPropertyRecord[] {
    const existing = readJson<PgPropertyRecord[]>(KEYS.PROPERTIES, []);
    if (existing.length > 0) return existing;
    const primary: PgPropertyRecord = {
      id: 'pg-main-1',
      name: defaultPgName || 'Main PG Residence',
      address: 'Main Road, Bengaluru, Karnataka',
      phone: defaultPhone || '9999999999',
      email: 'owner@pgmate.in',
      description: 'Safe, modern paying guest accommodation with high-speed Wi-Fi and daily housekeeping.',
      facilities: ['High-Speed Wi-Fi', '24x7 Power Backup', 'CCTV Security', 'RO Water', 'Housekeeping'],
      rules: 'Quiet hours after 10:30 PM. Visitors allowed at reception only.',
      checkin_time: '12:00 PM',
      checkout_time: '11:00 AM',
      default_rent: 8500,
      upi_id: 'pgmate@upi',
      status: 'Active',
      created_at: todayReadable(),
    };
    localStorage.setItem(KEYS.PROPERTIES, JSON.stringify([primary]));
    return [primary];
  },

  saveProperties(list: PgPropertyRecord[]): void {
    localStorage.setItem(KEYS.PROPERTIES, JSON.stringify(list));
  },

  addProperty(data: Omit<PgPropertyRecord, 'id' | 'created_at'>): PgPropertyRecord {
    const list = this.getProperties();
    const item: PgPropertyRecord = {
      ...data,
      id: `pg-${Date.now()}`,
      created_at: todayReadable(),
    };
    list.unshift(item);
    this.saveProperties(list);
    this.logAudit('Properties', `Added PG property "${item.name}"`);
    return item;
  },

  updateProperty(id: string, patch: Partial<PgPropertyRecord>): void {
    const list = this.getProperties().map((p) => (p.id === id ? { ...p, ...patch } : p));
    this.saveProperties(list);
    this.logAudit('Properties', `Updated PG property settings (${id})`);
  },

  deleteProperty(id: string): void {
    const list = this.getProperties().filter((p) => p.id !== id);
    this.saveProperties(list);
    this.logAudit('Properties', `Deleted PG property (${id})`);
  },

  // ─── MODULE 6: UPI QR PAYMENT VERIFICATION ───
  getUpiSubmissions(): UpiSubmissionRecord[] {
    return readJson<UpiSubmissionRecord[]>(KEYS.UPI, []);
  },

  addUpiSubmission(data: Omit<UpiSubmissionRecord, 'id' | 'status' | 'submitted_at'>): UpiSubmissionRecord {
    const list = this.getUpiSubmissions();
    // Prevent duplicate UTR submissions
    if (list.some((s) => s.utr_number.toLowerCase() === data.utr_number.trim().toLowerCase())) {
      throw new Error('This UTR / Transaction reference has already been submitted.');
    }
    const item: UpiSubmissionRecord = {
      ...data,
      id: `upi-${Date.now()}`,
      status: 'Pending Verification',
      submitted_at: `${todayReadable()} ${nowTimeReadable()}`,
    };
    list.unshift(item);
    localStorage.setItem(KEYS.UPI, JSON.stringify(list));
    return item;
  },

  verifyUpiSubmission(id: string, decision: 'Verified' | 'Rejected'): void {
    const list = this.getUpiSubmissions().map((u) =>
      u.id === id ? { ...u, status: decision, verified_at: todayReadable() } : u
    );
    localStorage.setItem(KEYS.UPI, JSON.stringify(list));
    this.logAudit('UPI Verification', `Marked UPI submission ${id} as ${decision}`);
  },

  // ─── MODULE 7: EXPENSES ───
  getExpenses(): ExpenseRecord[] {
    return readJson<ExpenseRecord[]>(KEYS.EXPENSES, []);
  },

  addExpense(data: Omit<ExpenseRecord, 'id'>): ExpenseRecord {
    const list = this.getExpenses();
    const item: ExpenseRecord = { ...data, id: `exp-${Date.now()}` };
    list.unshift(item);
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(list));
    this.logAudit('Expenses', `Added ₹${item.amount} expense (${item.category}: ${item.title})`);
    return item;
  },

  deleteExpense(id: string): void {
    const list = this.getExpenses().filter((e) => e.id !== id);
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(list));
    this.logAudit('Expenses', `Deleted expense (${id})`);
  },

  // ─── MODULE 9: STAFF MANAGEMENT ───
  getStaff(): StaffRecord[] {
    return readJson<StaffRecord[]>(KEYS.STAFF, []);
  },

  addStaff(data: Omit<StaffRecord, 'id' | 'joined_date' | 'present_today' | 'task_done_today'>): StaffRecord {
    const list = this.getStaff();
    const item: StaffRecord = {
      ...data,
      id: `stf-${Date.now()}`,
      present_today: true,
      task_done_today: false,
      joined_date: todayReadable(),
    };
    list.unshift(item);
    localStorage.setItem(KEYS.STAFF, JSON.stringify(list));
    this.logAudit('Staff', `Added ${item.role}: ${item.full_name}`);
    return item;
  },

  updateStaff(id: string, patch: Partial<StaffRecord>): void {
    const list = this.getStaff().map((s) => (s.id === id ? { ...s, ...patch } : s));
    localStorage.setItem(KEYS.STAFF, JSON.stringify(list));
  },

  deleteStaff(id: string): void {
    const list = this.getStaff().filter((s) => s.id !== id);
    localStorage.setItem(KEYS.STAFF, JSON.stringify(list));
    this.logAudit('Staff', `Removed staff member (${id})`);
  },

  // ─── MODULE 10: FOOD & MESS MENU ───
  getMessMenu(): DayMessMenu[] {
    return readJson<DayMessMenu[]>(KEYS.MESS, DEFAULT_MESS_MENU);
  },

  saveMessMenu(menu: DayMessMenu[]): void {
    localStorage.setItem(KEYS.MESS, JSON.stringify(menu));
    this.logAudit('Mess Menu', 'Published updated weekly food & mess menu');
  },

  // ─── MODULE 12: VISITOR MANAGEMENT ───
  getVisitors(): VisitorRecord[] {
    return readJson<VisitorRecord[]>(KEYS.VISITORS, []);
  },

  addVisitor(data: Omit<VisitorRecord, 'id' | 'entry_time' | 'status'>): VisitorRecord {
    const list = this.getVisitors();
    const item: VisitorRecord = {
      ...data,
      id: `vis-${Date.now()}`,
      entry_time: `${todayReadable()} ${nowTimeReadable()}`,
      status: 'Approved',
    };
    list.unshift(item);
    localStorage.setItem(KEYS.VISITORS, JSON.stringify(list));
    this.logAudit('Visitors', `Logged visitor ${item.visitor_name} for Room ${item.room_number}`);
    return item;
  },

  updateVisitorStatus(id: string, status: VisitorRecord['status']): void {
    const list = this.getVisitors().map((v) =>
      v.id === id
        ? {
            ...v,
            status,
            exit_time: status === 'Exited' ? `${todayReadable()} ${nowTimeReadable()}` : v.exit_time,
          }
        : v
    );
    localStorage.setItem(KEYS.VISITORS, JSON.stringify(list));
  },

  // ─── MODULE 13: LEAVE MANAGEMENT ───
  getLeaves(): LeaveRequestRecord[] {
    return readJson<LeaveRequestRecord[]>(KEYS.LEAVES, []);
  },

  addLeave(data: Omit<LeaveRequestRecord, 'id' | 'status'>): LeaveRequestRecord {
    const list = this.getLeaves();
    const item: LeaveRequestRecord = {
      ...data,
      id: `lv-${Date.now()}`,
      status: 'Pending',
    };
    list.unshift(item);
    localStorage.setItem(KEYS.LEAVES, JSON.stringify(list));
    return item;
  },

  updateLeaveStatus(id: string, status: 'Approved' | 'Rejected'): void {
    const list = this.getLeaves().map((l) => (l.id === id ? { ...l, status } : l));
    localStorage.setItem(KEYS.LEAVES, JSON.stringify(list));
    this.logAudit('Leaves', `Marked leave request ${id} as ${status}`);
  },
};
