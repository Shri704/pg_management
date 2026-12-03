import { sendLocalPushNotification } from '../lib/firebaseNotifications';
import { apiRequest } from '../lib/api';

export interface BedRecord {
  id: string;
  label: string; // "Bed A", "Bed B", "Bed C"
  status: 'available' | 'occupied' | 'maintenance';
  tenant_id?: string;
  tenant_name?: string;
  tenant_phone?: string;
  allotted_date?: string;
}

export interface RoomRecord {
  id: string;
  room_number: string;
  floor: number;
  sharing_type: string; // e.g. "Single Sharing (1 Bed)", "2-Sharing (Double)", "3-Sharing (Triple)", "4-Sharing"
  category: 'AC' | 'Non-AC' | 'Deluxe' | 'Premium';
  rent_per_bed: number;
  total_beds: number;
  occupied_beds: number;
  beds: BedRecord[];
}

export interface ResidentDocument {
  id: string;
  name: string;
  type: string;
  uploaded_at: string;
  data_url?: string;
}

export interface ResidentRecord {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  alternate_phone?: string;
  gender: 'Male' | 'Female' | 'Other';
  dob_or_age: string;
  photo_url?: string;
  permanent_address: string;
  city_state: string;
  id_proof_type: 'Aadhaar Card' | 'Passport' | 'Voter ID' | 'Driving License';
  id_proof_number: string;
  documents?: ResidentDocument[];
  purpose_of_stay: string;
  college_or_company: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_relation: string;
  room_number: string;
  bed_label: string;
  monthly_rent: number;
  deposit_amount: number;
  extra_charges?: { electricity: number; laundry: number; other?: number };
  checkin_date: string;
  checkin_iso?: string; // YYYY-MM-DD for accurate date-wise sorting & next-month cycle
  paid_months?: string[]; // ["2026-12", ...]
  last_paid_date?: string;
  police_verification_status: 'Verified' | 'Pending Submission' | 'Submitted to Station';
  police_station_name?: string;
}

export type ComplaintCategory =
  | 'Water'
  | 'Electricity'
  | 'Wi-Fi'
  | 'Cleaning'
  | 'Furniture'
  | 'Bathroom';

export interface ComplaintRecord {
  id: string;
  resident_id: string;
  resident_phone: string;
  resident_name: string;
  room_number: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  image_data?: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Reopened';
  admin_response?: string;
  rating?: number; // 1-5
  created_at: string;
  updated_at: string;
}

export type NotificationType =
  | 'rent_reminder'
  | 'payment_confirmation'
  | 'notice'
  | 'maintenance'
  | 'complaint_update'
  | 'emergency';

export interface NotificationRecord {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  target_phone: string; // 'all' or 10-digit resident phone
  created_at: string;
  read: boolean;
}

export interface RoomChangeRequestRecord {
  id: string;
  resident_id: string;
  resident_phone: string;
  resident_name: string;
  current_room: string;
  preferred_type: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Declined';
  created_at: string;
}

export interface PaymentRequestRecord {
  id: string;
  resident_id: string;
  resident_phone: string;
  resident_name: string;
  room_number: string;
  amount: number;
  billing_month: string; // e.g. "Dec 2026"
  billing_month_key: string; // e.g. "2026-12"
  due_date: string; // e.g. "05 Dec 2026"
  note: string;
  status: 'pending' | 'paid';
  created_at: string;
  paid_at?: string;
  payment_ref?: string;
}

const STORAGE_KEY_ROOMS = 'pg_rooms_data_real_v2';
const STORAGE_KEY_RESIDENTS = 'pg_residents_data_real_v2';
const STORAGE_KEY_PAYMENT_REQUESTS = 'pg_payment_requests_v1';
const STORAGE_KEY_COMPLAINTS = 'pg_complaints_v1';
const STORAGE_KEY_NOTIFICATIONS = 'pg_notifications_v1';
const STORAGE_KEY_ROOM_CHANGE = 'pg_room_change_requests_v1';

const DEFAULT_ROOMS: RoomRecord[] = [];
const DEFAULT_RESIDENTS: ResidentRecord[] = [];

