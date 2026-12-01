import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService, AdminUserRecord } from '../../services/admin.service';
import { formatCurrency, formatDate } from '../../lib/utils';
import {
  Building2,
  Users,
  IndianRupee,
  Clock,
  Check,
  XCircle,
  Ban,
  RotateCcw,
  Trash2,
  Phone,
  CheckCircle,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const allUsers = await adminService.getAllUsers();
      setUsers(allUsers || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleApprove = async (owner: AdminUserRecord) => {
    setActionLoading(owner.id);
    try {
      await adminService.approveOwner(owner.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === owner.id ? { ...u, status: 'active' } : u))
      );
      showToast(`Approved "${owner.orgName || owner.full_name}"! Owner can now access their dashboard.`);
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (owner: AdminUserRecord) => {
    if (!confirm(`Reject PG request for "${owner.orgName || owner.full_name}"?`)) return;
    setActionLoading(owner.id);
    try {
      await adminService.rejectOwner(owner.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === owner.id ? { ...u, status: 'rejected' } : u))
      );
      showToast(`Rejected "${owner.orgName || owner.full_name}".`);
    } catch (err: any) {
      alert(err.message || 'Rejection failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspend = async (owner: AdminUserRecord) => {
    if (
      !confirm(
        `Suspend PG "${owner.orgName || owner.full_name}"?\n\nThe PG owner will be immediately blocked from logging in until you reactivate them.`
      )
    )
      return;
    setActionLoading(owner.id);
    try {
      await adminService.suspendOwner(owner.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === owner.id ? { ...u, status: 'suspended' } : u))
      );
      showToast(`PG "${owner.orgName || owner.full_name}" has been SUSPENDED.`);
    } catch (err: any) {
      alert(err.message || 'Suspend failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReactivate = async (owner: AdminUserRecord) => {
    setActionLoading(owner.id);
    try {
      await adminService.reactivateOwner(owner.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === owner.id ? { ...u, status: 'active' } : u))
      );
      showToast(`PG "${owner.orgName || owner.full_name}" has been REACTIVATED.`);
    } catch (err: any) {
      alert(err.message || 'Reactivation failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleHardDelete = async (user: AdminUserRecord) => {
    const label = user.orgName || user.full_name;
    if (
      !confirm(
        `PERMANENT HARD DELETE:\n\nErase "${label}" (+91 ${user.phone}) permanently? Zero data will remain in database storage.`
      )
    )
      return;
    setActionLoading(user.id);
    try {
      await adminService.hardDeleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id && u.phone !== user.phone));
      showToast(`Hard-deleted "${label}" permanently.`);
    } catch (err: any) {
      alert(err.message || 'Delete failed');
    } finally {
      setActionLoading(null);
    }
  };

  const owners = users.filter((u) => u.role === 'owner');
  const residents = users.filter((u) => u.role === 'tenant');
  const pendingOwners = owners.filter((o) => o.status === 'pending_approval');
  const activeOwners = owners.filter((o) => o.status === 'active');
  const suspendedOwners = owners.filter((o) => o.status === 'suspended');
  const managedPGs = owners.filter((o) => o.status === 'active' || o.status === 'suspended');
  const mrr = activeOwners.length * 4999;

  const statCards = [
    {
      title: 'Pending PG Requests',
      value: pendingOwners.length,
      icon: Clock,
      color:
        pendingOwners.length > 0
          ? 'text-amber-700 bg-amber-100'
          : 'text-slate-600 bg-slate-100',
      border: pendingOwners.length > 0 ? 'border-amber-300' : 'border-slate-200/80',
    },
    {
      title: 'Active PG Businesses',
      value: activeOwners.length,
      icon: Building2,
      color: 'text-emerald-600 bg-emerald-50',
      border: 'border-slate-200/80',
    },
    {
      title: 'Suspended PGs',
      value: suspendedOwners.length,
      icon: Ban,
      color:
        suspendedOwners.length > 0
          ? 'text-rose-600 bg-rose-100'
          : 'text-slate-500 bg-slate-100',
      border: suspendedOwners.length > 0 ? 'border-rose-200' : 'border-slate-200/80',
    },
    {
      title: 'Total Residents',
      value: residents.length,
      icon: Users,
      color: 'text-indigo-600 bg-indigo-50',
      border: 'border-slate-200/80',
    },
    {
      title: 'Est. Monthly Revenue',
      value: formatCurrency(mrr),
      icon: IndianRupee,
      color: 'text-blue-600 bg-blue-50',
      border: 'border-slate-200/80',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
            Super Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Approve pending PG registrations, suspend or reactivate PGs, and monitor all residents in real time.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-xs transition disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`bg-white p-4 rounded-2xl border ${card.border} shadow-xs flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-500 truncate">{card.title}</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">{card.value}</p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}
              >
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── 1. PENDING PG APPROVAL REQUESTS ─── */}
      <div className="bg-white rounded-3xl border border-amber-200 shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-amber-100 bg-amber-50/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock size={16} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-amber-950">
                Pending PG Requests ({pendingOwners.length})
              </h2>
              <p className="text-[11px] text-amber-700">
                New PG owners awaiting your approval to unlock their dashboard
              </p>
            </div>
          </div>
          <Link
            to="/admin/owners"
            className="text-xs font-bold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 shrink-0"
          >
            <span className="hidden sm:inline">View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading pending requests...</div>
        ) : pendingOwners.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            ✓ No pending PG sign-up requests right now.
          </div>
        ) : (
          <div className="divide-y divide-amber-100">
            {pendingOwners.map((owner) => (
              <div
                key={owner.id}
                className="p-4 md:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 hover:bg-amber-50/20 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      {owner.orgName || 'Unnamed PG'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                      Pending Approval
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold text-slate-800">Owner: {owner.full_name}</span>
                    <span className="flex items-center gap-1 font-mono text-slate-700">
                      <Phone size={12} className="text-slate-400" />
                      +91 {owner.phone}
                    </span>
                    <span className="text-slate-400">{formatDate(owner.created_at)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end shrink-0">
                  <button
                    onClick={() => handleApprove(owner)}
                    disabled={actionLoading === owner.id}
                    className="flex-1 md:flex-none px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Check size={14} />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleReject(owner)}
                    disabled={actionLoading === owner.id}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-amber-700 hover:bg-amber-50 font-bold text-xs transition flex items-center gap-1 disabled:opacity-50"
                  >
                    <XCircle size={14} />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => handleHardDelete(owner)}
                    disabled={actionLoading === owner.id}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 border border-rose-200 transition disabled:opacity-50"
                    title="Hard Delete Request"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── 2. ACTIVE & SUSPENDED PG BUSINESSES (SUSPEND / REACTIVATE / DELETE) ─── */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Building2 size={16} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Registered PG Businesses ({managedPGs.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Suspend any PG to immediately block access, reactivate it, or hard-delete permanently
              </p>
            </div>
          </div>
          <Link
            to="/admin/owners"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0"
          >
            <span className="hidden sm:inline">Manage All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading PGs...</div>
        ) : managedPGs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No active or suspended PG businesses yet. Approve a pending PG request above to get started.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {managedPGs.map((pg) => {
              const isSuspended = pg.status === 'suspended';
              return (
                <div
                  key={pg.id}
                  className={`p-4 md:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 transition ${
                    isSuspended ? 'bg-rose-50/30' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 ${
                        isSuspended
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {(pg.orgName || 'P')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 truncate">
                          {pg.orgName || 'Unnamed PG'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            isSuspended
                              ? 'bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        <span className="font-semibold text-slate-700">{pg.full_name}</span>
                        <span className="font-mono">+91 {pg.phone}</span>
                        <span className="text-[11px] text-slate-400">
                          Code: {pg.propertyId || `prop-${pg.phone}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0">
                    {isSuspended ? (
                      <button
                        onClick={() => handleReactivate(pg)}
                        disabled={actionLoading === pg.id}
                        className="flex-1 md:flex-none px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <RotateCcw size={14} />
                        <span>Reactivate PG</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSuspend(pg)}
                        disabled={actionLoading === pg.id}
                        className="flex-1 md:flex-none px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <Ban size={14} />
                        <span>Suspend PG</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleHardDelete(pg)}
                      disabled={actionLoading === pg.id}
                      className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition flex items-center gap-1.5 disabled:opacity-50"
                      title="Permanent Hard Delete"
                    >
                      <Trash2 size={14} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── 3. RECENT RESIDENTS SUMMARY ─── */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Users size={16} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Registered Residents ({residents.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Residents signed up across all PGs via Wall QR codes
              </p>
            </div>
          </div>
          <Link
            to="/admin/users"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 shrink-0"
          >
            <span>All Users</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {residents.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            No residents registered yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {residents.slice(0, 5).map((res) => (
              <div
                key={res.id}
                className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{res.full_name}</p>
                  <p className="text-[11px] text-slate-500 font-mono">+91 {res.phone}</p>
                </div>
                <button
                  onClick={() => handleHardDelete(res)}
                  disabled={actionLoading === res.id}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                  title="Hard Delete Resident"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform Security Banner */}
      <div className="bg-slate-900 text-slate-200 rounded-2xl p-4 md:p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <strong className="text-white">Super Admin Governance:</strong> Suspending a PG blocks owner login immediately while preserving their record for reactivation. Using <strong>Delete</strong> performs a permanent hard delete with zero database storage retained.
        </div>
      </div>
    </div>
  );
};
