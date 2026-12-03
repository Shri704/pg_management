import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { pgDataService } from '../../services/pgData.service';
import {
  ownerOpsService,
  PgPropertyRecord,
  UpiSubmissionRecord,
  ExpenseRecord,
  ExpenseCategory,
  StaffRecord,
  StaffRole,
  DayMessMenu,
  VisitorRecord,
  LeaveRequestRecord,
  AuditLogRecord,
  ROLE_PERMISSIONS_MATRIX,
} from '../../services/ownerOps.service';
import { useAppDialog } from '../../components/AppDialog';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import {
  Building2,
  Receipt,
  Users,
  Utensils,
  UserCheck,
  FileBarChart2,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  QrCode,
  Download,
  Printer,
  ShieldCheck,
  Upload,
  Calendar,
  LogOut,
  Check,
  Sparkles,
} from 'lucide-react';

export type OpsTab = 'properties' | 'expenses' | 'staff' | 'mess' | 'visitors' | 'reports';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Electricity',
  'Water',
  'Internet',
  'Grocery',
  'Food',
  'Staff Salaries',
  'Maintenance',
  'Cleaning',
  'Other',
];

const STAFF_ROLES: StaffRole[] = [
  'Manager',
  'Accountant',
  'Warden',
  'Cleaner',
  'Security',
  'Cook',
  'Maintenance',
];