const normalizePhone10 = (phone?: string): string => {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

const formatDateReadable = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const toIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const pgDataService = {
  getCurrentMonthKey(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  },

  getCurrentMonthLabel(): string {
    return new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  },

  getJoinDateObj(r: ResidentRecord): Date {
    if (r.checkin_iso) {
      const parsed = new Date(`${r.checkin_iso}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (r.checkin_date) {
      const parsed = new Date(r.checkin_date);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  },

  isPaidForCurrentMonth(r: ResidentRecord): boolean {
    const key = this.getCurrentMonthKey();
    return Array.isArray(r.paid_months) && r.paid_months.includes(key);
  },

  getNextRentInfo(r: ResidentRecord): {
    isPaidThisMonth: boolean;
    nextDueDate: string;
    nextDueAmount: number;
    billingCycleDay: number;
    currentMonthLabel: string;
  } {
    const joinDate = this.getJoinDateObj(r);
    const billingCycleDay = joinDate.getDate();
    const now = new Date();
    const isPaidThisMonth = this.isPaidForCurrentMonth(r);
    const currentMonthLabel = this.getCurrentMonthLabel();

    // Calculate next due date based on join day-of-month
    let targetYear = now.getFullYear();
    let targetMonth = now.getMonth() + (isPaidThisMonth ? 1 : 0);

    // If not paid this month, due date is this month's anchor day (or next month if they joined today & haven't crossed cycle)
    const maxDayInTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(billingCycleDay, maxDayInTarget);
    const dueDateObj = new Date(targetYear, targetMonth, clampedDay);

    return {
      isPaidThisMonth,
      nextDueDate: formatDateReadable(dueDateObj),
      nextDueAmount: Number(r.monthly_rent || 0),
      billingCycleDay,
      currentMonthLabel,
    };
  },

  getRooms(): RoomRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ROOMS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return DEFAULT_ROOMS;
  },

  saveRooms(rooms: RoomRecord[]): void {
    localStorage.setItem(STORAGE_KEY_ROOMS, JSON.stringify(rooms));
  },

  addRoom(data: {
    room_number: string;
    floor: number;
    sharing_beds: number;
    category: 'AC' | 'Non-AC' | 'Deluxe' | 'Premium';
    rent_per_bed: number;
  }): RoomRecord {
    const rooms = this.getRooms();

    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const beds: BedRecord[] = [];
    for (let i = 0; i < data.sharing_beds; i++) {
      const letter = letters[i] || `${i + 1}`;
      beds.push({
        id: `${data.room_number}-${letter}`,
        label: data.sharing_beds === 1 ? 'Bed A (Private)' : `Bed ${letter}`,
        status: 'available',
      });
    }

    let sharingTitle = `${data.sharing_beds}-Sharing`;
    if (data.sharing_beds === 1) sharingTitle = 'Single Sharing (1 Bed)';
    else if (data.sharing_beds === 2) sharingTitle = '2-Sharing (Double)';
    else if (data.sharing_beds === 3) sharingTitle = '3-Sharing (Triple)';
    else if (data.sharing_beds === 4) sharingTitle = '4-Sharing (Quad)';

    const newRoom: RoomRecord = {
      id: `rm-${data.room_number}-${Date.now()}`,
      room_number: data.room_number.trim(),
      floor: Number(data.floor),
      sharing_type: `${sharingTitle} ${data.category}`,
      category: data.category,
      rent_per_bed: Number(data.rent_per_bed),
      total_beds: Number(data.sharing_beds),
      occupied_beds: 0,
      beds,
    };

    rooms.push(newRoom);
    this.saveRooms(rooms);
    return newRoom;
  },

  deleteRoom(roomId: string): void {
    const rooms = this.getRooms().filter((r) => r.id !== roomId);
    this.saveRooms(rooms);
  },

  allotBed(
    roomId: string,
    bedId: string,
    residentData: Partial<ResidentRecord> & { full_name: string; phone: string }
  ): boolean {
    const rooms = this.getRooms();
    const room = rooms.find((r) => r.id === roomId || r.room_number === roomId);
    if (!room) return false;

    const bed = room.beds.find((b) => b.id === bedId || b.label === bedId);
    if (!bed) return false;

    const now = new Date();
    const resId = `res-${Date.now()}`;
    const readableDate = formatDateReadable(now);
    const isoDate = toIsoDate(now);

    bed.status = 'occupied';
    bed.tenant_id = resId;
    bed.tenant_name = residentData.full_name;
    bed.tenant_phone = residentData.phone;
    bed.allotted_date = readableDate;

    room.occupied_beds = room.beds.filter((b) => b.status === 'occupied').length;
    this.saveRooms(rooms);

    const newResident: ResidentRecord = {
      id: resId,
      full_name: residentData.full_name,
      phone: normalizePhone10(residentData.phone),
      alternate_phone: residentData.alternate_phone || '',
      gender: residentData.gender || 'Male',
      dob_or_age: residentData.dob_or_age || '22 Yrs',
      photo_url: residentData.photo_url || '',
      permanent_address: residentData.permanent_address || 'Address provided at admission desk',
      city_state: residentData.city_state || 'Bengaluru, Karnataka',
      id_proof_type: residentData.id_proof_type || 'Aadhaar Card',
      id_proof_number: residentData.id_proof_number || 'Verified at desk',
      purpose_of_stay: residentData.purpose_of_stay || 'College Studies',
      college_or_company: residentData.college_or_company || 'Verified Organization',
      emergency_contact_name: residentData.emergency_contact_name || 'Guardian',
      emergency_contact_phone: residentData.emergency_contact_phone || residentData.phone,
      emergency_relation: residentData.emergency_relation || 'Parent',
      room_number: room.room_number,
      bed_label: bed.label,
      monthly_rent: room.rent_per_bed,
      deposit_amount: room.rent_per_bed,
      checkin_date: readableDate,
      checkin_iso: isoDate,
      paid_months: [],
      police_verification_status: 'Pending Submission',
      police_station_name: residentData.police_station_name || '',
    };

    const residents = this.getResidents();
    residents.unshift(newResident);
    this.saveResidents(residents);

    return true;
  },

  vacateBed(roomId: string, bedId: string): boolean {
    const rooms = this.getRooms();
    const room = rooms.find((r) => r.id === roomId || r.room_number === roomId);
    if (!room) return false;

    const bed = room.beds.find((b) => b.id === bedId);
    if (!bed) return false;

    bed.status = 'available';
    delete bed.tenant_id;
    delete bed.tenant_name;
    delete bed.tenant_phone;
    delete bed.allotted_date;

    room.occupied_beds = room.beds.filter((b) => b.status === 'occupied').length;
    this.saveRooms(rooms);
    return true;
  },

  getResidents(): ResidentRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_RESIDENTS);
      if (stored) return JSON.parse(stored);
    } catch {}
    localStorage.setItem(STORAGE_KEY_RESIDENTS, JSON.stringify(DEFAULT_RESIDENTS));
    return DEFAULT_RESIDENTS;
  },

  saveResidents(residents: ResidentRecord[]): void {
    localStorage.setItem(STORAGE_KEY_RESIDENTS, JSON.stringify(residents));
  },

  findResidentByPhone(phone?: string): ResidentRecord | undefined {
    const target = normalizePhone10(phone);
    if (!target) return undefined;
    return this.getResidents().find((r) => normalizePhone10(r.phone) === target);
  },

  getResidentsByRoom(roomNumber: string): ResidentRecord[] {
    const q = roomNumber.trim().toLowerCase();
    if (!q) return [];
    return this.getResidents().filter((r) => r.room_number.toLowerCase() === q);
  },

  updateResidentProfile(residentId: string, patch: Partial<ResidentRecord>): void {
    const residents = this.getResidents().map((r) =>
      r.id === residentId ? { ...r, ...patch } : r
    );
    this.saveResidents(residents);
  },

  toggleCurrentMonthPaid(residentId: string, markPaid: boolean): void {
    const monthKey = this.getCurrentMonthKey();
    const todayStr = formatDateReadable(new Date());

    const residents = this.getResidents().map((r) => {
      if (r.id !== residentId) return r;
      const existing = Array.isArray(r.paid_months) ? [...r.paid_months] : [];
      const nextMonths = markPaid
        ? Array.from(new Set([...existing, monthKey]))
        : existing.filter((m) => m !== monthKey);
      return {
        ...r,
        paid_months: nextMonths,
        last_paid_date: markPaid ? todayStr : r.last_paid_date,
      };
    });
    this.saveResidents(residents);

    // Sync any matching payment requests for this month
    if (markPaid) {
      const reqs = this.getPaymentRequests().map((req) =>
        req.resident_id === residentId && req.billing_month_key === monthKey && req.status === 'pending'
          ? { ...req, status: 'paid' as const, paid_at: todayStr, payment_ref: 'Marked Paid by Owner' }
          : req
      );
      this.savePaymentRequests(reqs);
    }
  },

  deleteResident(residentId: string): void {
    const residents = this.getResidents().filter((r) => r.id !== residentId);
    this.saveResidents(residents);

    const rooms = this.getRooms();
    let changed = false;
    rooms.forEach((r) => {
      r.beds.forEach((b) => {
        if (b.tenant_id === residentId) {
          b.status = 'available';
          delete b.tenant_id;
          delete b.tenant_name;
          delete b.tenant_phone;
          delete b.allotted_date;
          changed = true;
        }
      });
      if (changed) {
        r.occupied_beds = r.beds.filter((b) => b.status === 'occupied').length;
      }
    });
    if (changed) {
      this.saveRooms(rooms);
    }
  },

  updatePoliceVerificationStatus(
    residentId: string,
    status: 'Verified' | 'Pending Submission' | 'Submitted to Station'
  ): void {
    const residents = this.getResidents().map((r) =>
      r.id === residentId ? { ...r, police_verification_status: status } : r
    );
    this.saveResidents(residents);
  },

  // ─── PAYMENT REQUESTS (OWNER → RESIDENT) ───
  getPaymentRequests(): PaymentRequestRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_PAYMENT_REQUESTS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  },

  savePaymentRequests(requests: PaymentRequestRecord[]): void {
    localStorage.setItem(STORAGE_KEY_PAYMENT_REQUESTS, JSON.stringify(requests));
  },

  getPaymentRequestsForPhone(phone?: string): PaymentRequestRecord[] {
    const target = normalizePhone10(phone);
    if (!target) return [];
    return this.getPaymentRequests().filter(
      (req) => normalizePhone10(req.resident_phone) === target
    );
  },

  sendPaymentRequest(data: {
    residentId: string;
    amount: number;
    billingMonth?: string;
    billingMonthKey?: string;
    dueDate?: string;
    note?: string;
  }): PaymentRequestRecord | null {
    const resident = this.getResidents().find((r) => r.id === data.residentId);
    if (!resident) return null;

    const nextInfo = this.getNextRentInfo(resident);
    const newReq: PaymentRequestRecord = {
      id: `payreq-${Date.now()}`,
      resident_id: resident.id,
      resident_phone: normalizePhone10(resident.phone),
      resident_name: resident.full_name,
      room_number: resident.room_number,
      amount: Number(data.amount || resident.monthly_rent),
      billing_month: data.billingMonth || nextInfo.currentMonthLabel,
      billing_month_key: data.billingMonthKey || this.getCurrentMonthKey(),
      due_date: data.dueDate || nextInfo.nextDueDate,
      note: data.note?.trim() || `Monthly PG rent for Room ${resident.room_number}`,
      status: 'pending',
      created_at: formatDateReadable(new Date()),
    };

    const requests = this.getPaymentRequests();
    requests.unshift(newReq);
    this.savePaymentRequests(requests);

    this.addNotification({
      type: 'rent_reminder',
      title: `Rent Payment Request (${newReq.billing_month})`,
      message: `₹${newReq.amount.toLocaleString('en-IN')} due by ${newReq.due_date}. ${newReq.note}`,
      target_phone: newReq.resident_phone,
    });
    return newReq;
  },

  markPaymentRequestPaid(requestId: string, paymentRef?: string): void {
    const todayStr = formatDateReadable(new Date());
    let targetResidentId = '';
    let targetMonthKey = '';
    let paidReq: PaymentRequestRecord | undefined;

    const requests = this.getPaymentRequests().map((req) => {
      if (req.id !== requestId) return req;
      targetResidentId = req.resident_id;
      targetMonthKey = req.billing_month_key;
      paidReq = {
        ...req,
        status: 'paid' as const,
        paid_at: todayStr,
        payment_ref: paymentRef?.trim() || `UPI-${Date.now().toString().slice(-6)}`,
      };
      return paidReq;
    });
    this.savePaymentRequests(requests);

    if (targetResidentId && targetMonthKey) {
      const residents = this.getResidents().map((r) => {
        if (r.id !== targetResidentId) return r;
        const existing = Array.isArray(r.paid_months) ? [...r.paid_months] : [];
        return {
          ...r,
          paid_months: Array.from(new Set([...existing, targetMonthKey])),
          last_paid_date: todayStr,
        };
      });
      this.saveResidents(residents);
    }

    if (paidReq) {
      this.addNotification({
        type: 'payment_confirmation',
        title: `Payment Confirmed (${paidReq.billing_month})`,
        message: `₹${paidReq.amount.toLocaleString('en-IN')} received via ${paidReq.payment_ref}. Receipt is ready to download.`,
        target_phone: paidReq.resident_phone,
      });
    }
  },

  // ─── MODULE 2: MY ROOM HELPERS & ROOM CHANGE REQUESTS ───
  getRoomForResident(resident?: ResidentRecord): RoomRecord | undefined {
    if (!resident) return undefined;
    return this.getRooms().find(
      (rm) => rm.room_number.toLowerCase() === resident.room_number.toLowerCase()
    );
  },

  getRoommates(resident?: ResidentRecord): ResidentRecord[] {
    if (!resident) return [];
    return this.getResidents().filter(
      (r) =>
        r.id !== resident.id &&
        r.room_number.toLowerCase() === resident.room_number.toLowerCase()
    );
  },

  getStayDurationLabel(resident?: ResidentRecord): string {
    if (!resident) return 'Active Resident';
    const joined = this.getJoinDateObj(resident);
    const diffDays = Math.max(0, Math.floor((Date.now() - joined.getTime()) / (1000 * 60 * 60 * 24)));
    if (diffDays < 30) return `${Math.max(1, diffDays)} day${diffDays === 1 ? '' : 's'}`;
    const months = Math.floor(diffDays / 30);
    const remDays = diffDays % 30;
    return remDays > 0 ? `${months} mo ${remDays} d` : `${months} month${months === 1 ? '' : 's'}`;
  },

  getRoomChangeRequests(): RoomChangeRequestRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ROOM_CHANGE);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  },

  submitRoomChangeRequest(data: {
    residentId: string;
    residentPhone: string;
    residentName: string;
    currentRoom: string;
    preferredType: string;
    reason: string;
  }): RoomChangeRequestRecord {
    const req: RoomChangeRequestRecord = {
      id: `rc-${Date.now()}`,
      resident_id: data.residentId,
      resident_phone: normalizePhone10(data.residentPhone),
      resident_name: data.residentName,
      current_room: data.currentRoom,
      preferred_type: data.preferredType,
      reason: data.reason.trim(),
      status: 'Pending',
      created_at: formatDateReadable(new Date()),
    };
    const list = this.getRoomChangeRequests();
    list.unshift(req);
    localStorage.setItem(STORAGE_KEY_ROOM_CHANGE, JSON.stringify(list));

    this.addNotification({
      type: 'notice',
      title: 'Room Change Request Submitted',
      message: `Requested switch from Room ${req.current_room} to ${req.preferred_type}. Management will review shortly.`,
      target_phone: req.resident_phone,
    });
    return req;
  },

  // ─── MODULE 4: COMPLAINTS & MAINTENANCE ───
  getComplaints(): ComplaintRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_COMPLAINTS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  },

  saveComplaints(list: ComplaintRecord[]): void {
    localStorage.setItem(STORAGE_KEY_COMPLAINTS, JSON.stringify(list));
  },

  getComplaintsForPhone(phone?: string): ComplaintRecord[] {
    const target = normalizePhone10(phone);
    if (!target) return [];
    return this.getComplaints().filter((c) => normalizePhone10(c.resident_phone) === target);
  },

  submitComplaint(data: {
    residentId: string;
    residentPhone: string;
    residentName: string;
    roomNumber: string;
    category: ComplaintCategory;
    title: string;
    description: string;
    imageData?: string;
  }): ComplaintRecord {
    const nowStr = formatDateReadable(new Date());
    const item: ComplaintRecord = {
      id: `cmp-${Date.now()}`,
      resident_id: data.residentId,
      resident_phone: normalizePhone10(data.residentPhone),
      resident_name: data.residentName,
      room_number: data.roomNumber || 'Allotted',
      category: data.category,
      title: data.title.trim() || `${data.category} Issue`,
      description: data.description.trim(),
      image_data: data.imageData,
      status: 'Open',
      created_at: nowStr,
      updated_at: nowStr,
    };
    const list = this.getComplaints();
    list.unshift(item);
    this.saveComplaints(list);

    this.addNotification({
      type: 'complaint_update',
      title: `Complaint Logged: ${item.category}`,
      message: `Your ${item.category} ticket "${item.title}" is now Open. Warden has been notified.`,
      target_phone: item.resident_phone,
    });
    return item;
  },

  updateComplaint(
    complaintId: string,
    patch: Partial<Pick<ComplaintRecord, 'status' | 'admin_response' | 'rating'>>
  ): void {
    const nowStr = formatDateReadable(new Date());
    let updated: ComplaintRecord | undefined;
    const list = this.getComplaints().map((c) => {
      if (c.id !== complaintId) return c;
      updated = { ...c, ...patch, updated_at: nowStr };
      return updated;
    });
    this.saveComplaints(list);

    if (updated && (patch.status || patch.admin_response)) {
      this.addNotification({
        type: 'complaint_update',
        title: `Complaint ${updated.status}: ${updated.category}`,
        message: patch.admin_response
          ? `Management replied: "${patch.admin_response}"`
          : `Ticket "${updated.title}" status changed to ${updated.status}.`,
        target_phone: updated.resident_phone,
      });
    }
  },

  // ─── MODULE 5: NOTIFICATIONS & ANNOUNCEMENTS (FCM + WEB PUSH) ───
  getNotifications(): NotificationRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  },

  getNotificationsForPhone(phone?: string): NotificationRecord[] {
    const target = normalizePhone10(phone);
    return this.getNotifications().filter(
      (n) => n.target_phone === 'all' || (target && normalizePhone10(n.target_phone) === target)
    );
  },

  addNotification(data: {
    type: NotificationType;
    title: string;
    message: string;
    target_phone: string;
  }): NotificationRecord {
    const item: NotificationRecord = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: data.type,
      title: data.title,
      message: data.message,
      target_phone: data.target_phone === 'all' ? 'all' : normalizePhone10(data.target_phone),
      created_at: formatDateReadable(new Date()),
      read: false,
    };
    const list = this.getNotifications();
    list.unshift(item);
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(list));

    // Sync to Render backend so other devices receive it in real time + FCM push
    apiRequest('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        type: item.type,
        title: item.title,
        message: item.message,
        target_phone: item.target_phone,
      }),
    }).catch(() => {});

    // Fire real browser/Firebase push notification if enabled on this device
    sendLocalPushNotification(item.title, item.message).catch(() => {});
    return item;
  },

  async syncNotificationsFromServer(phone?: string, role: string = 'tenant'): Promise<NotificationRecord[]> {
    try {
      const qs = `?phone=${encodeURIComponent(phone || '')}&role=${encodeURIComponent(role)}`;
      const remote = await apiRequest<NotificationRecord[]>(`/notifications${qs}`);
      if (!Array.isArray(remote)) return this.getNotificationsForPhone(phone);

      const local = this.getNotifications();
      const existingIds = new Set(local.map((n) => n.id));
      const newlyArrived: NotificationRecord[] = [];

      for (const item of remote) {
        if (!existingIds.has(item.id)) {
          newlyArrived.push(item);
          local.unshift(item);
        }
      }

      if (newlyArrived.length > 0) {
        localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(local.slice(0, 150)));
        const latestUnread = newlyArrived.find((n) => !n.read);
        if (latestUnread) {
          sendLocalPushNotification(latestUnread.title, latestUnread.message).catch(() => {});
        }
      }
    } catch {}
    return this.getNotificationsForPhone(phone);
  },

  markAllNotificationsRead(phone?: string, role: string = 'tenant'): void {
    const target = normalizePhone10(phone);
    const list = this.getNotifications().map((n) =>
      n.target_phone === 'all' || (target && normalizePhone10(n.target_phone) === target)
        ? { ...n, read: true }
        : n
    );
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(list));
    apiRequest('/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify({ phone: phone || '', role }),
    }).catch(() => {});
  },

  getVacantBeds(): {
    roomId: string;
    roomNumber: string;
    bedId: string;
    bedLabel: string;
    rent: number;
    category: string;
  }[] {
    const rooms = this.getRooms();
    const result: {
      roomId: string;
      roomNumber: string;
      bedId: string;
      bedLabel: string;
      rent: number;
      category: string;
    }[] = [];

    rooms.forEach((rm) => {
      rm.beds.forEach((b) => {
        if (b.status === 'available') {
          result.push({
            roomId: rm.id,
            roomNumber: rm.room_number,
            bedId: b.id,
            bedLabel: b.label,
            rent: rm.rent_per_bed,
            category: rm.category,
          });
        }
      });
    });

    return result;
  },
};
