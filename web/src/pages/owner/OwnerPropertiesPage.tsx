import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { pgDataService, RoomRecord, BedRecord } from '../../services/pgData.service';
import { useAppDialog } from '../../components/AppDialog';
import { formatCurrency } from '../../lib/utils';
import bannerRooms from '../../assets/banner-rooms.jpg';
import {
  Building2,
  Plus,
  Bed,
  DoorOpen,
  IndianRupee,
  CheckCircle2,
  Users,
  Trash2,
  UserCheck,
  UserX,
  Sparkles,
  Phone,
  Calendar,
  X,
  ShieldCheck,
} from 'lucide-react';

export const OwnerPropertiesPage: React.FC = () => {
  const { showConfirm, showAlert } = useAppDialog();
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [toast, setToast] = useState('');

  // Form State for Adding Room (no pre-selected defaults — owner chooses explicitly)
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newFloor, setNewFloor] = useState('');
  const [newSharingBeds, setNewSharingBeds] = useState('');
  const [newCategory, setNewCategory] = useState<'' | 'AC' | 'Non-AC' | 'Deluxe' | 'Premium'>('');
  const [newRent, setNewRent] = useState('');

  // Allot Bed Modal State
  const [allotModal, setAllotModal] = useState<{
    open: boolean;
    roomId: string;
    roomNumber: string;
    bedId: string;
    bedLabel: string;
  } | null>(null);

  const [residentName, setResidentName] = useState('');
  const [residentPhone, setResidentPhone] = useState('');
  const [residentAddress, setResidentAddress] = useState('');
  const [residentIdType, setResidentIdType] = useState<'Aadhaar Card' | 'Passport' | 'Voter ID' | 'Driving License'>('Aadhaar Card');
  const [residentIdNumber, setResidentIdNumber] = useState('');
  const [residentCompany, setResidentCompany] = useState('');

  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = () => {
    const list = pgDataService.getRooms();
    setRooms(list);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNumber.trim()) return;

    // Check if room number already exists
    if (rooms.some((r) => r.room_number.toLowerCase() === newRoomNumber.trim().toLowerCase())) {
      await showAlert({
        title: 'Room Already Exists',
        message: `Room ${newRoomNumber.trim()} already exists. Please use a unique room number.`,
        variant: 'warning',
      });
      return;
    }

    const parsedSharing = Number(newSharingBeds);
    if (!parsedSharing || parsedSharing < 1 || parsedSharing > 10) {
      await showAlert({
        title: 'Select Room Sharing',
        message: 'Please select or enter the number of beds / sharing (e.g. 2-Sharing or 3-Sharing).',
        variant: 'warning',
      });
      return;
    }

    if (newFloor === '') {
      await showAlert({
        title: 'Select Floor',
        message: 'Please select the floor number for this room.',
        variant: 'warning',
      });
      return;
    }

    if (!newCategory) {
      await showAlert({
        title: 'Select Room Category',
        message: 'Please select a room category (AC, Non-AC, Deluxe, or Premium).',
        variant: 'warning',
      });
      return;
    }

    const parsedRent = Number(newRent);
    if (!parsedRent || parsedRent <= 0) {
      await showAlert({
        title: 'Enter Monthly Rent',
        message: 'Please enter a valid rent amount per bed.',
        variant: 'warning',
      });
      return;
    }

    pgDataService.addRoom({
      room_number: newRoomNumber.trim(),
      floor: Number(newFloor),
      sharing_beds: parsedSharing,
      category: newCategory,
      rent_per_bed: parsedRent,
    });

    loadRooms();
    setToast(`Room ${newRoomNumber.trim()} (${parsedSharing}-Sharing) created successfully!`);
    setTimeout(() => setToast(''), 3500);

    // Reset Form (back to empty, no defaults)
    setNewRoomNumber('');
    setNewFloor('');
    setNewSharingBeds('');
    setNewCategory('');
    setNewRent('');
    setShowAddRoom(false);
  };

  const handleDeleteRoom = async (roomId: string, roomNum: string) => {
    const ok = await showConfirm({
      title: `Delete Room ${roomNum}?`,
      message: 'This will permanently remove this room and its bed slots.',
      confirmText: 'Delete Room',
      variant: 'danger',
    });
    if (!ok) return;
    pgDataService.deleteRoom(roomId);
    loadRooms();
    setToast(`Room ${roomNum} deleted.`);
    setTimeout(() => setToast(''), 3000);
  };

  const handleOpenAllot = (roomId: string, roomNumber: string, bed: BedRecord) => {
    setAllotModal({
      open: true,
      roomId,
      roomNumber,
      bedId: bed.id,
      bedLabel: bed.label,
    });
    setResidentName('');
    setResidentPhone('');
    setResidentAddress('');
    setResidentIdNumber('');
    setResidentCompany('');
  };

  const handleConfirmAllot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allotModal) return;

    const cleanPhone = residentPhone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      await showAlert({
        title: 'Invalid Mobile Number',
        message: 'Please enter a valid 10-digit mobile number.',
        variant: 'warning',
      });
      return;
    }

    pgDataService.allotBed(allotModal.roomId, allotModal.bedId, {
      full_name: residentName.trim(),
      phone: cleanPhone,
      permanent_address: residentAddress.trim() || 'Address provided at check-in',
      id_proof_type: residentIdType,
      id_proof_number: residentIdNumber.trim() || 'Verified by Owner',
      college_or_company: residentCompany.trim() || 'Resident Organization',
    });

    loadRooms();
    setToast(`${residentName} allotted to Room ${allotModal.roomNumber} (${allotModal.bedLabel})! Added to Police Register.`);
    setTimeout(() => setToast(''), 4000);
    setAllotModal(null);
  };

  const handleVacateBed = async (roomId: string, roomNumber: string, bed: BedRecord) => {
    const ok = await showConfirm({
      title: 'Vacate Bed?',
      message: `Vacate ${bed.tenant_name || 'resident'} from Room ${roomNumber} (${bed.label})?`,
      confirmText: 'Vacate Bed',
      variant: 'warning',
    });
    if (!ok) return;
    pgDataService.vacateBed(roomId, bed.id);
    loadRooms();
    setToast(`Bed ${bed.label} in Room ${roomNumber} is now Available.`);
    setTimeout(() => setToast(''), 3000);
  };

  // Metrics calculation
  const totalBeds = rooms.reduce((acc, r) => acc + r.total_beds, 0);
  const occupiedBeds = rooms.reduce((acc, r) => acc + r.occupied_beds, 0);
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  return (
    <div className="space-y-5 max-w-7xl mx-auto animate-fade-up">
      {/* Luxury Rooms & Beds Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#D1A450]/45 p-5 sm:p-6 shadow-xl">
        <img
          src={bannerRooms}
          alt="Boutique PG Rooms"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2E1A05]/95 via-[#2E1A05]/75 to-[#5C3311]/45 pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D1A450] mb-1">
              Accommodation Inventory
            </span>
            <h1 className="text-xl md:text-2xl font-black text-[#FFF5E1] tracking-tight flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#D1A450]" />
              <span>Rooms &amp; Beds</span>
            </h1>
          </div>

          <button
            onClick={() => setShowAddRoom(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs transition flex items-center gap-1.5 shadow-lg shrink-0"
          >
            <Plus size={15} />
            <span>Add Room</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Live Occupancy Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Configured Rooms</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{rooms.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Bed Capacity</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{totalBeds} Beds</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600">Available Beds</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{availableBeds} Vacant</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-blue-600">Occupancy Rate</p>
          <p className="text-2xl font-black text-blue-600 mt-1">{occupancyRate}%</p>
        </div>
      </div>

      {/* Rooms & Bed Grid */}
      <div className="space-y-4">
        {rooms.map((room) => {
          const isFull = room.occupied_beds >= room.total_beds;
          return (
            <div
              key={room.id}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden"
            >
              {/* Room Top Bar */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-base flex items-center justify-center shadow-md shadow-blue-500/20">
                    {room.room_number}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-slate-900">
                        Room {room.room_number}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800">
                        Floor {room.floor}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {room.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {room.sharing_type} • <strong className="text-slate-900">{formatCurrency(room.rent_per_bed)}</strong> / bed / month
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      isFull
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {isFull
                      ? '● Fully Occupied'
                      : `● ${room.total_beds - room.occupied_beds} of ${room.total_beds} Beds Available`}
                  </span>

                  <button
                    onClick={() => handleDeleteRoom(room.id, room.room_number)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    title="Delete Room"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Individual Beds in this Room */}
              <div className="p-5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Bed size={14} />
                  <span>Bed Allotment Status ({room.beds.length} Total Beds)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {room.beds.map((bed) => {
                    const isOccupied = bed.status === 'occupied';
                    return (
                      <div
                        key={bed.id}
                        className={`p-4 rounded-2xl border transition ${
                          isOccupied
                            ? 'bg-blue-50/40 border-blue-200/90'
                            : 'bg-emerald-50/30 border-emerald-200 hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                            <Bed size={15} className={isOccupied ? 'text-blue-600' : 'text-emerald-600'} />
                            <span>{bed.label}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isOccupied
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isOccupied ? 'Occupied' : 'Vacant'}
                          </span>
                        </div>

                        {isOccupied ? (
                          <div className="space-y-1.5 text-xs">
                            <div>
                              <p className="font-bold text-slate-900 truncate">{bed.tenant_name}</p>
                              <p className="text-[11px] text-slate-500 font-mono">+91 {bed.tenant_phone}</p>
                            </div>
                            <p className="text-[10px] text-slate-400">Admitted: {bed.allotted_date}</p>

                            <button
                              onClick={() => handleVacateBed(room.id, room.room_number, bed)}
                              className="w-full mt-2 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold transition flex items-center justify-center gap-1"
                            >
                              <UserX size={13} />
                              <span>Vacate Bed</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2 pt-1 text-xs">
                            <p className="text-[11px] text-slate-500">
                              Vacant — allot when a resident check-in request arrives.
                            </p>
                            <Link
                              to="/owner/checkins"
                              className="w-full py-1.5 rounded-lg bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#D1A450]/45 text-[#F2D7A4] text-[11px] font-bold transition flex items-center justify-center gap-1"
                            >
                              <UserCheck size={13} />
                              <span>Check-in Requests →</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. ADD ROOM MODAL (Portaled above top header & bottom nav)
      ────────────────────────────────────────────────────────────── */}
      {showAddRoom &&
        createPortal(
          <div
            className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowAddRoom(false)}
          >
            <div
              className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] rounded-3xl p-5 sm:p-7 max-w-lg w-full max-h-[88dvh] overflow-y-auto shadow-2xl border border-[#D1A450]/50 text-[#FFF5E1] animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-center justify-between pb-3 border-b border-[#A66B2E]/40 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#2E1A05] border border-[#D1A450]/45 text-[#D1A450] flex items-center justify-center">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#FFF5E1]">Add Room to PG</h3>
                  <p className="text-[11px] text-[#F2D7A4]">Configure room sharing and beds</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddRoom(false)}
                className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Room Number <span className="text-[#D1A450]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newRoomNumber}
                    onChange={(e) => setNewRoomNumber(e.target.value)}
                    placeholder="e.g. 104, 202, 301"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Floor Number <span className="text-[#D1A450]">*</span>
                  </label>
                  <select
                    required
                    value={newFloor}
                    onChange={(e) => setNewFloor(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                  >
                    <option value="">Select Floor</option>
                    <option value="0">Ground Floor</option>
                    <option value="1">1st Floor</option>
                    <option value="2">2nd Floor</option>
                    <option value="3">3rd Floor</option>
                    <option value="4">4th Floor</option>
                    <option value="5">5th Floor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#F2D7A4] mb-1.5">
                  Sharing / Beds for this Room <span className="text-[#D1A450]">*</span>
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {[
                    { count: '1', label: 'Single' },
                    { count: '2', label: '2-Sharing' },
                    { count: '3', label: '3-Sharing' },
                    { count: '4', label: '4-Sharing' },
                  ].map((item) => (
                    <button
                      key={item.count}
                      type="button"
                      onClick={() => setNewSharingBeds(item.count)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition border text-center ${
                        newSharingBeds === item.count
                          ? 'bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent shadow-sm'
                          : 'bg-[#2E1A05]/80 text-[#F2D7A4] border-[#A66B2E]/45 hover:border-[#D1A450]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={newSharingBeds}
                  onChange={(e) => setNewSharingBeds(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  placeholder="Or enter sharing number (e.g. 2, 3, 5)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                />
                {Number(newSharingBeds) > 0 && (
                  <p className="text-[11px] text-[#F2D7A4]/85 mt-1.5">
                    Creates <strong className="text-[#FFF5E1]">{newSharingBeds} bed slot{Number(newSharingBeds) > 1 ? 's' : ''}</strong> for Room {newRoomNumber || '...'}.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Room Category <span className="text-[#D1A450]">*</span>
                  </label>
                  <select
                    required
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                  >
                    <option value="">Select Category</option>
                    <option value="AC">AC Room</option>
                    <option value="Non-AC">Non-AC Room</option>
                    <option value="Deluxe">Deluxe Room</option>
                    <option value="Premium">Premium Suite</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Rent Per Bed / Month (₹) <span className="text-[#D1A450]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={newRent}
                    onChange={(e) => setNewRent(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 8500"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-medium text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddRoom(false)}
                  className="flex-1 py-3 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs shadow-lg transition"
                >
                  Create Room &amp; Beds
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}

      {/* ─────────────────────────────────────────────────────────────
          2. ALLOT BED MODAL (Portaled above top header & bottom nav)
      ────────────────────────────────────────────────────────────── */}
      {allotModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-[#051030]/75 backdrop-blur-sm"
            onClick={() => setAllotModal(null)}
          >
            <div
              className="bg-white rounded-3xl p-5 sm:p-7 max-w-lg w-full max-h-[88dvh] overflow-y-auto shadow-2xl border border-blue-200 animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <UserCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Allot Room {allotModal.roomNumber} • {allotModal.bedLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500">Record resident details for Police Verification</p>
                </div>
              </div>
              <button
                onClick={() => setAllotModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmAllot} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resident Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={residentName}
                  onChange={(e) => setResidentName(e.target.value)}
                  placeholder="e.g. Vikas Kumar"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number (10 digits) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={residentPhone}
                    onChange={(e) => setResidentPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Govt ID Proof</label>
                  <select
                    value={residentIdType}
                    onChange={(e) => setResidentIdType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
                  >
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Passport">Passport</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Driving License">Driving License</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ID Number</label>
                  <input
                    type="text"
                    value={residentIdNumber}
                    onChange={(e) => setResidentIdNumber(e.target.value)}
                    placeholder="e.g. 5489-1234-9087"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Workplace or College Institution
                </label>
                <input
                  type="text"
                  value={residentCompany}
                  onChange={(e) => setResidentCompany(e.target.value)}
                  placeholder="e.g. Infosys Ltd / PES University"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permanent Residential Address (For Police Enquiry)
                </label>
                <input
                  type="text"
                  value={residentAddress}
                  onChange={(e) => setResidentAddress(e.target.value)}
                  placeholder="e.g. House 42, Civil Lines, Jaipur, Rajasthan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-2 text-[11px] text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  This resident will automatically appear on your official <strong>Police Verification Register</strong>.
                </span>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAllotModal(null)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition"
                >
                  Confirm Bed Allotment
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
