import React, { useEffect, useState } from 'react';
import { adminService, AdminUserRecord } from '../../services/admin.service';
import { formatDate } from '../../lib/utils';
import {
  Users,
  Search,
  Trash2,
  Phone,
  Building2,
  GraduationCap,
  CheckCircle,
  RefreshCw,
  ShieldAlert,
  Check,
  Ban,
  RotateCcw,
} from 'lucide-react';

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'owner' | 'tenant'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await adminService.getAllUsers();
      setUsers(data || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleHardDelete = async (user: AdminUserRecord) => {
    const label = user.orgName ? `${user.full_name} (${user.orgName})` : user.full_name;
    const confirmed = confirm(
      `PERMANENT HARD DELETE:\n\nAre you sure you want to permanently erase "${label}" (+91 ${user.phone})?\n\nThis will permanently delete the user account and all associated records with NO database storage left behind.`
    );
    if (!confirmed) return;

    setActionLoading(user.id);
    try {
      await adminService.hardDeleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id && u.phone !== user.phone));
      setToast(`Hard-deleted "${label}" permanently. Zero data retained.`);
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      alert(err.message || 'Hard delete failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleApproveOwner = async (user: AdminUserRecord) => {
    setActionLoading(user.id);
    try {
      await adminService.approveOwner(user.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: 'active' } : u))
      );
      setToast(`Approved PG Owner "${user.orgName || user.full_name}".`);
      setTimeout(() => setToast(''), 3500);
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspendOwner = async (user: AdminUserRecord) => {
    if (!confirm(`Suspend PG "${user.orgName || user.full_name}"? Owner login will be blocked.`)) return;
    setActionLoading(user.id);
    try {
      await adminService.suspendOwner(user.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: 'suspended' } : u))
      );
      setToast(`Suspended PG "${user.orgName || user.full_name}".`);
      setTimeout(() => setToast(''), 3500);
    } catch (err: any) {
      alert(err.message || 'Suspend failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReactivateOwner = async (user: AdminUserRecord) => {
    setActionLoading(user.id);
    try {
      await adminService.reactivateOwner(user.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: 'active' } : u))
      );
      setToast(`Reactivated PG "${user.orgName || user.full_name}".`);
      setTimeout(() => setToast(''), 3500);
    } catch (err: any) {
      alert(err.message || 'Reactivation failed');
    } finally {
      setActionLoading(null);
    }
  };

  const ownerCount = users.filter((u) => u.role === 'owner').length;
  const studentCount = users.filter((u) => u.role === 'tenant').length;

  const filtered = users.filter((u) => {
    if (roleFilter === 'owner' && u.role !== 'owner') return false;
    if (roleFilter === 'tenant' && u.role !== 'tenant') return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.phone || '').includes(q) ||
      (u.orgName || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>All Platform Users</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            View every registered PG Owner & Resident. Deleting a user performs a permanent hard delete (no database storage retained).
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-xs transition disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Role Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <button
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              roleFilter === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All ({users.length})
          </button>
          <button
            onClick={() => setRoleFilter('owner')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
              roleFilter === 'owner'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 size={13} />
            <span>PG Owners ({ownerCount})</span>
          </button>
          <button
            onClick={() => setRoleFilter('tenant')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
              roleFilter === 'tenant'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <GraduationCap size={13} />
            <span>Residents ({studentCount})</span>
          </button>
        </div>

        <div className="flex-1 bg-white rounded-2xl px-3.5 py-2 border border-slate-200/80 shadow-xs flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, mobile, or PG name..."
            className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
          />
        </div>
      </div>

      {/* Hard Delete Notice */}
      <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200/80 text-rose-800 text-[11px] font-medium flex items-center gap-2">
        <ShieldAlert size={15} className="text-rose-600 shrink-0" />
        <span>
          <strong>Hard Delete Mode Active:</strong> Deleting any user immediately purges their account, property, and check-ins from both server memory and database storage.
        </span>
      </div>

      {/* Users List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-xs text-slate-500">
          Loading registered users...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-1.5">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No users found</p>
          <p className="text-xs text-slate-400">
            {users.length === 0
              ? 'No PG owners or residents have signed up yet.'
              : 'Try clearing your search or changing the role filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <div className="md:hidden space-y-3">
            {filtered.map((user) => {
              const isOwner = user.role === 'owner';
              return (
                <div
                  key={user.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                          isOwner
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {(user.full_name || 'U')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {user.full_name}
                        </p>
                        <p className="text-xs text-slate-500 font-mono flex items-center gap-1">
                          <Phone size={11} className="text-slate-400" />
                          +91 {user.phone}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 border ${
                        isOwner
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      {isOwner ? 'PG Owner' : 'Resident'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <div>
                      {user.orgName && (
                        <span className="font-semibold text-slate-700 block">
                          PG: {user.orgName}
                        </span>
                      )}
                      <span>Joined: {formatDate(user.created_at)}</span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        user.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : user.status === 'pending_approval'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {user.status === 'pending_approval' ? 'Pending' : user.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {isOwner && user.status === 'pending_approval' && (
                      <button
                        onClick={() => handleApproveOwner(user)}
                        disabled={actionLoading === user.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        <Check size={14} />
                        <span>Approve</span>
                      </button>
                    )}
                    {isOwner && user.status === 'active' && (
                      <button
                        onClick={() => handleSuspendOwner(user)}
                        disabled={actionLoading === user.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        <Ban size={14} />
                        <span>Suspend</span>
                      </button>
                    )}
                    {isOwner && user.status === 'suspended' && (
                      <button
                        onClick={() => handleReactivateOwner(user)}
                        disabled={actionLoading === user.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                      >
                        <RotateCcw size={14} />
                        <span>Reactivate</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleHardDelete(user)}
                      disabled={actionLoading === user.id}
                      className="flex-1 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>{actionLoading === user.id ? 'Deleting...' : 'Hard Delete'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">User</th>
                    <th className="py-3.5 px-6">Mobile</th>
                    <th className="py-3.5 px-6">Role</th>
                    <th className="py-3.5 px-6">PG / Property</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Joined</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((user) => {
                    const isOwner = user.role === 'owner';
                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-4 px-6 font-bold text-slate-900">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full font-black flex items-center justify-center text-xs ${
                                isOwner
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {(user.full_name || 'U')[0].toUpperCase()}
                            </div>
                            <span>{user.full_name}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-mono text-slate-700">+91 {user.phone}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              isOwner
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {isOwner ? 'PG Owner' : 'Resident'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-600">
                          {user.orgName || user.propertyId || '—'}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              user.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : user.status === 'pending_approval'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {user.status === 'pending_approval' ? 'Pending' : user.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-500">
                          {formatDate(user.created_at)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            {isOwner && user.status === 'pending_approval' && (
                              <button
                                onClick={() => handleApproveOwner(user)}
                                disabled={actionLoading === user.id}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <Check size={13} />
                                <span>Approve</span>
                              </button>
                            )}
                            {isOwner && user.status === 'active' && (
                              <button
                                onClick={() => handleSuspendOwner(user)}
                                disabled={actionLoading === user.id}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <Ban size={13} />
                                <span>Suspend</span>
                              </button>
                            )}
                            {isOwner && user.status === 'suspended' && (
                              <button
                                onClick={() => handleReactivateOwner(user)}
                                disabled={actionLoading === user.id}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <RotateCcw size={13} />
                                <span>Reactivate</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleHardDelete(user)}
                              disabled={actionLoading === user.id}
                              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition disabled:opacity-50"
                              title="Permanent Hard Delete"
                            >
                              <Trash2 size={13} />
                              <span>{actionLoading === user.id ? 'Deleting...' : 'Hard Delete'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
