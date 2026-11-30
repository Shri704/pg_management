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

export interface ResidentRecord {
  id: string;
  full_name: string;
  phone: string;
  alternate_phone?: string;
  gender: 'Male' | 'Female' | 'Other';
  dob_or_age: string;
  photo_url?: string;
  permanent_address: string;
  city_state: string;
  id_proof_type: 'Aadhaar Card' | 'Passport' | 'Voter ID' | 'Driving License';
  id_proof_number: string;
  purpose_of_stay: string;
  college_or_company: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_relation: string;
  room_number: string;
  bed_label: string;
  monthly_rent: number;
  deposit_amount: number;
  checkin_date: string;
  police_verification_status: 'Verified' | 'Pending Submission' | 'Submitted to Station';
  police_station_name?: string;
}

const STORAGE_KEY_ROOMS = 'pg_rooms_data_real_v2';
const STORAGE_KEY_RESIDENTS = 'pg_residents_data_real_v2';

// Clean dynamic initial state - rooms and residents added dynamically by PG owner
const DEFAULT_ROOMS: RoomRecord[] = [];
const DEFAULT_RESIDENTS: ResidentRecord[] = [];

export const pgDataService = {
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

    // Generate bed labels: Bed A, Bed B, Bed C, Bed D...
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

    const resId = `res-${Date.now()}`;
    bed.status = 'occupied';
    bed.tenant_id = resId;
    bed.tenant_name = residentData.full_name;
    bed.tenant_phone = residentData.phone;
    bed.allotted_date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // Recalculate occupied beds
    room.occupied_beds = room.beds.filter((b) => b.status === 'occupied').length;
    this.saveRooms(rooms);

    // Also add to residents list for Police Verification & Tenant directory
    const newResident: ResidentRecord = {
      id: resId,
      full_name: residentData.full_name,
      phone: residentData.phone,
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
      checkin_date: bed.allotted_date,
      police_verification_status: 'Pending Submission',
      police_station_name: 'Koramangala Police Station',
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

  deleteResident(residentId: string): void {
    const residents = this.getResidents().filter((r) => r.id !== residentId);
    this.saveResidents(residents);

    // Free up the bed in the room if this resident was allotted a bed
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

  updatePoliceVerificationStatus(residentId: string, status: 'Verified' | 'Pending Submission' | 'Submitted to Station'): void {
    const residents = this.getResidents().map((r) =>
      r.id === residentId ? { ...r, police_verification_status: status } : r
    );
    this.saveResidents(residents);
  },

  getVacantBeds(): { roomId: string; roomNumber: string; bedId: string; bedLabel: string; rent: number; category: string }[] {
    const rooms = this.getRooms();
    const result: { roomId: string; roomNumber: string; bedId: string; bedLabel: string; rent: number; category: string }[] = [];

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
