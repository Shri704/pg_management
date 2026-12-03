import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api';
import { pgDataService } from '../../services/pgData.service';
import { useAppDialog } from '../../components/AppDialog';
import { formatCurrency } from '../../lib/utils';
import {
  FileCheck2,
  CheckCircle,
  XCircle,
  Phone,
  Calendar,
  Building,
  User,
  Shield,
  Search,
  Filter,
  Check,
  Bed,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface CheckinRecord {
  id: string;
  full_name: string;
  phone: string;
  college_or_company?: string;
  purpose_details?: string;
  purpose_of_stay: string;
  stay_duration_months?: number;
  emergency_contact?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  permanent_address?: string;
  id_proof_type?: any;
  id_proof_number?: string;
  id_proof_url?: string;
  photo_url?: string;
  created_at: string;
  status: 'pending' | 'submitted' | 'approved' | 'rejected';
  assigned_room?: string;
  assigned_bed?: string;
}

interface RemoteAadhaarRecord {
  phone: string;
  resident_name: string;
  file_name: string;
  file_type: 'JPG' | 'PNG' | 'PDF';
  document_url?: string;
  uploaded_at: string;
  verification: {
    verified: boolean;
    status: string;
    method: string;
    signer?: string;
    message: string;
    details?: {
      name?: string;
      dob?: string;
      gender?: string;
      maskedAadhaar?: string;
      address?: string;
    };
  };
}

export const StudentCheckinsPage: React.FC = () => {
  const { showConfirm, showAlert } = useAppDialog();
  const [checkins, setCheckins] = useState<CheckinRecord[]>([]);
  const [aadhaarByPhone, setAadhaarByPhone] = useState<Record<string, RemoteAadhaarRecord>>({});
  const [expandedKycId, setExpandedKycId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    isPdf: boolean;
    fileName?: string;
  } | null>(null);

  const [selectedCheckin, setSelectedCheckin] = useState<CheckinRecord | null>(null);
  const [vacantBeds, setVacantBeds] = useState<ReturnType<typeof pgDataService.getVacantBeds>>([]);
  const [selectedBedKey, setSelectedBedKey] = useState('');
  const [admitting, setAdmitting] = useState(false);
  const [successToast, setSuccessToast] = useState('');

  useEffect(() => {
    loadVacantBeds();
    async function loadLiveCheckins() {
      try {
        const live = await apiRequest<CheckinRecord[]>('/checkin');
        if (live && live.length > 0) {
          setCheckins(live);
          const pendingCount = live.filter((c) => c.status === 'pending' || c.status === 'submitted').length;
          localStorage.setItem('pg_owner_pending_checkins_count', String(pendingCount));
        }
      } catch (err) {
        console.warn('Could not load remote checkins:', err);
      }
      try {
        const kycResp = await apiRequest<{ records: RemoteAadhaarRecord[] }>('/aadhaar/records');
        if (kycResp?.records) {
          const map: Record<string, RemoteAadhaarRecord> = {};
          for (const rec of kycResp.records) {
            if (rec.phone) map[rec.phone] = rec;
          }
          setAadhaarByPhone(map);
        }
      } catch {
        // non-blocking
      }
    }
    loadLiveCheckins();
  }, []);

  const loadVacantBeds = () => {
    const available = pgDataService.getVacantBeds();
    setVacantBeds(available);
    if (available.length > 0) {
      setSelectedBedKey(`${available[0].roomId}___${available[0].bedId}`);
    } else {
      setSelectedBedKey('');
    }
  };

  const handleApprove = (checkin: CheckinRecord) => {
    setSelectedCheckin(checkin);
    loadVacantBeds();
  };

  const confirmAdmission = async () => {
    if (!selectedCheckin) return;

    const chosen = vacantBeds.find(
      (b) => `${b.roomId}___${b.bedId}` === selectedBedKey
    );

    if (!chosen) {
      await showAlert({
        title: 'No Vacant Bed Selected',
        message: 'Please add a room in Rooms & Beds first so you can allot a vacant bed to this resident.',
        variant: 'warning',
      });
      return;
    }

    setAdmitting(true);
    try {
      // 1. Approve on backend & activate the Resident's login account
      await apiRequest(`/checkin/${selectedCheckin.id}/admit`, {
        method: 'POST',
        body: JSON.stringify({
          bed_id: chosen.bedId,
          room_number: chosen.roomNumber,
          bed_label: chosen.bedLabel,
          monthly_rent: chosen.rent,
          deposit: chosen.rent,
          phone: selectedCheckin.phone,
          full_name: selectedCheckin.full_name,
        }),
      });

      // 2. Allot bed locally & add full resident profile to Residents & Police Register
      pgDataService.allotBed(chosen.roomId, chosen.bedId, {
        full_name: selectedCheckin.full_name,
        phone: selectedCheckin.phone,
        college_or_company: selectedCheckin.purpose_details || selectedCheckin.college_or_company || '',
        purpose_of_stay: selectedCheckin.purpose_of_stay,
        permanent_address: selectedCheckin.permanent_address || '',
        id_proof_type: selectedCheckin.id_proof_type || 'Aadhaar Card',
        id_proof_number: selectedCheckin.id_proof_number || '',
        photo_url: selectedCheckin.photo_url || '',
        emergency_contact_name: selectedCheckin.emergency_contact_name || '',
        emergency_contact_phone: selectedCheckin.emergency_contact_phone || selectedCheckin.phone,
      });

      // 3. Update UI list & pending badge count immediately
      setCheckins((prev) => {
        const next = prev.map((c) =>
          c.id === selectedCheckin.id
            ? {
                ...c,
                status: 'approved' as const,
                assigned_room: `Room ${chosen.roomNumber}`,
                assigned_bed: chosen.bedLabel,
              }
            : c
        );
        const pendingCount = next.filter((c) => c.status === 'pending' || c.status === 'submitted').length;
        localStorage.setItem('pg_owner_pending_checkins_count', String(pendingCount));
        return next;
      });

      setSuccessToast(
        `Approved ${selectedCheckin.full_name} → Room ${chosen.roomNumber} (${chosen.bedLabel})! Resident can now sign in with +91 ${selectedCheckin.phone}.`
      );
      setSelectedCheckin(null);
      loadVacantBeds();
      setTimeout(() => setSuccessToast(''), 5000);
    } catch (err: any) {
      await showAlert({
        title: 'Approval Failed',
        message: err?.message || 'Could not approve check-in. Please try again.',
        variant: 'danger',
      });
    } finally {
      setAdmitting(false);
    }
  };

  const handleReject = (id: string) => {
    setCheckins((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'rejected' } : c))
    );
  };

  const handleDeleteCheckin = async (id: string) => {
    const ok = await showConfirm({
      title: 'Delete Check-in Request?',
      message: 'Remove this resident check-in request permanently?',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    setCheckins((prev) => prev.filter((c) => c.id !== id));
    setSuccessToast('Check-in request removed.');
    setTimeout(() => setSuccessToast(''), 3000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <FileCheck2 className="w-6 h-6 text-amber-400" />
          <span>Resident Check-ins</span>
        </h1>
      </div>

      {successToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Checkin List */}
      <div className="gform-card border-t-[6px] border-t-[#D1A450] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#A66B2E]/35 flex items-center justify-between gap-2 bg-[#2E1A05]/45">
          <h2 className="text-sm font-black text-[#FFF5E1]">
            Pending Submissions ({checkins.filter((c) => c.status === 'pending' || c.status === 'submitted').length})
          </h2>
          <span className="text-[11px] font-semibold text-[#D1A450]">Auto-synced with Wall QR Form</span>
        </div>

        {checkins.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#F2D7A4]/85 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#2E1A05]/80 border border-[#D1A450]/45 text-[#D1A450] flex items-center justify-center mx-auto">
              <FileCheck2 size={24} />
            </div>
            <p className="font-bold text-[#FFF5E1]">No resident check-in submissions yet.</p>
            <p className="text-[11px] text-[#F2D7A4]/80 max-w-sm mx-auto">
              Print your Wall QR Poster and place it at your PG entrance. When walk-in residents scan and submit their details, they will appear here in real-time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#A66B2E]/30">
            {checkins.map((chk) => (
            <div key={chk.id} className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-[#2E1A05]/45 transition">
              <div className="flex items-start gap-3.5 min-w-0 w-full">
                {chk.photo_url ? (
                  <img
                    src={chk.photo_url}
                    alt={chk.full_name}
                    style={{ width: 52, height: 52, minWidth: 52, minHeight: 52 }}
                    className="w-[52px] h-[52px] rounded-2xl object-cover object-top shrink-0 border-2 border-[#D1A450]/65 shadow-md"
                  />
                ) : (
                  <div className="w-[52px] h-[52px] rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-base flex items-center justify-center shrink-0 shadow-md">
                    {chk.full_name[0]}
                  </div>
                )}
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-[#FFF5E1]">{chk.full_name}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        chk.status === 'pending' || chk.status === 'submitted'
                          ? 'bg-amber-500/20 text-[#F2D7A4] border-[#D1A450]/50'
                          : chk.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
                          : 'bg-rose-500/20 text-rose-300 border-rose-400/45'
                      }`}
                    >
                      {chk.status}
                    </span>
                    {(() => {
                      const clean = (chk.phone || '').replace(/\D/g, '').slice(-10);
                      const remoteRec = clean ? aadhaarByPhone[clean] : undefined;
                      let kyc: any = remoteRec?.verification;
                      if (!kyc && clean) {
                        try {
                          const raw = localStorage.getItem(`pg_mate_aadhaar_kyc_${clean}`);
                          if (raw) kyc = JSON.parse(raw);
                        } catch {}
                      }
                      if (!kyc) return null;
                      return kyc?.verified ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/45">
                          ✓ UIDAI Verified
                        </span>
                      ) : kyc?.status === 'INVALID_SIGNATURE' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-500/20 text-rose-300 border border-rose-400/45">
                          ✕ Signature Invalid
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#2E1A05]/85 text-[#F2D7A4] border border-[#D1A450]/45">
                          Aadhaar Manual Review
                        </span>
                      );
                    })()}
                  </div>
                  <div className="text-xs text-[#F2D7A4] flex flex-wrap items-center gap-2.5">
                    <span className="flex items-center gap-1 font-bold text-[#FFF5E1]">
                      <Phone size={13} className="text-[#D1A450]" />
                      +91 {chk.phone}
                    </span>
                    <span className="text-[#D1A450]">•</span>
                    <span>{chk.college_or_company || chk.purpose_details || chk.purpose_of_stay}</span>
                    <span className="text-[#D1A450]">•</span>
                    <span>Stay: {chk.stay_duration_months || 6} Months</span>
                  </div>
                  <div className="text-[11px] text-[#F2D7A4]/85">
                    Emergency:{' '}
                    <span className="font-semibold text-[#FFF5E1]">
                      {chk.emergency_contact ||
                        `${chk.emergency_contact_name || ''} ${chk.emergency_contact_phone || ''}`.trim() ||
                        'Provided'}
                    </span>{' '}
                    • Submitted{' '}
                    {(() => {
                      const d = new Date(chk.created_at);
                      return Number.isNaN(d.getTime())
                        ? chk.created_at
                        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                    })()}
                  </div>
                  {(() => {
                    const clean = (chk.phone || '').replace(/\D/g, '').slice(-10);
                    const remoteRec = clean ? aadhaarByPhone[clean] : undefined;
                    const docUrl = remoteRec?.document_url || chk.id_proof_url;
                    const v = remoteRec?.verification;
                    if (!docUrl && !v && !chk.id_proof_number) return null;
                    const isOpen = expandedKycId === chk.id;
                    return (
                      <div className="pt-1.5 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedKycId(isOpen ? null : chk.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#2E1A05]/80 border border-[#D1A450]/45 text-[11px] font-bold text-[#F2D7A4] hover:text-[#FFF5E1] inline-flex items-center gap-1.5"
                          >
                            <ShieldCheck size={13} className="text-[#D1A450]" />
                            <span>{isOpen ? 'Hide Uploaded ID & Details' : 'View Uploaded Aadhaar & Details'}</span>
                          </button>
                          {docUrl && (docUrl.startsWith('http') || docUrl.startsWith('data:')) && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `${chk.full_name} — ${remoteRec?.file_type || 'Uploaded'} ID`,
                                  url: docUrl,
                                  isPdf:
                                    remoteRec?.file_type === 'PDF' ||
                                    docUrl.startsWith('data:application/pdf') ||
                                    /\.pdf(\?|$)/i.test(docUrl),
                                  fileName: remoteRec?.file_name || `${chk.full_name}-aadhaar`,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/45 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-500/30 transition"
                            >
                              <FileCheck2 size={13} />
                              <span>Open Uploaded {remoteRec?.file_type || 'ID'}</span>
                            </button>
                          )}
                        </div>
                        {isOpen && (
                          <div className="p-3.5 rounded-2xl bg-[#2E1A05]/90 border border-[#D1A450]/45 text-xs space-y-2.5 max-w-xl">
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div>
                                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">ID Type</span>
                                <span className="font-bold text-[#FFF5E1] uppercase">{chk.id_proof_type || 'Aadhaar'}</span>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Masked Aadhaar / ID No.</span>
                                <span className="font-bold text-[#FFF5E1]">
                                  {v?.details?.maskedAadhaar || chk.id_proof_number || 'Not entered'}
                                </span>
                              </div>
                              {v?.details?.name && (
                                <div>
                                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Name on Aadhaar</span>
                                  <span className="font-bold text-[#FFF5E1]">{v.details.name}</span>
                                </div>
                              )}
                              {v?.details?.dob && (
                                <div>
                                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">DOB / Gender</span>
                                  <span className="font-bold text-[#F2D7A4]">
                                    {v.details.dob} {v.details.gender ? `• ${v.details.gender}` : ''}
                                  </span>
                                </div>
                              )}
                              {v?.details?.address && (
                                <div className="col-span-2">
                                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Aadhaar Address</span>
                                  <span className="text-[#F2D7A4]">{v.details.address}</span>
                                </div>
                              )}
                              {chk.permanent_address && (
                                <div className="col-span-2">
                                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Permanent Address</span>
                                  <span className="text-[#F2D7A4]">{chk.permanent_address}</span>
                                </div>
                              )}
                              {v && (
                                <div className="col-span-2 pt-1 border-t border-[#A66B2E]/35">
                                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">UIDAI Verification</span>
                                  <span className="text-[#FFF5E1] font-semibold">
                                    {v.method} • {v.message}
                                  </span>
                                </div>
                              )}
                            </div>
                            {docUrl && (docUrl.startsWith('http') || docUrl.startsWith('data:image')) && remoteRec?.file_type !== 'PDF' && !docUrl.startsWith('data:application/pdf') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({
                                    title: `${chk.full_name} — Uploaded ID`,
                                    url: docUrl,
                                    isPdf: false,
                                    fileName: remoteRec?.file_name || `${chk.full_name}-aadhaar.jpg`,
                                  })
                                }
                                className="block text-left"
                              >
                                <img
                                  src={docUrl}
                                  alt="Uploaded Resident Aadhaar"
                                  className="max-h-48 rounded-xl border border-[#D1A450]/45 object-contain bg-black/30"
                                />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {chk.assigned_room && (
                    <div className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded-md inline-block">
                      Allocated: {chk.assigned_room} ({chk.assigned_bed})
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                <button
                  onClick={() => handleDeleteCheckin(chk.id)}
                  className="p-2.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4] hover:text-rose-300 border border-[#A66B2E]/45 hover:border-rose-400/50 transition"
                  title="Delete Check-in Request"
                >
                  <Trash2 size={16} />
                </button>
                {(chk.status === 'pending' || chk.status === 'submitted') && (
                  <>
                    <button
                      onClick={() => handleReject(chk.id)}
                      className="px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 font-bold text-xs transition"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleApprove(chk)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs transition shadow-md flex items-center gap-1.5"
                    >
                      <Check size={14} />
                      <span>Approve &amp; Assign Bed</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Room & Bed Allocation Modal (Portaled above top header & bottom nav) */}
      {selectedCheckin &&
        createPortal(
          <div
            className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setSelectedCheckin(null)}
          >
            <div
              className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] rounded-3xl p-6 max-w-md w-full max-h-[88dvh] overflow-y-auto shadow-2xl border border-[#D1A450]/50 text-[#FFF5E1] space-y-4 animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
            <h3 className="text-base font-black text-[#FFF5E1]">
              Allot Bed &amp; Confirm: {selectedCheckin.full_name}
            </h3>
            <p className="text-xs text-[#F2D7A4]">
              Choose a vacant room and bed slot to confirm this resident&apos;s admission.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                  Select Available Room &amp; Bed Slot
                </label>
                {vacantBeds.length === 0 ? (
                  <div className="p-3.5 bg-[#2E1A05]/80 border border-[#D1A450]/45 text-[#F2D7A4] rounded-xl text-xs space-y-2">
                    <p>No vacant beds available currently. Add a room first to allot a bed to this resident.</p>
                    <Link
                      to="/owner/properties"
                      className="inline-block px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-[11px]"
                    >
                      + Go to Rooms &amp; Beds →
                    </Link>
                  </div>
                ) : (
                  <select
                    value={selectedBedKey}
                    onChange={(e) => setSelectedBedKey(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                  >
                    {vacantBeds.map((bed) => (
                      <option
                        key={`${bed.roomId}___${bed.bedId}`}
                        value={`${bed.roomId}___${bed.bedId}`}
                      >
                        Room {bed.roomNumber} • {bed.bedLabel} ({bed.category} - {formatCurrency(bed.rent)}/mo)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-[#2E1A05]/75 border border-[#D1A450]/40 text-[11px] text-[#F2D7A4] flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#D1A450] shrink-0" />
                <span>
                  Confirming will allot the bed &amp; add this resident to your <strong className="text-[#FFF5E1]">Residents &amp; Police Register</strong>.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3">
              <button
                onClick={() => setSelectedCheckin(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmAdmission}
                disabled={vacantBeds.length === 0 || admitting}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 disabled:opacity-40 text-[#2E1A05] font-black text-xs shadow-lg transition"
              >
                {admitting ? 'Approving...' : 'Allot Bed & Confirm'}
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* Uploaded Aadhaar / ID Document Viewer Modal */}
      {previewDoc &&
        createPortal(
          <div
            className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] rounded-3xl p-4 sm:p-5 max-w-2xl w-full max-h-[90dvh] flex flex-col gap-3 shadow-2xl border border-[#D1A450]/55 text-[#FFF5E1]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black truncate">{previewDoc.title}</h3>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-3 py-1 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/50 text-xs font-bold text-[#F2D7A4]"
                >
                  Close
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-auto rounded-2xl bg-black/40 border border-[#A66B2E]/40 flex items-center justify-center p-2">
                {previewDoc.isPdf ? (
                  <iframe
                    src={previewDoc.url}
                    title={previewDoc.title}
                    className="w-full h-[65dvh] rounded-xl bg-white"
                  />
                ) : (
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.title}
                    className="max-h-[70dvh] max-w-full object-contain rounded-xl"
                  />
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <a
                  href={previewDoc.url}
                  download={previewDoc.fileName || 'resident-aadhaar'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs"
                >
                  Download / Open Full File
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
