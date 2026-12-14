import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, UserCog, UserPlus, X } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp } from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  assignStaffRoleRequest,
  fetchAdminStaff,
  provisionStaffRequest,
  type AdminPrincipal,
  type AdminStaffMember,
} from '../../../services/adminClient';
import type { UserRole } from '../../../shared/types';

export function AdminStaffView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const [staff, setStaff] = useState<AdminStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProvision, setShowProvision] = useState(false);
  const [roleTarget, setRoleTarget] = useState<AdminStaffMember | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminStaff();
      setStaff(res.staff);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && staff.length === 0) {
    return <AdminLoadingState label="Loading staff and RBAC directory..." />;
  }

  if (error && staff.length === 0) {
    return <AdminErrorState message={error} onRetry={load} />;
  }

  const activeOwnerCount = staff.filter(
    (s) => s.role === 'OWNER_ADMIN' && s.active
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="flex items-center gap-2 text-xs text-charcoal-muted">
          <ShieldCheck className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
          <span>
            Active OWNER_ADMIN count:{' '}
            <strong className="font-mono text-charcoal">{activeOwnerCount}</strong> · The system
            blocks revoking or deactivating the sole active OWNER_ADMIN.
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowProvision(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Provision Staff Account
        </button>
      </div>

      {staff.length === 0 ? (
        <AdminEmptyState
          title="No accounts found"
          description="Provision staff accounts or assign RBAC roles to registered Better Auth users."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Access</th>
                  <th className="px-4 py-3">Verified</th>
                  <th className="px-4 py-3">Activity</th>
                  <th className="px-4 py-3">Last Action</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {staff.map((member) => (
                  <tr key={member.userId} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal">
                        {member.name}
                        {member.email.toLowerCase() === principal.email.toLowerCase() && (
                          <span className="ml-2 font-mono text-[11px] text-forest">(You)</span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-charcoal-muted">{member.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-charcoal">
                      {member.role}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                          member.active
                            ? 'border-forest/30 bg-forest/10 text-forest-deep'
                            : 'border-red-800/30 bg-red-50 text-red-900'
                        }`}
                      >
                        {member.active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted">
                      {member.emailVerified ? 'Verified' : 'Pending'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal tabular-nums">
                      {member.actionCount} events
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(member.lastActivityAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setRoleTarget(member)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal whitespace-nowrap hover:bg-cream-surface"
                      >
                        <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                        Update Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showProvision && (
        <ProvisionStaffModal
          onClose={() => setShowProvision(false)}
          onProvisioned={async (email, emailStatus) => {
            setShowProvision(false);
            notify({
              tone: 'success',
              title: 'Staff account provisioned',
              detail: `${email} assigned role (notification: ${emailStatus ?? 'queued'}).`,
            });
            await load();
          }}
        />
      )}

      {roleTarget && (
        <UpdateRoleModal
          member={roleTarget}
          onClose={() => setRoleTarget(null)}
          onUpdated={async (email, emailStatus) => {
            setRoleTarget(null);
            notify({
              tone: 'success',
              title: 'Staff role updated',
              detail: `${email} RBAC status updated (notification: ${emailStatus ?? 'recorded'}).`,
            });
            await load();
          }}
        />
      )}
    </div>
  );
}

function ProvisionStaffModal({
  onClose,
  onProvisioned,
}: {
  onClose: () => void;
  onProvisioned: (email: string, emailStatus?: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('CATALOGUE_MANAGER');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await provisionStaffRequest({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        reason: reason.trim(),
      });
      onProvisioned(email.trim().toLowerCase(), res.emailNotificationStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to provision staff user.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 pb-3">
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Provision Staff Account
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          {error && (
            <p className="rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="stf-name">
              Full Name *
            </label>
            <input
              id="stf-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="stf-email">
              Staff Email *
            </label>
            <input
              id="stf-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="stf-role">
              Assigned RBAC Role *
            </label>
            <select
              id="stf-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            >
              <option value="CATALOGUE_MANAGER">CATALOGUE_MANAGER</option>
              <option value="COMPLIANCE_REVIEWER">COMPLIANCE_REVIEWER</option>
              <option value="OWNER_ADMIN">OWNER_ADMIN</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="stf-reason">
              Provisioning Audit Reason (Min 8 chars) *
            </label>
            <textarea
              id="stf-reason"
              rows={2}
              required
              minLength={8}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Onboarding UK compliance officer for Q2 product reviews."
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {saving ? 'Provisioning...' : 'Provision & Notify'}
          </button>
        </div>
      </form>
    </div>
  );
}

function UpdateRoleModal({
  member,
  onClose,
  onUpdated,
}: {
  member: AdminStaffMember;
  onClose: () => void;
  onUpdated: (email: string, emailStatus?: string) => void;
}) {
  const [role, setRole] = useState<UserRole>(member.role);
  const [active, setActive] = useState<boolean>(member.active);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await assignStaffRoleRequest({
        email: member.email,
        role,
        active,
        reason: reason.trim() || undefined,
      });
      onUpdated(member.email, res.emailNotificationStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff role.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Manage Access: {member.name}
            </h2>
            <p className="font-mono text-xs text-charcoal-muted">{member.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          {error && (
            <p className="rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="upd-role">
              Role
            </label>
            <select
              id="upd-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            >
              <option value="OWNER_ADMIN">OWNER_ADMIN</option>
              <option value="COMPLIANCE_REVIEWER">COMPLIANCE_REVIEWER</option>
              <option value="CATALOGUE_MANAGER">CATALOGUE_MANAGER</option>
              <option value="CUSTOMER">CUSTOMER (Revoke Admin Access)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-forest"
            />
            Staff Access Active
          </label>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="upd-reason">
              Audit Reason
            </label>
            <textarea
              id="upd-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional justification logged to audit history"
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Save Role Assignment'}
          </button>
        </div>
      </form>
    </div>
  );
}
