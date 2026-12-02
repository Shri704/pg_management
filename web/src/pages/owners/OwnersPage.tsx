import React, { useEffect, useState } from 'react';
import { adminService, AdminOwnerRecord } from '../../services/admin.service';
import { useAppDialog } from '../../components/AppDialog';
import { formatDate } from '../../lib/utils';
import {
  Building2,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  ShieldCheck,
  AlertCircle,
  UserCheck,
  Check,
  Search,
  Trash2,
  Ban,
  RotateCcw,
} from 'lucide-react';

export const OwnersPage: React.FC = () => {
  const { showConfirm, showAlert } = useAppDialog();
  const [owners, setOwners] = useState<AdminOwnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const data = await adminService.getOwners();
      setOwners(data || []);
    } catch {
      // Handled in service fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwners();
  }, []);

  const handleApprove = async (id: string, name: string) => {
    setActionLoading(id);
    try {
      await adminService.approveOwner(id);
      setToast(`PG "${name}" has been APPROVED! The owner can now access their dashboard and generate QR posters.`);
      // Update local state
      setOwners((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: 'active' } : o))
      );
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      await showAlert({ title: 'Approval Failed', message: err.message || 'Approval failed', variant: 'danger' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string, name: string) => {
    const ok = await showConfirm({
      title: 'Reject PG Request?',
      message: `Reject PG "${name}"?`,
      confirmText: 'Reject',
      variant: 'warning',
    });
    if (!ok) return;
    setActionLoading(id);
    try {
      await adminService.rejectOwner(id);
      setToast(`PG "${name}" has been rejected.`);
      setOwners((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: 'rejected' } : o))
      );
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      await showAlert({ title: 'Rejection Failed', message: err.message || 'Rejection failed', variant: 'danger' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspend = async (id: string, name: string) => {
    const ok = await showConfirm({
      title: 'Suspend PG Business?',
      message: `Suspend "${name}"? The owner will be blocked from signing in until reactivated.`,
      confirmText: 'Suspend PG',
      variant: 'warning',
    });
    if (!ok) return;
    setActionLoading(id);
    try {
      await adminService.suspendOwner(id);
      setToast(`PG "${name}" has been suspended.`);
      setOwners((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: 'suspended' } : o))
      );
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      await showAlert({ title: 'Suspend Failed', message: err.message || 'Suspend failed', variant: 'danger' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReactivate = async (id: string, name: string) => {
    setActionLoading(id);
    try {
      await adminService.reactivateOwner(id);
      setToast(`PG "${name}" reactivated!`);
      setOwners((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: 'active' } : o))
      );
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      await showAlert({ title: 'Reactivation Failed', message: err.message || 'Reactivation failed', variant: 'danger' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await showConfirm({
      title: 'Permanent Hard Delete?',
      message: `Permanently erase PG "${name}"? Zero data will remain.`,
      confirmText: 'Hard Delete',
      variant: 'danger',
    });
    if (!ok) return;
    setActionLoading(id);
    try {
      await adminService.deleteOwner(id);
      setToast(`PG "${name}" permanently hard-deleted.`);
      setOwners((prev) => prev.filter((o) => o.id !== id));
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      await showAlert({ title: 'Delete Failed', message: err.message || 'Deletion failed', variant: 'danger' });
    } finally {
      setActionLoading(null);
    }
  };

  const pendingOwners = owners.filter((o) => o.status === 'pending_approval');
  const activeOrSuspendedOwners = owners.filter(
    (o) => o.status === 'active' || o.status === 'suspended'
  );

  return (
    <div className="space-y-5 max-w-7xl mx-auto animate-fade-up">
      {/* Header */}
      <h1 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
        <Building2 className="w-6 h-6 text-amber-400" />
        <span>PG Approvals</span>
      </h1>

      {toast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* ─── 1. PENDING APPROVALS SECTION ─── */}
      <div className="bg-white rounded-3xl border border-amber-200 shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-amber-100 bg-amber-50/50 flex items-center justify-between">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock size={17} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-amber-950 leading-snug">
                New PG Sign-Up Requests Awaiting Your Approval ({pendingOwners.length})
              </h2>
              <p className="text-[11px] text-amber-700 mt-0.5">
                These PG owners have signed up and cannot access their dashboard until you approve them.
              </p>
            </div>
          </div>
        </div>

        {pendingOwners.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            ✓ No pending PG registrations right now. All owners are up-to-date!
          </div>
        ) : (
          <div className="divide-y divide-amber-100">
            {pendingOwners.map((owner) => (
              <div key={owner.id} className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-amber-50/20 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      {owner.orgName || 'Unnamed PG'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                      Pending SuperAdmin Approval
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-slate-800">Owner: {owner.full_name}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono font-medium text-slate-700">
                      <Phone size={12} className="text-slate-400" />
                      +91 {owner.phone}
                    </span>
                    <span>•</span>
                    <span className="text-slate-400">Registered: {formatDate(owner.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  <button
                    onClick={() => handleDelete(owner.id, owner.orgName || owner.full_name)}
                    disabled={actionLoading === owner.id}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                    title="Delete Request"
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    onClick={() => handleReject(owner.id, owner.orgName || owner.full_name)}
                    disabled={actionLoading === owner.id}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 font-bold text-xs transition disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApprove(owner.id, owner.orgName || owner.full_name)}
                    disabled={actionLoading === owner.id}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm shadow-emerald-600/20 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Check size={15} />
                    <span>{actionLoading === owner.id ? 'Approving...' : 'Approve PG Business'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── 2. APPROVED & SUSPENDED PG OPERATORS ─── */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Verified & Suspended PG Businesses ({activeOrSuspendedOwners.length})
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Manage approved PG operators — suspend access, reactivate, or hard-delete
            </p>
          </div>
          <span className="self-start sm:self-center whitespace-nowrap shrink-0 text-[11px] text-emerald-700 font-bold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            ● Full Platform Control
          </span>
        </div>

        {activeOrSuspendedOwners.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No approved PG businesses yet. Approve a pending request above to activate a PG.
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {activeOrSuspendedOwners.map((owner) => {
                const isSuspended = owner.status === 'suspended';
                return (
                  <div
                    key={owner.id}
                    className={`p-4 space-y-3 ${isSuspended ? 'bg-rose-50/30' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl font-black flex items-center justify-center text-xs shrink-0 ${
                            isSuspended ? 'bg-rose-100 text-rose-700' : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {(owner.orgName || 'P')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 truncate">
                            {owner.orgName || 'Unnamed PG'}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {owner.full_name} • <span className="font-mono">+91 {owner.phone}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-bold px-2.5 py-0.5 rounded-full text-[10px] border ${
                          isSuspended
                            ? 'bg-rose-100 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">{owner.propertyId || `prop-${owner.phone}`}</span>
                      <span>Joined: {formatDate(owner.created_at)}</span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {isSuspended ? (
                        <button
                          onClick={() => handleReactivate(owner.id, owner.orgName || owner.full_name)}
                          disabled={actionLoading === owner.id}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                        >
                          <RotateCcw size={14} />
                          <span>Reactivate PG</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSuspend(owner.id, owner.orgName || owner.full_name)}
                          disabled={actionLoading === owner.id}
                          className="flex-1 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                        >
                          <Ban size={14} />
                          <span>Suspend PG</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(owner.id, owner.orgName || owner.full_name)}
                        disabled={actionLoading === owner.id}
                        className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                        title="Hard Delete PG"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">PG Brand Name</th>
                    <th className="py-3.5 px-6">Owner & Contact</th>
                    <th className="py-3.5 px-6">Property Code</th>
                    <th className="py-3.5 px-6">Joined</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {activeOrSuspendedOwners.map((owner) => {
                    const isSuspended = owner.status === 'suspended';
                    return (
                      <tr
                        key={owner.id}
                        className={`transition ${isSuspended ? 'bg-rose-50/30' : 'hover:bg-slate-50/70'}`}
                      >
                        <td className="py-4 px-6 font-bold text-slate-900 flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full font-black flex items-center justify-center text-xs ${
                              isSuspended ? 'bg-rose-100 text-rose-700' : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {(owner.orgName || 'P')[0]}
                          </div>
                          <span>{owner.orgName || 'Unnamed PG'}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-600">
                          <span className="font-semibold text-slate-900 block">{owner.full_name}</span>
                          <span className="text-[11px] text-slate-400 font-mono">+91 {owner.phone}</span>
                        </td>
                        <td className="py-4 px-6 font-mono text-slate-600 text-[11px]">
                          {owner.propertyId || `prop-${owner.phone}`}
                        </td>
                        <td className="py-4 px-6 text-slate-500">{formatDate(owner.created_at)}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] border ${
                              isSuspended
                                ? 'bg-rose-100 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            {isSuspended ? (
                              <button
                                onClick={() => handleReactivate(owner.id, owner.orgName || owner.full_name)}
                                disabled={actionLoading === owner.id}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <RotateCcw size={13} />
                                <span>Reactivate</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSuspend(owner.id, owner.orgName || owner.full_name)}
                                disabled={actionLoading === owner.id}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <Ban size={13} />
                                <span>Suspend</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(owner.id, owner.orgName || owner.full_name)}
                              disabled={actionLoading === owner.id}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                              title="Hard Delete PG"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
