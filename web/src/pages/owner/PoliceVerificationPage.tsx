import React, { useState, useEffect } from 'react';
import { authService } from '../../services/auth.service';
import { pgDataService, ResidentRecord } from '../../services/pgData.service';
import {
  ShieldCheck,
  Printer,
  Download,
  Search,
  Filter,
  Building2,
  Phone,
  User,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  BadgeAlert,
  MapPin,
  Camera,
} from 'lucide-react';

export const PoliceVerificationPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedResident, setSelectedResident] = useState<ResidentRecord | null>(null);
  const [viewMode, setViewMode] = useState<'register' | 'singleForm'>('register');

  // Police Station jurisdiction info
  const [policeStation, setPoliceStation] = useState('Koramangala Police Station, South-East Division');
  const [pgAddress, setPgAddress] = useState('Plot 42, 5th Cross, Koramangala 4th Block, Bengaluru, Karnataka - 560034');
  const [ownerName, setOwnerName] = useState(currentUser?.full_name || 'Rajesh Kumar');
  const [pgName, setPgName] = useState(currentUser?.orgName || 'Royal Luxury PG & Coliving');
  const [ownerPhone, setOwnerPhone] = useState(currentUser?.phone || '9876543210');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const list = pgDataService.getResidents();
    setResidents(list);
    if (list.length > 0 && !selectedResident) {
      setSelectedResident(list[0]);
    }
  };

  const handleStatusChange = (id: string, newStatus: 'Verified' | 'Pending Submission' | 'Submitted to Station') => {
    pgDataService.updatePoliceVerificationStatus(id, newStatus);
    loadData();
  };

  const filteredResidents = residents.filter((r) => {
    const matchesSearch =
      r.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.phone.includes(searchTerm) ||
      r.room_number.includes(searchTerm) ||
      r.id_proof_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.police_verification_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = [
      'S.No',
      'Resident Full Name',
      'Gender',
      'Age / DOB',
      'Mobile Number',
      'Alternate Phone',
      'Permanent Residential Address',
      'City & State',
      'Govt ID Proof Type',
      'Govt ID Number',
      'Purpose of Stay',
      'College / Workplace Organization',
      'Emergency Contact Name',
      'Emergency Relation',
      'Emergency Phone',
      'Room Number',
      'Bed Allotted',
      'Check-in Date',
      'Police Verification Status',
    ];

    const rows = filteredResidents.map((r, i) => [
      i + 1,
      `"${r.full_name}"`,
      r.gender,
      `"${r.dob_or_age}"`,
      r.phone,
      r.alternate_phone || 'N/A',
      `"${r.permanent_address.replace(/"/g, '""')}"`,
      `"${r.city_state}"`,
      r.id_proof_type,
      `"${r.id_proof_number}"`,
      `"${r.purpose_of_stay}"`,
      `"${r.college_or_company.replace(/"/g, '""')}"`,
      `"${r.emergency_contact_name}"`,
      r.emergency_relation,
      r.emergency_contact_phone,
      r.room_number,
      r.bed_label,
      r.checkin_date,
      r.police_verification_status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Police_Verification_Register_${pgName.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Screen-Only Header & Controls */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5 border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Legal & Police Station Compliance</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>Police Verification Enquiry & Reports</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Generate Form C Tenant Verification and police station registers with tenant photos, ID proofs, addresses, and allotted room/bed numbers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
            >
              <Download size={15} />
              <span>Export CSV Register</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-2 shadow-md shadow-blue-500/20"
            >
              <Printer size={16} />
              <span>Print Official Police Report</span>
            </button>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pt-2">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setViewMode('register')}
              className={`pb-3 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
                viewMode === 'register'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText size={16} />
              <span>Consolidated Police Register (All Residents)</span>
            </button>
            <button
              onClick={() => setViewMode('singleForm')}
              className={`pb-3 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
                viewMode === 'singleForm'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <User size={16} />
              <span>Single Resident Verification Certificate (Form C)</span>
            </button>
          </div>

          <span className="text-xs font-semibold text-slate-500 pb-3">
            Total Enrolled: <strong className="text-slate-900">{residents.length}</strong>
          </span>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by resident name, phone, room or ID..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800"
              >
                <option value="all">All Verification Statuses</option>
                <option value="Verified">Verified Only</option>
                <option value="Pending Submission">Pending Submission</option>
                <option value="Submitted to Station">Submitted to Station</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Jurisdiction:</span>
              <input
                type="text"
                value={policeStation}
                onChange={(e) => setPoliceStation(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs w-64 bg-slate-50 text-slate-800 font-medium"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          PRINTABLE OFFICIAL POLICE REPORT SECTION
          Formatted for standard A4 paper with official Government styling
      ────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 text-slate-900 print:border-none print:shadow-none print:p-0">
        {/* Official Header */}
        <div className="border-b-2 border-slate-900 pb-5 mb-6 text-center space-y-1.5">
          <div className="inline-block px-3 py-0.5 text-[11px] font-black tracking-widest uppercase border border-slate-900 rounded mb-1">
            Official Police Verification Record • Form C & Resident Register
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight uppercase text-slate-900">
            PG & Hostel Resident Police Enquiry Register
          </h2>
          <p className="text-xs text-slate-600 font-semibold">
            Submitted to: <span className="font-bold underline text-slate-900">{policeStation}</span>
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-3 text-[11px] text-left border-t border-slate-200 font-medium text-slate-700">
            <div>
              <span className="text-slate-500 block">Hostel / PG Name:</span>
              <span className="font-bold text-slate-900">{pgName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Proprietor / Owner:</span>
              <span className="font-bold text-slate-900">{ownerName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Owner Contact Phone:</span>
              <span className="font-bold text-slate-900">+91 {ownerPhone}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Property Location:</span>
              <span className="font-bold text-slate-900 truncate block">{pgAddress}</span>
            </div>
          </div>
        </div>

        {/* ─── VIEW 1: CONSOLIDATED POLICE REGISTER TABLE ─── */}
        {viewMode === 'register' && (
          <div className="space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px] border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-black uppercase text-slate-800">
                    <th className="py-2.5 px-2 border-r border-slate-300 text-center w-8">#</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Resident Particulars</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Permanent Home Address</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Govt ID Proof</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Workplace / College</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Emergency Contact</th>
                    <th className="py-2.5 px-2 border-r border-slate-300 text-center">Room & Bed</th>
                    <th className="py-2.5 px-2 border-r border-slate-300 text-center">Admitted</th>
                    <th className="py-2.5 px-2 text-center print:hidden">Police Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredResidents.map((res, idx) => (
                    <tr key={res.id} className="hover:bg-slate-50">
                      <td className="py-3 px-2 border-r border-slate-200 text-center font-bold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200">
                        <div className="font-bold text-slate-900 text-xs">{res.full_name}</div>
                        <div className="text-[10px] text-slate-500">
                          {res.gender} • {res.dob_or_age}
                        </div>
                        <div className="text-[10px] font-mono font-semibold text-blue-700">
                          +91 {res.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200 max-w-xs">
                        <div className="text-slate-800 leading-snug">{res.permanent_address}</div>
                        <div className="text-[10px] text-slate-500 font-semibold">{res.city_state}</div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200 whitespace-nowrap">
                        <span className="font-bold block text-slate-900">{res.id_proof_type}</span>
                        <span className="font-mono text-slate-600">{res.id_proof_number}</span>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200">
                        <div className="font-semibold text-slate-900">{res.college_or_company}</div>
                        <div className="text-[10px] text-slate-500">{res.purpose_of_stay}</div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200">
                        <div className="font-semibold text-slate-900">{res.emergency_contact_name}</div>
                        <div className="text-[10px] text-slate-500">
                          {res.emergency_relation} • +91 {res.emergency_contact_phone}
                        </div>
                      </td>
                      <td className="py-3 px-2 border-r border-slate-200 text-center whitespace-nowrap">
                        <div className="font-black text-slate-900 text-xs">Rm {res.room_number}</div>
                        <div className="text-[10px] text-blue-600 font-bold">{res.bed_label}</div>
                      </td>
                      <td className="py-3 px-2 border-r border-slate-200 text-center whitespace-nowrap text-[10px] text-slate-600 font-medium">
                        {res.checkin_date}
                      </td>
                      <td className="py-3 px-2 text-center print:hidden">
                        <select
                          value={res.police_verification_status}
                          onChange={(e) =>
                            handleStatusChange(
                              res.id,
                              e.target.value as 'Verified' | 'Pending Submission' | 'Submitted to Station'
                            )
                          }
                          className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                            res.police_verification_status === 'Verified'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : res.police_verification_status === 'Submitted to Station'
                              ? 'bg-blue-50 text-blue-800 border-blue-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          <option value="Verified">Verified</option>
                          <option value="Submitted to Station">Submitted to Station</option>
                          <option value="Pending Submission">Pending Submission</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Official Legal Declaration & Signature Footers */}
            <div className="pt-8 border-t border-slate-300 grid grid-cols-3 gap-6 text-center text-xs">
              <div className="space-y-10 pt-4">
                <div className="h-10 border-b border-dashed border-slate-400"></div>
                <div>
                  <p className="font-bold text-slate-900">PG Manager / Warden Signature</p>
                  <p className="text-[10px] text-slate-500">Authorized Signatory</p>
                </div>
              </div>

              <div className="space-y-10 pt-4">
                <div className="h-10 border-b border-dashed border-slate-400"></div>
                <div>
                  <p className="font-bold text-slate-900">PG Business Official Seal</p>
                  <p className="text-[10px] text-slate-500">{pgName}</p>
                </div>
              </div>

              <div className="space-y-10 pt-4">
                <div className="h-10 border-b border-dashed border-slate-400"></div>
                <div>
                  <p className="font-bold text-slate-900">Police Station Seal & Inward Stamp</p>
                  <p className="text-[10px] text-slate-500">Acknowledged by SHO / In-Charge</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── VIEW 2: INDIVIDUAL TENANT VERIFICATION CERTIFICATE (FORM C) ─── */}
        {viewMode === 'singleForm' && selectedResident && (
          <div className="space-y-6">
            <div className="print:hidden flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-700">Select Resident for Single Certificate:</span>
              <select
                value={selectedResident.id}
                onChange={(e) => {
                  const found = residents.find((r) => r.id === e.target.value);
                  if (found) setSelectedResident(found);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.full_name} (Room {r.room_number} - {r.bed_label})
                  </option>
                ))}
              </select>
            </div>

            {/* Certificate Body */}
            <div className="border border-slate-300 rounded-2xl p-6 md:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-slate-200">
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-900 text-[10px] font-black uppercase">
                    Form C • Tenant Particulars
                  </span>
                  <h3 className="text-xl font-black text-slate-900">{selectedResident.full_name}</h3>
                  <p className="text-xs text-slate-600">
                    Allotted to <strong className="text-slate-900">Room {selectedResident.room_number}</strong> ({selectedResident.bed_label}) • Date of Admission: <strong className="text-slate-900">{selectedResident.checkin_date}</strong>
                  </p>
                </div>

                {/* Passport Photo Box */}
                <div className="w-28 h-36 border-2 border-dashed border-slate-400 bg-slate-50 rounded-xl flex flex-col items-center justify-center text-center p-2 text-slate-400 shrink-0">
                  <Camera size={24} className="mb-1 text-slate-400" />
                  <span className="text-[9px] font-bold uppercase leading-tight">
                    Affix Passport Size Photo
                  </span>
                </div>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-extrabold text-slate-900 uppercase text-[11px] border-b border-slate-200 pb-1">
                    1. Personal Particulars
                  </h4>
                  <div className="space-y-1 text-slate-700">
                    <p><strong>Full Name:</strong> {selectedResident.full_name}</p>
                    <p><strong>Gender:</strong> {selectedResident.gender}</p>
                    <p><strong>Age / Date of Birth:</strong> {selectedResident.dob_or_age}</p>
                    <p><strong>Primary Mobile:</strong> +91 {selectedResident.phone}</p>
                    <p><strong>Alternate / WhatsApp:</strong> +91 {selectedResident.alternate_phone || selectedResident.phone}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-extrabold text-slate-900 uppercase text-[11px] border-b border-slate-200 pb-1">
                    2. Identity Proof & Verification
                  </h4>
                  <div className="space-y-1 text-slate-700">
                    <p><strong>Government ID Type:</strong> {selectedResident.id_proof_type}</p>
                    <p><strong>ID Number:</strong> <span className="font-mono font-bold text-slate-900">{selectedResident.id_proof_number}</span></p>
                    <p><strong>Purpose of Stay:</strong> {selectedResident.purpose_of_stay}</p>
                    <p><strong>Institution / Workplace:</strong> {selectedResident.college_or_company}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-extrabold text-slate-900 uppercase text-[11px] border-b border-slate-200 pb-1">
                    3. Permanent Residential Address
                  </h4>
                  <p className="text-slate-800 leading-relaxed">
                    {selectedResident.permanent_address}
                  </p>
                  <p className="font-bold text-slate-900">
                    City/State: {selectedResident.city_state}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-extrabold text-slate-900 uppercase text-[11px] border-b border-slate-200 pb-1">
                    4. Emergency Contact / Guardian
                  </h4>
                  <div className="space-y-1 text-slate-700">
                    <p><strong>Guardian Name:</strong> {selectedResident.emergency_contact_name}</p>
                    <p><strong>Relationship:</strong> {selectedResident.emergency_relation}</p>
                    <p><strong>Contact Phone:</strong> +91 {selectedResident.emergency_contact_phone}</p>
                  </div>
                </div>
              </div>

              {/* Legal Declaration */}
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                <p className="font-bold mb-1">DECLARATION BY RESIDENT & PG OWNER:</p>
                <p>
                  I hereby declare that the particulars furnished above are true and complete to the best of my knowledge and belief. I have not been convicted of any criminal offence or involved in anti-social activities. The PG management has verified the original ID proof produced by the resident.
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-8 border-t border-slate-300 grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-10 pt-4">
                  <div className="h-10 border-b border-dashed border-slate-400"></div>
                  <p className="font-bold text-slate-900">Signature of Resident</p>
                </div>

                <div className="space-y-10 pt-4">
                  <div className="h-10 border-b border-dashed border-slate-400"></div>
                  <p className="font-bold text-slate-900">PG Owner Signature & Seal</p>
                </div>

                <div className="space-y-10 pt-4">
                  <div className="h-10 border-b border-dashed border-slate-400"></div>
                  <p className="font-bold text-slate-900">Police Station Inward Seal</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
