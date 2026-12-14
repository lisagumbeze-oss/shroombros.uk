import React, { useEffect, useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  probeGovernanceEndpointAccess,
  testGovernanceWriteFailClosed,
  type GovernanceAccessProbeResult,
} from '../services/catalogueClient';

const WORKFLOW_STATES = [
  {
    state: 'PENDING_REVIEW',
    summary: 'Default intake state for every staged or edited product; hidden from public APIs.',
  },
  {
    state: 'UNDER_REVIEW',
    summary: 'Assigned to an authorised human compliance reviewer for UK legal & labelling checks.',
  },
  {
    state: 'APPROVED',
    summary: 'Manually approved by a human reviewer; still unpublished until catalogue release.',
  },
  {
    state: 'PUBLISHED',
    summary: 'Visible on public storefront projections; material compliance edits reset to PENDING_REVIEW.',
  },
] as const;

const HOLDING_AND_TERMINAL_STATES = [
  'NEEDS_MORE_INFORMATION',
  'SUSPENDED',
  'REJECTED',
] as const;

const RBAC_ROLES = [
  {
    role: 'OWNER_ADMIN',
    permissions: 'Full system governance oversight, staff role assignment, and audit inspection.',
  },
  {
    role: 'COMPLIANCE_REVIEWER',
    permissions: 'May review, request clarification, approve, reject, or suspend product records.',
  },
  {
    role: 'CATALOGUE_MANAGER',
    permissions: 'May stage imports and publish already-APPROVED products; cannot self-approve.',
  },
  {
    role: 'CUSTOMER',
    permissions: 'Public storefront browsing and personal account scope only; zero governance access.',
  },
] as const;

