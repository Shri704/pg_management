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

const STORAGE_KEY_ROOMS = 'pg_rooms_data_v1';
const STORAGE_KEY_RESIDENTS = 'pg_residents_data_v1';

// Initial pre-configured rooms with realistic occupancy
const DEFAULT_ROOMS: RoomRecord[] = [
  {
    id: 'rm-101',
    room_number: '101',
    floor: 1,
    sharing_type: '2-Sharing (Double)',
    category: 'AC',
    rent_per_bed: 9500,
    total_beds: 2,
    occupied_beds: 2,
    beds: [
      {
        id: '101-A',
        label: 'Bed A',
        status: 'occupied',
        tenant_id: 'res-1',
        tenant_name: 'Aarav Sharma',
        tenant_phone: '9123456789',
        allotted_date: '02 Nov 2026',
      },
      {
        id: '101-B',
        label: 'Bed B',
        status: 'occupied',
        tenant_id: 'res-2',
        tenant_name: 'Rohan Mehra',
        tenant_phone: '9876501234',
        allotted_date: '04 Nov 2026',
      },
    ],
  },
  {
    id: 'rm-102',
    room_number: '102',
    floor: 1,
    sharing_type: '2-Sharing (Double)',
    category: 'AC',
    rent_per_bed: 9500,
    total_beds: 2,
    occupied_beds: 1,
    beds: [
      {
        id: '102-A',
        label: 'Bed A',
        status: 'occupied',
        tenant_id: 'res-3',
        tenant_name: 'Ananya Deshmukh',
        tenant_phone: '9822019283',
        allotted_date: '05 Oct 2026',
      },
      {
        id: '102-B',
        label: 'Bed B',
        status: 'available',
      },
    ],
  },
  {
    id: 'rm-201',
    room_number: '201',
    floor: 2,
    sharing_type: '3-Sharing (Triple)',
    category: 'Non-AC',
    rent_per_bed: 7500,
    total_beds: 3,
    occupied_beds: 2,
    beds: [
      {
        id: '201-A',
        label: 'Bed A',
        status: 'occupied',
        tenant_id: 'res-4',
        tenant_name: 'Karthik Raja',
        tenant_phone: '9444109876',
        allotted_date: '28 Sep 2026',
      },
      {
        id: '201-B',
        label: 'Bed B',
        status: 'occupied',
        tenant_id: 'res-5',
        tenant_name: 'Tanvi Nair',
        tenant_phone: '9988776655',
        allotted_date: '10 Oct 2026',
      },
      {
        id: '201-C',
        label: 'Bed C',
        status: 'available',
      },
    ],
  },
  {
    id: 'rm-301',
    room_number: '301',
    floor: 3,
    sharing_type: 'Single Sharing (1 Bed)',
    category: 'Premium',
    rent_per_bed: 14000,
    total_beds: 1,
    occupied_beds: 0,
    beds: [
      {
        id: '301-A',
        label: 'Bed A (Private)',
        status: 'available',
      },
    ],
  },
];