export const OwnerOperationsPage: React.FC<{ initialTab?: OpsTab }> = ({ initialTab }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showConfirm } = useAppDialog();
  const currentUser = authService.getCurrentUser();

  const tabFromUrl = (searchParams.get('tab') as OpsTab) || initialTab || 'properties';
  const [activeTab, setActiveTab] = useState<OpsTab>(tabFromUrl);

  const [properties, setProperties] = useState<PgPropertyRecord[]>([]);
  const [selectedPgId, setSelectedPgId] = useState<string>('all');
  const [upiSubmissions, setUpiSubmissions] = useState<UpiSubmissionRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [messMenu, setMessMenu] = useState<DayMessMenu[]>([]);
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequestRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [toast, setToast] = useState('');

  // Property Add Form (blank — owner enters real PG details)
  const [pgName, setPgName] = useState('');
  const [pgAddress, setPgAddress] = useState('');
  const [pgPhone, setPgPhone] = useState(currentUser?.phone || '');
  const [pgEmail, setPgEmail] = useState('');
  const [pgUpiId, setPgUpiId] = useState('');
  const [pgDefaultRent, setPgDefaultRent] = useState('');

  // Expense Add Form
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Electricity');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Staff Add Form
  const [stfName, setStfName] = useState('');
  const [stfPhone, setStfPhone] = useState('');
  const [stfRole, setStfRole] = useState<StaffRole>('Warden');
  const [stfSalary, setStfSalary] = useState('');
  const [stfTask, setStfTask] = useState('');

  // Visitor Add Form
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visResident, setVisResident] = useState('');
  const [visRoom, setVisRoom] = useState('');

  // Leave Add Form (Owner can also log resident leave)
  const [lvResident, setLvResident] = useState('');
  const [lvRoom, setLvRoom] = useState('');
  const [lvDepart, setLvDepart] = useState(() => new Date().toISOString().slice(0, 10));
  const [lvReturn, setLvReturn] = useState('');
  const [lvReason, setLvReason] = useState('');

  const loadAll = () => {
    setProperties(ownerOpsService.getProperties(currentUser?.orgName, currentUser?.phone));
    setUpiSubmissions(ownerOpsService.getUpiSubmissions());
    setExpenses(ownerOpsService.getExpenses());
    setStaff(ownerOpsService.getStaff());
    setMessMenu(ownerOpsService.getMessMenu());
    setVisitors(ownerOpsService.getVisitors());
    setLeaves(ownerOpsService.getLeaves());
    setAuditLogs(ownerOpsService.getAuditLogs());
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const switchTab = (tab: OpsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // ─── PROPERTY & UPI QR HANDLERS ───
  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pgName.trim()) return;
    const createdProp = ownerOpsService.addProperty({
      name: pgName.trim(),
      address: pgAddress.trim(),
      phone: pgPhone.trim(),
      email: pgEmail.trim(),
      description: '',
      facilities: [],
      rules: '',
      checkin_time: '',
      checkout_time: '',
      default_rent: Number(pgDefaultRent) || 0,
      upi_id: pgUpiId.trim(),
      status: 'Active',
    });
    if (pgUpiId.trim()) {
      apiRequest('/uploads/owner-payment-qr', {
        method: 'PUT',
        body: JSON.stringify({
          property_id: currentUser?.propertyId || createdProp.id,
          pg_name: createdProp.name,
          upi_id: pgUpiId.trim(),
        }),
      }).catch(() => {});
    }
    setPgName('');
    setPgAddress('');
    setPgEmail('');
    setPgUpiId('');
    loadAll();
    showToast('New PG Property added!');
  };

  const handleUploadPropertyQr = async (propId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showToast('Uploading UPI QR to Cloudinary...');
    const url = await uploadToCloudinary(file, 'pg-mate/upi-qr');
    ownerOpsService.updateProperty(propId, { upi_qr_image: url });
    const prop = ownerOpsService.getProperties().find((p) => p.id === propId);
    apiRequest('/uploads/owner-payment-qr', {
      method: 'PUT',
      body: JSON.stringify({
        property_id: currentUser?.propertyId || propId,
        pg_name: prop?.name || currentUser?.orgName || 'PG Mate',
        upi_id: prop?.upi_id || '',
        qr_image_url: url,
      }),
    }).catch(() => {});
    loadAll();
    showToast('Property UPI QR code uploaded & synced to residents!');
  };

  const handleVerifyUpi = (sub: UpiSubmissionRecord, decision: 'Verified' | 'Rejected') => {
    ownerOpsService.verifyUpiSubmission(sub.id, decision);
    if (decision === 'Verified') {
      const res = pgDataService.findResidentByPhone(sub.resident_phone);
      if (res) pgDataService.toggleCurrentMonthPaid(res.id, true);
      pgDataService.addNotification({
        type: 'payment_confirmation',
        title: `UPI Payment Verified (${sub.billing_month})`,
        message: `UTR ${sub.utr_number} for ₹${sub.amount.toLocaleString('en-IN')} verified by PG Owner.`,
        target_phone: sub.resident_phone,
      });
    }
    loadAll();
    showToast(`UPI submission ${decision}!`);
  };

  // ─── EXPENSE HANDLERS ───
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    ownerOpsService.addExpense({
      property_id: selectedPgId === 'all' ? properties[0]?.id || 'pg-main-1' : selectedPgId,
      category: expCategory,
      title: expTitle.trim(),
      amount: Number(expAmount),
      date: expDate,
    });
    setExpTitle('');
    setExpAmount('');
    loadAll();
    showToast('Expense recorded!');
  };

  const handleDeleteExpense = async (id: string) => {
    const ok = await showConfirm({
      title: 'Delete Expense?',
      message: 'Remove this expense record permanently?',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    ownerOpsService.deleteExpense(id);
    loadAll();
    showToast('Expense deleted.');
  };

  // ─── STAFF HANDLERS ───
  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stfName.trim()) return;
    ownerOpsService.addStaff({
      property_id: selectedPgId === 'all' ? properties[0]?.id || '' : selectedPgId,
      full_name: stfName.trim(),
      phone: stfPhone.trim(),
      role: stfRole,
      salary: Number(stfSalary) || 0,
      daily_task: stfTask.trim(),
    });
    setStfName('');
    setStfPhone('');
    setStfSalary('');
    setStfTask('');
    loadAll();
    showToast('Staff member added!');
  };

  // ─── MESS MENU HANDLERS ───
  const handleMessChange = (idx: number, field: keyof DayMessMenu, val: string) => {
    setMessMenu((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: val } : d)));
  };

  const handlePublishMessMenu = () => {
    ownerOpsService.saveMessMenu(messMenu);
    pgDataService.addNotification({
      type: 'notice',
      title: 'Weekly Mess Menu Updated',
      message: 'PG Management has published the updated Breakfast, Lunch, Snacks & Dinner menu.',
      target_phone: 'all',
    });
    loadAll();
    showToast('Weekly Mess Menu saved & published to residents!');
  };

  // ─── VISITOR & LEAVE HANDLERS ───
  const handleAddVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) return;
    ownerOpsService.addVisitor({
      property_id: selectedPgId === 'all' ? properties[0]?.id || 'pg-main-1' : selectedPgId,
      visitor_name: visName.trim(),
      visitor_phone: visPhone.trim(),
      resident_name: visResident.trim() || 'Resident',
      room_number: visRoom.trim() || '101',
    });
    setVisName('');
    setVisPhone('');
    setVisResident('');
    setVisRoom('');
    loadAll();
    showToast('Visitor entry logged!');
  };

  const handleAddLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lvResident.trim()) return;
    ownerOpsService.addLeave({
      property_id: selectedPgId === 'all' ? properties[0]?.id || 'pg-main-1' : selectedPgId,
      resident_name: lvResident.trim(),
      resident_phone: '',
      room_number: lvRoom.trim() || '101',
      departure_date: lvDepart,
      return_date: lvReturn || lvDepart,
      reason: lvReason.trim() || 'Home visit',
    });
    setLvResident('');
    setLvRoom('');
    setLvReason('');
    loadAll();
    showToast('Leave request added!');
  };

  // ─── REPORTS EXPORT (EXCEL CSV & PDF PRINT) ───
  const rooms = pgDataService.getRooms();
  const residents = pgDataService.getResidents();
  const complaints = pgDataService.getComplaints();
  const filteredExpenses =
    selectedPgId === 'all' ? expenses : expenses.filter((e) => e.property_id === selectedPgId);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const paidResidents = residents.filter((r) => pgDataService.isPaidForCurrentMonth(r));
  const collectedRent = paidResidents.reduce((s, r) => s + Number(r.monthly_rent || 0), 0);
  const pendingRent = residents
    .filter((r) => !pgDataService.isPaidForCurrentMonth(r))
    .reduce((s, r) => s + Number(r.monthly_rent || 0), 0);
  const estProfit = collectedRent - totalExpenses;

  const handleExportExcelCsv = () => {
    const rows = [
      ['PG Mate Financial & Operations Report', new Date().toLocaleDateString('en-GB')],
      [],
      ['Metric', 'Value'],
      ['Total PG Properties', String(properties.length)],
      ['Total Rooms', String(rooms.length)],
      ['Active Residents', String(residents.length)],
      ['Monthly Rent Collected (INR)', String(collectedRent)],
      ['Pending Rent (INR)', String(pendingRent)],
      ['Total Expenses (INR)', String(totalExpenses)],
      ['Estimated Profit (INR)', String(estProfit)],
      ['Total Complaints', String(complaints.length)],
      ['Staff Present Today', `${staff.filter((s) => s.present_today).length}/${staff.length}`],
      [],
      ['Expense Date', 'Category', 'Title', 'Amount (INR)'],
      ...filteredExpenses.map((e) => [e.date, e.category, e.title, String(e.amount)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PG_Mate_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Excel (CSV) report downloaded!');
  };

  const handleExportPdfReport = () => {
    const reportDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const pgTitle =
      selectedPgId === 'all'
        ? currentUser?.orgName || 'All PG Properties'
        : properties.find((p) => p.id === selectedPgId)?.name || 'PG Property';

    const expenseRows =
      filteredExpenses.length === 0
        ? '<tr><td colspan="4" style="text-align:center;color:#64748b">No expenses recorded</td></tr>'
        : filteredExpenses
            .map(
              (e) =>
                `<tr><td>${e.date}</td><td>${e.category}</td><td>${e.title}</td><td style="text-align:right;font-weight:700">₹${Number(
                  e.amount
                ).toLocaleString('en-IN')}</td></tr>`
            )
            .join('');

    const residentRows =
      residents.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:#64748b">No active residents</td></tr>'
        : residents
            .map((r) => {
              const paid = pgDataService.isPaidForCurrentMonth(r);
              return `<tr><td>${r.full_name}</td><td>Room ${r.room_number} (${r.bed_label})</td><td>${r.checkin_date}</td><td style="text-align:right">₹${Number(
                r.monthly_rent
              ).toLocaleString('en-IN')}</td><td style="font-weight:700;color:${
                paid ? '#047857' : '#b91c1c'
              }">${paid ? 'Paid' : 'Pending'}</td></tr>`;
            })
            .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>PG Mate Business Report - ${reportDate}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 12px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #2E1A05; padding-bottom: 10px; margin-bottom: 16px; }
    .header h1 { margin: 0; font-size: 20px; color: #2E1A05; }
    .header p { margin: 2px 0 0; color: #475569; font-size: 11px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; break-inside: avoid; }
    .kpi span { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi strong { display: block; font-size: 16px; margin-top: 4px; color: #0f172a; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: #2E1A05; margin: 18px 0 8px; border-left: 3px solid #D1A450; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 11px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #f8fafc; font-weight: 700; color: #334155; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .footer { margin-top: 20px; font-size: 10px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>PG Mate — Financial &amp; Operations Report</h1>
      <p>${pgTitle} • Generated on ${reportDate}</p>
    </div>
    <div style="text-align:right;font-size:11px;color:#475569">
      <div>Properties: <strong>${properties.length}</strong> | Rooms: <strong>${rooms.length}</strong></div>
      <div>Active Residents: <strong>${residents.length}</strong> | Complaints: <strong>${complaints.length}</strong></div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><span>Rent Collected</span><strong style="color:#047857">₹${collectedRent.toLocaleString('en-IN')}</strong></div>
    <div class="kpi"><span>Pending Rent</span><strong style="color:#b45309">₹${pendingRent.toLocaleString('en-IN')}</strong></div>
    <div class="kpi"><span>Total Expenses</span><strong style="color:#b91c1c">₹${totalExpenses.toLocaleString('en-IN')}</strong></div>
    <div class="kpi"><span>Est. Net Profit</span><strong>₹${estProfit.toLocaleString('en-IN')}</strong></div>
  </div>

  <h2>Residents &amp; Monthly Rent Status</h2>
  <table>
    <thead><tr><th>Resident</th><th>Room &amp; Bed</th><th>Joined Date</th><th style="text-align:right">Monthly Rent</th><th>Status</th></tr></thead>
    <tbody>${residentRows}</tbody>
  </table>

  <h2>Expense Ledger</h2>
  <table>
    <thead><tr><th>Date</th><th>Category</th><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${expenseRows}</tbody>
  </table>

  <div class="footer">Generated by PG Mate Smart PG &amp; Resident Management</div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=1100');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto animate-fade-up">
      {/* Header + PG Property Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-[#FFF5E1] flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#D1A450]" />
            <span>PG Operations Hub</span>
          </h1>
          <p className="text-xs text-[#F2D7A4] mt-0.5">
            Multi-PG Properties, UPI QR Verification, Expenses, Staff, Mess Menu, Visitors, Leaves &amp; Reports
          </p>
        </div>

        <select
          value={selectedPgId}
          onChange={(e) => setSelectedPgId(e.target.value)}
          className="px-3.5 py-2 rounded-xl text-xs font-bold"
        >
          <option value="all">All PG Properties ({properties.length})</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.status})
            </option>
          ))}
        </select>
      </div>

      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Operations Module Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'properties', label: 'PGs & UPI QR', icon: Building2 },
            { id: 'expenses', label: 'Expenses', icon: Receipt },
            { id: 'staff', label: 'Staff & Roles', icon: Users },
            { id: 'mess', label: 'Mess Menu', icon: Utensils },
            { id: 'visitors', label: 'Visitors & Leaves', icon: UserCheck },
            { id: 'reports', label: 'Reports & Audit', icon: FileBarChart2 },
          ] as { id: OpsTab; label: string; icon: any }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => switchTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap border transition ${
                active
                  ? 'bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent shadow-md'
                  : 'bg-[#2E1A05]/80 text-[#F2D7A4] border-[#A66B2E]/45 hover:border-[#D1A450]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 1: MULTI-PG PROPERTIES & UPI QR VERIFICATION            */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'properties' && (
        <div className="space-y-5">
          <form onSubmit={handleAddProperty} className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-3.5">
            <h2 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#D1A450]" />
              <span>Add New PG Property</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={pgName}
                onChange={(e) => setPgName(e.target.value)}
                placeholder="PG Name (e.g. Royal Living Block B)"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="text"
                value={pgAddress}
                onChange={(e) => setPgAddress(e.target.value)}
                placeholder="Complete Address"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="text"
                value={pgUpiId}
                onChange={(e) => setPgUpiId(e.target.value)}
                placeholder="Property UPI ID (e.g. royalpg@okicici)"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="tel"
                value={pgPhone}
                onChange={(e) => setPgPhone(e.target.value)}
                placeholder="Contact Number"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="email"
                value={pgEmail}
                onChange={(e) => setPgEmail(e.target.value)}
                placeholder="Email Address"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="text"
                inputMode="numeric"
                value={pgDefaultRent}
                onChange={(e) => setPgDefaultRent(e.target.value.replace(/\D/g, ''))}
                placeholder="Default Rent (₹)"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
            >
              Add PG Property
            </button>
          </form>

          {/* Properties Grid with UPI QR Upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {properties.map((p) => (
              <div key={p.id} className="gform-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-[#FFF5E1]">{p.name}</h3>
                    <p className="text-xs text-[#F2D7A4]">{p.address}</p>
                    <p className="text-[11px] text-[#D1A450] font-mono mt-0.5">
                      UPI: {p.upi_id} • Rent: {formatCurrency(p.default_rent)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      ownerOpsService.updateProperty(p.id, {
                        status: p.status === 'Active' ? 'Inactive' : 'Active',
                      });
                      loadAll();
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${
                      p.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {p.status}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#A66B2E]/35">
                  <div className="flex items-center gap-2.5">
                    {p.upi_qr_image ? (
                      <img
                        src={p.upi_qr_image}
                        alt="UPI QR"
                        className="w-14 h-14 rounded-xl bg-white p-1 object-contain"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/50 flex items-center justify-center text-[#D1A450]">
                        <QrCode className="w-7 h-7" />
                      </div>
                    )}
                    <label className="px-3 py-2 rounded-xl bg-[#2E1A05]/80 border border-[#D1A450]/45 text-xs font-bold text-[#FFF5E1] cursor-pointer flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#D1A450]" />
                      <span>{p.upi_qr_image ? 'Update UPI QR' : 'Upload UPI QR'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadPropertyQr(p.id, e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {properties.length > 1 && (
                    <button
                      onClick={() => {
                        ownerOpsService.deleteProperty(p.id);
                        loadAll();
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-700"
                      title="Delete PG"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* UPI QR Payment Verification Queue */}
          <div className="gform-card p-5 space-y-3">
            <h3 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D1A450]" />
              <span>UPI QR Payment Verification Queue ({upiSubmissions.length})</span>
            </h3>
            <p className="text-[11px] text-[#F2D7A4]">
              Resident-submitted UTR numbers &amp; payment screenshots require manual Owner verification before rent is marked paid.
            </p>
            {upiSubmissions.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#2E1A05]/65 border border-[#A66B2E]/35 text-xs text-[#F2D7A4]">
                No pending UPI screenshot/UTR submissions to verify.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upiSubmissions.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-black text-[#FFF5E1]">
                        {u.resident_name} (Room {u.room_number}) — {formatCurrency(u.amount)}
                      </p>
                      <p className="text-[#D1A450] font-mono">
                        UTR: {u.utr_number} • {u.billing_month} • {u.status}
                      </p>
                    </div>
                    {u.status === 'Pending Verification' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleVerifyUpi(u, 'Verified')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold"
                        >
                          Verify Paid
                        </button>
                        <button
                          onClick={() => handleVerifyUpi(u, 'Rejected')}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-bold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 2: EXPENSE MANAGEMENT                                   */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'expenses' && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="gform-card p-4">
              <span className="text-[10px] font-bold uppercase text-[#D1A450]">Total Expenses</span>
              <p className="text-xl font-black text-rose-300 mt-1">{formatCurrency(totalExpenses)}</p>
            </div>
            <div className="gform-card p-4">
              <span className="text-[10px] font-bold uppercase text-[#D1A450]">Rent Collected</span>
              <p className="text-xl font-black text-emerald-300 mt-1">{formatCurrency(collectedRent)}</p>
            </div>
            <div className="gform-card p-4">
              <span className="text-[10px] font-bold uppercase text-[#D1A450]">Est. Net Profit</span>
              <p className="text-xl font-black text-[#FFF5E1] mt-1">{formatCurrency(estProfit)}</p>
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-3">
            <h2 className="text-sm font-black text-[#FFF5E1]">Record New Expense</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="px-3 py-2.5 rounded-xl text-xs font-bold"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Description (e.g. BESCOM Bill)"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="text"
                inputMode="numeric"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value.replace(/\D/g, ''))}
                placeholder="Amount (₹)"
                className="px-3.5 py-2.5 rounded-xl text-xs"
              />
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="px-3 py-2.5 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
            >
              Add Expense
            </button>
          </form>

          <div className="gform-card p-5 space-y-2.5">
            <h3 className="text-sm font-black text-[#FFF5E1]">Expense Ledger ({filteredExpenses.length})</h3>
            {filteredExpenses.length === 0 ? (
              <p className="text-xs text-[#F2D7A4]">No expenses recorded yet.</p>
            ) : (
              filteredExpenses.map((e) => (
                <div
                  key={e.id}
                  className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#D1A450] mr-2">
                      {e.category}
                    </span>
                    <span className="font-black text-[#FFF5E1]">{e.title}</span>
                    <span className="block text-[11px] text-[#F2D7A4] mt-0.5">{e.date}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-[#FFF5E1]">{formatCurrency(e.amount)}</span>
                    <button
                      onClick={() => handleDeleteExpense(e.id)}
                      className="p-1.5 rounded-xl bg-rose-50 text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 3: STAFF MANAGEMENT & RBAC PERMISSIONS                  */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'staff' && (
        <div className="space-y-5">
          <form onSubmit={handleAddStaff} className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-3">
            <h2 className="text-sm font-black text-[#FFF5E1]">Add Staff Member</h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={stfName}
                onChange={(e) => setStfName(e.target.value)}
                placeholder="Full Name"
                className="px-3 py-2.5 rounded-xl text-xs"
              />
              <input
                type="tel"
                value={stfPhone}
                onChange={(e) => setStfPhone(e.target.value)}
                placeholder="Mobile Number"
                className="px-3 py-2.5 rounded-xl text-xs"
              />
              <select
                value={stfRole}
                onChange={(e) => setStfRole(e.target.value as StaffRole)}
                className="px-3 py-2.5 rounded-xl text-xs font-bold"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                value={stfSalary}
                onChange={(e) => setStfSalary(e.target.value.replace(/\D/g, ''))}
                placeholder="Monthly Salary (₹)"
                className="px-3 py-2.5 rounded-xl text-xs"
              />
              <input
                type="text"
                value={stfTask}
                onChange={(e) => setStfTask(e.target.value)}
                placeholder="Daily Task"
                className="px-3 py-2.5 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
            >
              Add Staff
            </button>
          </form>

          <div className="gform-card p-5 space-y-2.5">
            <h3 className="text-sm font-black text-[#FFF5E1]">Staff Attendance &amp; Tasks ({staff.length})</h3>
            {staff.length === 0 ? (
              <p className="text-xs text-[#F2D7A4]">No staff members added yet.</p>
            ) : (
              staff.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-black text-[#FFF5E1]">{s.full_name}</span>{' '}
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#D1A450]">
                      {s.role}
                    </span>
                    <p className="text-[11px] text-[#F2D7A4] mt-0.5">
                      Salary: {formatCurrency(s.salary)}/mo • Task: {s.daily_task}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        ownerOpsService.updateStaff(s.id, { present_today: !s.present_today });
                        loadAll();
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-[11px] border ${
                        s.present_today
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {s.present_today ? 'Present' : 'Absent'}
                    </button>
                    <button
                      onClick={() => {
                        ownerOpsService.updateStaff(s.id, { task_done_today: !s.task_done_today });
                        loadAll();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-[11px]"
                    >
                      {s.task_done_today ? 'Task Done ✓' : 'Mark Task Done'}
                    </button>
                    <button
                      onClick={() => {
                        ownerOpsService.deleteStaff(s.id);
                        loadAll();
                      }}
                      className="p-1.5 rounded-xl bg-rose-50 text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* RBAC Role Permissions Matrix */}
          <div className="gform-card p-5 space-y-3 overflow-x-auto">
            <h3 className="text-sm font-black text-[#FFF5E1]">Role-Based Access Control (RBAC) Matrix</h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#A66B2E]/35 text-[10px] uppercase text-[#D1A450]">
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 px-2">Properties</th>
                  <th className="py-2 px-2">Rooms</th>
                  <th className="py-2 px-2">Residents</th>
                  <th className="py-2 px-2">Finance</th>
                  <th className="py-2 px-2">Complaints</th>
                  <th className="py-2 px-2">Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A66B2E]/25">
                {ROLE_PERMISSIONS_MATRIX.map((r) => (
                  <tr key={r.role}>
                    <td className="py-2.5 pr-3 font-black text-[#FFF5E1]">{r.role}</td>
                    {[r.properties, r.rooms, r.residents, r.finance, r.complaints, r.staff].map(
                      (ok, i) => (
                        <td key={i} className="py-2.5 px-2">
                          {ok ? (
                            <Check className="w-4 h-4 text-emerald-300" />
                          ) : (
                            <span className="text-[#F2D7A4]/40">—</span>
                          )}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 4: FOOD & MESS MENU                                     */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'mess' && (
        <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#FFF5E1]">Weekly Food &amp; Mess Menu</h2>
              <p className="text-[11px] text-[#F2D7A4]">Edit daily meals and publish directly to residents</p>
            </div>
            <button
              onClick={handlePublishMessMenu}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
            >
              Save &amp; Publish Menu
            </button>
          </div>

          <div className="space-y-3">
            {messMenu.map((day, idx) => (
              <div
                key={day.day}
                className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 space-y-2"
              >
                <p className="text-xs font-black text-[#D1A450] uppercase">{day.day}</p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={day.breakfast}
                    onChange={(e) => handleMessChange(idx, 'breakfast', e.target.value)}
                    placeholder="Breakfast"
                    className="px-3 py-2 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={day.lunch}
                    onChange={(e) => handleMessChange(idx, 'lunch', e.target.value)}
                    placeholder="Lunch"
                    className="px-3 py-2 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={day.snacks}
                    onChange={(e) => handleMessChange(idx, 'snacks', e.target.value)}
                    placeholder="Evening Snacks"
                    className="px-3 py-2 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={day.dinner}
                    onChange={(e) => handleMessChange(idx, 'dinner', e.target.value)}
                    placeholder="Dinner"
                    className="px-3 py-2 rounded-xl text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 5: VISITOR & LEAVE MANAGEMENT                           */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'visitors' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Visitors */}
          <div className="gform-card p-5 space-y-4">
            <h2 className="text-sm font-black text-[#FFF5E1]">Visitor Entry &amp; Exit Register</h2>
            <form onSubmit={handleAddVisitor} className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={visName}
                onChange={(e) => setVisName(e.target.value)}
                placeholder="Visitor Name"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="tel"
                value={visPhone}
                onChange={(e) => setVisPhone(e.target.value)}
                placeholder="Visitor Phone"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="text"
                value={visResident}
                onChange={(e) => setVisResident(e.target.value)}
                placeholder="Resident Visited"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="text"
                value={visRoom}
                onChange={(e) => setVisRoom(e.target.value)}
                placeholder="Room No"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="col-span-2 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs"
              >
                Log Visitor Entry
              </button>
            </form>

            <div className="space-y-2">
              {visitors.length === 0 ? (
                <p className="text-xs text-[#F2D7A4]">No visitors logged yet.</p>
              ) : (
                visitors.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-black text-[#FFF5E1]">
                        {v.visitor_name} → {v.resident_name} (Rm {v.room_number})
                      </p>
                      <p className="text-[11px] text-[#F2D7A4]">
                        In: {v.entry_time} {v.exit_time ? `• Out: ${v.exit_time}` : ''}
                      </p>
                    </div>
                    {v.status !== 'Exited' ? (
                      <button
                        onClick={() => {
                          ownerOpsService.updateVisitorStatus(v.id, 'Exited');
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-[10px] flex items-center gap-1"
                      >
                        <LogOut className="w-3 h-3" /> Mark Exit
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-300">Exited</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Leaves */}
          <div className="gform-card p-5 space-y-4">
            <h2 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#D1A450]" />
              <span>Resident Leave Management</span>
            </h2>
            <form onSubmit={handleAddLeave} className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={lvResident}
                onChange={(e) => setLvResident(e.target.value)}
                placeholder="Resident Name"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="text"
                value={lvRoom}
                onChange={(e) => setLvRoom(e.target.value)}
                placeholder="Room No"
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="date"
                value={lvDepart}
                onChange={(e) => setLvDepart(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="date"
                value={lvReturn}
                onChange={(e) => setLvReturn(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs"
              />
              <input
                type="text"
                value={lvReason}
                onChange={(e) => setLvReason(e.target.value)}
                placeholder="Leave Reason"
                className="col-span-2 px-3 py-2 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="col-span-2 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs"
              >
                Add Leave Entry
              </button>
            </form>

            <div className="space-y-2">
              {leaves.length === 0 ? (
                <p className="text-xs text-[#F2D7A4]">No leave requests recorded.</p>
              ) : (
                leaves.map((l) => (
                  <div
                    key={l.id}
                    className="p-3 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-black text-[#FFF5E1]">
                        {l.resident_name} (Rm {l.room_number})
                      </p>
                      <p className="text-[11px] text-[#F2D7A4]">
                        {l.departure_date} → {l.return_date} • {l.reason}
                      </p>
                    </div>
                    {l.status === 'Pending' ? (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            ownerOpsService.updateLeaveStatus(l.id, 'Approved');
                            loadAll();
                          }}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            ownerOpsService.updateLeaveStatus(l.id, 'Rejected');
                            loadAll();
                          }}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-700"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] font-bold text-[#D1A450]">{l.status}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* TAB 6: REPORTS (EXCEL / PDF) & AUDIT LOGS                   */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-[#FFF5E1]">Business Reports &amp; P&amp;L Analytics</h2>
                <p className="text-xs text-[#F2D7A4]">Export live summary to Excel (CSV) or PDF</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleExportExcelCsv}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center gap-1.5 shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Excel</span>
                </button>
                <button
                  onClick={handleExportPdfReport}
                  className="px-4 py-2 rounded-xl bg-[#2E1A05]/80 border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-[#D1A450]" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                <span className="text-[#D1A450] font-bold block">Rent Collected</span>
                <span className="text-lg font-black text-emerald-300">{formatCurrency(collectedRent)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                <span className="text-[#D1A450] font-bold block">Pending Rent</span>
                <span className="text-lg font-black text-amber-300">{formatCurrency(pendingRent)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                <span className="text-[#D1A450] font-bold block">Total Expenses</span>
                <span className="text-lg font-black text-rose-300">{formatCurrency(totalExpenses)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                <span className="text-[#D1A450] font-bold block">Profit &amp; Loss</span>
                <span className="text-lg font-black text-[#FFF5E1]">{formatCurrency(estProfit)}</span>
              </div>
            </div>
          </div>

          {/* Audit Logs */}
          <div className="gform-card p-5 space-y-3">
            <h3 className="text-sm font-black text-[#FFF5E1]">Recent Activity &amp; Audit Logs</h3>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#F2D7A4]">Operations you perform will be recorded in this audit log.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-[#2E1A05]/75 border border-[#A66B2E]/35 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#D1A450] mr-2">
                        {log.module}
                      </span>
                      <span className="text-[#FFF5E1] font-medium">{log.action}</span>
                    </div>
                    <span className="text-[10px] text-[#F2D7A4] shrink-0">{log.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