export function GovernancePage() {
  const [readProbe, setReadProbe] = useState<GovernanceAccessProbeResult | null>(null);
  const [writeProbe, setWriteProbe] = useState<GovernanceAccessProbeResult | null>(null);
  const [probingWrite, setProbingWrite] = useState(false);

  useEffect(() => {
    let active = true;
    probeGovernanceEndpointAccess()
      .then((res) => {
        if (active) setReadProbe(res);
      })
      .catch(() => {
        if (active) {
          setReadProbe({
            httpStatus: 0,
            failClosedProtected: false,
            message: 'Unable to reach governance endpoint.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTestWriteFailClosed = async () => {
    setProbingWrite(true);
    try {
      const res = await testGovernanceWriteFailClosed();
      setWriteProbe(res);
    } finally {
      setProbingWrite(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-charcoal/10 pb-8">
        <p className="text-xs font-medium tracking-wider text-forest uppercase">
          Catalogue Governance & Security Architecture
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
          Fail-Closed Review Workflow & RBAC Readiness
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Private staging imports, internal reviewer records, and audit logs are strictly isolated
          from public storefront visitors. Governance endpoints fail closed on the server until
          a Better Auth staff session is verified against server-side Neon PostgreSQL RBAC roles.
        </p>
      </div>

      {/* Live Fail-Closed Verification Panel */}
      <section aria-labelledby="fail-closed-heading" className="mt-8 rounded-xl border border-charcoal/15 bg-paper p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
            <div>
              <h2 id="fail-closed-heading" className="font-display text-lg font-medium text-charcoal">
                Server-Side Fail-Closed Guard Status
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                Unauthenticated requests to{' '}
                <code className="font-mono text-charcoal">GET /api/governance/staging</code> and{' '}
                <code className="font-mono text-charcoal">POST /api/governance/staging/validate</code>{' '}
                are rejected by the Express RBAC middleware.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestWriteFailClosed}
            disabled={probingWrite}
            className="min-h-[44px] shrink-0 rounded-md border border-charcoal/20 bg-cream px-4 text-xs font-semibold text-charcoal transition-colors hover:border-forest hover:bg-cream-surface disabled:opacity-60"
          >
            {probingWrite ? 'Checking...' : 'Verify Fail-Closed Write Guard'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-charcoal/10 bg-cream p-4 text-xs">
            <p className="font-semibold text-charcoal">GET /api/governance/staging (Anonymous)</p>
            {readProbe ? (
              <p className="mt-1.5 leading-relaxed text-charcoal-muted">
                <span className="font-mono font-semibold text-forest tabular-nums">
                  HTTP {readProbe.httpStatus}
                </span>{' '}
                · {readProbe.message}
              </p>
            ) : (
              <p className="mt-1.5 text-charcoal-muted">Probing endpoint...</p>
            )}
          </div>

          <div className="rounded-lg border border-charcoal/10 bg-cream p-4 text-xs">
            <p className="font-semibold text-charcoal">
              POST /api/governance/staging/validate (Anonymous)
            </p>
            {writeProbe ? (
              <p className="mt-1.5 leading-relaxed text-charcoal-muted">
                <span className="font-mono font-semibold text-forest tabular-nums">
                  HTTP {writeProbe.httpStatus}
                </span>{' '}
                · {writeProbe.message}
              </p>
            ) : (
              <p className="mt-1.5 text-charcoal-muted">
                Click &ldquo;Verify Fail-Closed Write Guard&rdquo; to confirm anonymous staging
                submissions return HTTP 401.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* State-Transition Model */}
      <section aria-labelledby="workflow-heading" className="mt-12">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
          <h2 id="workflow-heading" className="font-display text-2xl font-medium text-charcoal">
            Documented Product State-Transition Model
          </h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-charcoal-muted">
          Automated AI legal approval is prohibited. Editing material compliance fields on an
          approved or published product automatically resets the item to{' '}
          <code className="font-mono text-xs text-charcoal">PENDING_REVIEW</code> and records an
          immutable audit event.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STATES.map((step, index) => (
            <div key={step.state} className="rounded-xl border border-charcoal/10 bg-paper p-5">
              <p className="font-mono text-xs text-charcoal-muted tabular-nums">0{index + 1}</p>
              <h3 className="mt-1.5 font-mono text-sm font-semibold text-forest">{step.state}</h3>
              <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{step.summary}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-charcoal/10 bg-cream-surface p-4 text-xs text-charcoal-muted">
          <span className="font-semibold text-charcoal">Alternative Terminal & Holding States:</span>{' '}
          <span className="font-mono">{HOLDING_AND_TERMINAL_STATES.join(' · ')}</span>
        </div>
      </section>

      {/* RBAC Matrix */}
      <section aria-labelledby="rbac-heading" className="mt-12">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-forest" aria-hidden="true" />
          <h2 id="rbac-heading" className="font-display text-2xl font-medium text-charcoal">
            Server-Enforced Role Architecture (Better Auth &amp; Neon RBAC)
          </h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-charcoal-muted">
          Roles are never accepted from browser headers or request bodies. The Express server
          verifies Better Auth session cookies and resolves trusted staff roles directly from the
          Neon PostgreSQL <code className="font-mono text-xs text-charcoal">staff_roles</code> table.
        </p>

        <div className="mt-6 overflow-x-auto rounded-xl border border-charcoal/10 bg-paper">
          <table className="min-w-full divide-y divide-charcoal/10 text-left text-sm">
            <thead className="bg-cream text-xs font-semibold text-charcoal-muted">
              <tr>
                <th className="px-4 py-3.5">Role Identifier</th>
                <th className="px-4 py-3.5">Server-Side Scope</th>
                <th className="px-4 py-3.5">Audit Requirement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10 text-xs sm:text-sm">
              {RBAC_ROLES.map((item) => (
                <tr key={item.role}>
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-forest">
                    {item.role}
                  </td>
                  <td className="min-w-[240px] px-4 py-3.5 text-charcoal-muted">
                    {item.permissions}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-charcoal-muted">
                    Actor UID, Role, Timestamp, Product ID, Reason
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
