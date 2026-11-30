import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Bed,
  DoorOpen,
  IndianRupee,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface Property {
  id: string;
  name: string;
  address: string;
  rooms: {
    room_number: string;
    floor: number;
    sharing_type: string;
    rent_per_bed: number;
    total_beds: number;
    occupied_beds: number;
  }[];
}

export const OwnerPropertiesPage: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([
    {
      id: 'prop-1',
      name: 'Royal Living PG - Main Building',
      address: 'Plot 42, 5th Cross, Koramangala 4th Block, Bengaluru',
      rooms: [
        { room_number: '101', floor: 1, sharing_type: '2-Sharing AC', rent_per_bed: 9500, total_beds: 2, occupied_beds: 2 },
        { room_number: '102', floor: 1, sharing_type: '2-Sharing AC', rent_per_bed: 9500, total_beds: 2, occupied_beds: 1 },
        { room_number: '201', floor: 2, sharing_type: '3-Sharing Non-AC', rent_per_bed: 7500, total_beds: 3, occupied_beds: 3 },
        { room_number: '202', floor: 2, sharing_type: '3-Sharing Non-AC', rent_per_bed: 7500, total_beds: 3, occupied_beds: 2 },
        { room_number: '301', floor: 3, sharing_type: '1-Sharing Premium', rent_per_bed: 14000, total_beds: 1, occupied_beds: 1 },
      ],
    },
  ]);

  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newSharing, setNewSharing] = useState('2-Sharing AC');
  const [newRent, setNewRent] = useState(9000);
  const [newBeds, setNewBeds] = useState(2);

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNumber) return;

    setProperties((prev) =>
      prev.map((p) => ({
        ...p,
        rooms: [
          ...p.rooms,
          {
            room_number: newRoomNumber,
            floor: 1,
            sharing_type: newSharing,
            rent_per_bed: newRent,
            total_beds: newBeds,
            occupied_beds: 0,
          },
        ],
      }))
    );

    setNewRoomNumber('');
    setShowAddRoom(false);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            <span>Properties, Rooms & Beds</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure rooms, sharing capacity, pricing, and live bed occupancy.
          </p>
        </div>

        <button
          onClick={() => setShowAddRoom(true)}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-2 shadow-md shadow-blue-500/20"
        >
          <Plus size={16} />
          <span>Add New Room</span>
        </button>
      </div>

      {properties.map((prop) => (
        <div key={prop.id} className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-black text-slate-900">{prop.name}</h2>
            <p className="text-xs text-slate-500">{prop.address}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {prop.rooms.map((rm, idx) => {
              const isFull = rm.occupied_beds >= rm.total_beds;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-blue-300 transition shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold text-slate-900">
                      Room {rm.room_number}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isFull
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {isFull ? 'Full' : `${rm.total_beds - rm.occupied_beds} Bed Available`}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Type:</span>
                      <span className="font-semibold">{rm.sharing_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rent/Bed:</span>
                      <span className="font-bold text-slate-900">{formatCurrency(rm.rent_per_bed)}/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Occupancy:</span>
                      <span className="font-semibold text-blue-600">
                        {rm.occupied_beds} / {rm.total_beds} beds
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Add Room Modal */}
      {showAddRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h3 className="text-base font-extrabold text-slate-900 mb-3">Add Room to Property</h3>
            <form onSubmit={handleAddRoom} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number</label>
                <input
                  type="text"
                  required
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  placeholder="e.g. 203"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sharing Type</label>
                <select
                  value={newSharing}
                  onChange={(e) => setNewSharing(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
                >
                  <option value="1-Sharing Premium">1-Sharing Premium (Single)</option>
                  <option value="2-Sharing AC">2-Sharing AC</option>
                  <option value="2-Sharing Non-AC">2-Sharing Non-AC</option>
                  <option value="3-Sharing AC">3-Sharing AC</option>
                  <option value="3-Sharing Non-AC">3-Sharing Non-AC</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Beds</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={newBeds}
                    onChange={(e) => setNewBeds(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rent per Bed (₹)</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={newRent}
                    onChange={(e) => setNewRent(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddRoom(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
                >
                  Save Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
