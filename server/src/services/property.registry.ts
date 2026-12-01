export interface CustomCheckinField {
  id: string;
  label: string;
  type: 'text' | 'file' | 'date' | 'yes_no';
  required: boolean;
}

export interface CheckinFormConfig {
  requireCollegeOrCompanyId: boolean;
  requireGuardianLetter: boolean;
  includeAlternatePhone: boolean;
  includeEmail: boolean;
  includeVehicleNumber: boolean;
  includeBloodGroup: boolean;
  includeFoodPreference: boolean;
  extraFields: CustomCheckinField[];
}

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
  checkin_form_config?: CheckinFormConfig;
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
  custom_fields?: Record<string, string>;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

// In-memory property registry indexed by property_id (populated dynamically as PG owners register and add properties)
export const propertyRegistry = new Map<string, PropertyData>();

// In-memory checkin registry indexed by checkin id
export const checkinRegistry = new Map<string, StudentCheckinRecord>();