// Pre-seeded residents with all police inquiry required fields
const DEFAULT_RESIDENTS: ResidentRecord[] = [
  {
    id: 'res-1',
    full_name: 'Aarav Sharma',
    phone: '9123456789',
    alternate_phone: '9811223344',
    gender: 'Male',
    dob_or_age: '24 Yrs (12-05-2002)',
    permanent_address: 'House No 45, Sector 14, Near City Mall',
    city_state: 'Jaipur, Rajasthan - 302001',
    id_proof_type: 'Aadhaar Card',
    id_proof_number: '4589-1234-9876',
    purpose_of_stay: 'Employment / IT Professional',
    college_or_company: 'Infosys Limited, Electronic City Phase 1',
    emergency_contact_name: 'Sunil Sharma (Father)',
    emergency_contact_phone: '9829012345',
    emergency_relation: 'Father',
    room_number: '101',
    bed_label: 'Bed A',
    monthly_rent: 9500,
    deposit_amount: 10000,
    checkin_date: '02 Nov 2026',
    police_verification_status: 'Verified',
    police_station_name: 'Koramangala Police Station',
  },
  {
    id: 'res-2',
    full_name: 'Rohan Mehra',
    phone: '9876501234',
    alternate_phone: '9876509999',
    gender: 'Male',
    dob_or_age: '23 Yrs (18-09-2003)',
    permanent_address: 'Flat 302, Green View Apts, Civil Lines',
    city_state: 'Nagpur, Maharashtra - 440001',
    id_proof_type: 'Aadhaar Card',
    id_proof_number: '6712-9843-1122',
    purpose_of_stay: 'College Studies (B.Tech CSE)',
    college_or_company: 'PES University, Ring Road Campus',
    emergency_contact_name: 'Manish Mehra',
    emergency_contact_phone: '9422114455',
    emergency_relation: 'Father',
    room_number: '101',
    bed_label: 'Bed B',
    monthly_rent: 9500,
    deposit_amount: 10000,
    checkin_date: '04 Nov 2026',
    police_verification_status: 'Submitted to Station',
    police_station_name: 'Koramangala Police Station',
  },
  {
    id: 'res-3',
    full_name: 'Ananya Deshmukh',
    phone: '9822019283',
    gender: 'Female',
    dob_or_age: '22 Yrs (03-01-2004)',
    permanent_address: 'Plot 12, Shivaji Nagar',
    city_state: 'Pune, Maharashtra - 411005',
    id_proof_type: 'Passport',
    id_proof_number: 'Z9823145',
    purpose_of_stay: 'Internship / Graphic Designer',
    college_or_company: 'Flipkart Design Studio, Outer Ring Road',
    emergency_contact_name: 'Sulabha Deshmukh',
    emergency_contact_phone: '9822001122',
    emergency_relation: 'Mother',
    room_number: '102',
    bed_label: 'Bed A',
    monthly_rent: 9500,
    deposit_amount: 10000,
    checkin_date: '05 Oct 2026',
    police_verification_status: 'Verified',
    police_station_name: 'Koramangala Police Station',
  },
  {
    id: 'res-4',
    full_name: 'Karthik Raja',
    phone: '9444109876',
    gender: 'Male',
    dob_or_age: '25 Yrs (15-08-2001)',
    permanent_address: '14/B Gandhi Road, Mylapore',
    city_state: 'Chennai, Tamil Nadu - 600004',
    id_proof_type: 'Aadhaar Card',
    id_proof_number: '7823-4567-8901',
    purpose_of_stay: 'Job Relocation',
    college_or_company: 'Wipro Technologies, Sarjapur Road',
    emergency_contact_name: 'V. Rajagopal',
    emergency_contact_phone: '9444001122',
    emergency_relation: 'Father',
    room_number: '201',
    bed_label: 'Bed A',
    monthly_rent: 7500,
    deposit_amount: 8000,
    checkin_date: '28 Sep 2026',
    police_verification_status: 'Pending Submission',
    police_station_name: 'Koramangala Police Station',
  },
  {
    id: 'res-5',
    full_name: 'Tanvi Nair',
    phone: '9988776655',
    gender: 'Female',
    dob_or_age: '21 Yrs (20-11-2004)',
    permanent_address: 'Rose Villa, Jawahar Nagar',
    city_state: 'Kochi, Kerala - 682020',
    id_proof_type: 'Voter ID',
    id_proof_number: 'KL/04/029/182930',
    purpose_of_stay: 'Higher Studies',
    college_or_company: 'Christ University, Hosur Road',
    emergency_contact_name: 'P. K. Nair',
    emergency_contact_phone: '9447012345',
    emergency_relation: 'Guardian',
    room_number: '201',
    bed_label: 'Bed B',
    monthly_rent: 7500,
    deposit_amount: 8000,
    checkin_date: '10 Oct 2026',
    police_verification_status: 'Pending Submission',
    police_station_name: 'Koramangala Police Station',
  },
];

export const pgDataService = {
  getRooms(): RoomRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ROOMS);
      if (stored) return JSON.parse(stored);
    } catch {}
    localStorage.setItem(STORAGE_KEY_ROOMS, JSON.stringify(DEFAULT_ROOMS));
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
