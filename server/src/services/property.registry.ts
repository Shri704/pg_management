export interface PropertyData {
  id: string;
  org_id: string;
  name: string;
  property_type: string;
  address_line1: string;
  city: string;
  state: string;
  pincode?: string;
  contact_phone: string;
  contact_email?: string;
  gate_closing_time?: string;
  rules_and_regulations?: string;
  amenities?: string[];
}

export interface StudentCheckinRecord {
  id: string;
  org_id: string;
  property_id: string;
  full_name: string;
  phone: string;
  alternate_phone?: string;
  email?: string;
  gender?: string;
  purpose_of_stay: string;
  purpose_details?: string;
  stay_duration_months?: number;
  expected_move_in?: string;
  preferred_room_type?: string;
  id_proof_type?: string;
  id_proof_number?: string;
  id_proof_url?: string;
  photo_url?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  permanent_address?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

// In-memory property registry indexed by property_id
export const propertyRegistry = new Map<string, PropertyData>();

// In-memory checkin registry indexed by checkin id
export const checkinRegistry = new Map<string, StudentCheckinRecord>();

// Pre-seed demo owner property
propertyRegistry.set('prop-9876543210', {
  id: 'prop-9876543210',
  org_id: 'org-demo-1',
  name: 'Royal Luxury PG & Coliving',
  property_type: 'coliving',
  address_line1: 'Plot 42, 5th Cross, Koramangala 4th Block',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560034',
  contact_phone: '9876543210',
  contact_email: 'warden@royalliving.in',
  gate_closing_time: '10:30 PM',
  rules_and_regulations: '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only. 3. Smoking is strictly prohibited.',
  amenities: ['High-speed Wi-Fi', '3-Time Meals', 'AC & Geyser', 'Daily Housekeeping', 'CCTV Security', 'Power Backup'],
});

// Also register by default id
propertyRegistry.set('prop-default', propertyRegistry.get('prop-9876543210')!);
