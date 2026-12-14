import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import {
  fetchAuthStatus,
  signInWithEmail,
  signOutSession,
  signUpWithEmail,
  type AuthStatusResponse,
} from '../../services/authClient';

interface AccountPlaceholderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AccountPlaceholderModal({ isOpen, onClose }: AccountPlaceholderModalProps) {
  const { navigate } = useRouter();
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchAuthStatus().then((res) => {
      if (active) setStatus(res);
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConfigured = Boolean(status?.configured);
  const session = status?.session ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const result =
        mode === 'signin'
          ? await signInWithEmail({ email, password })
          : await signUpWithEmail({ name, email, password });

      setFeedback({ ok: result.ok, text: result.message });
      if (result.ok) {
        const refreshed = await fetchAuthStatus();
        setStatus(refreshed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    try {
      await signOutSession();
      const refreshed = await fetchAuthStatus();
      setStatus(refreshed);
      setFeedback({ ok: true, text: 'Signed out.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-charcoal/15 bg-paper p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2
              id="account-modal-title"
              className="font-display text-xl font-semibold text-charcoal"
            >
              Account &amp; RBAC Session
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-4 space-y-2 rounded-lg border border-charcoal/10 bg-cream p-4 text-xs">
          <div className="flex justify-between gap-4">
            <dt className="text-charcoal-muted">Auth Provider</dt>
            <dd className="font-mono font-medium text-charcoal">Better Auth (Neon PostgreSQL)</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-charcoal-muted">Provider Status</dt>
            <dd className="font-mono font-medium text-charcoal">
              {status === null ? 'Checking...' : isConfigured ? 'Active' : 'Unconfigured'}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-charcoal-muted">Current Session Role</dt>
            <dd className="font-mono font-medium text-charcoal">
              {session ? session.role : 'GUEST'}
            </dd>
          </div>
        </dl>

        {!isConfigured && status !== null && (
          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
            Better Auth is integrated with Drizzle ORM and Neon PostgreSQL, and fails closed until{' '}
            <code className="font-mono text-xs text-charcoal">DATABASE_URL</code> and{' '}
            <code className="font-mono text-xs text-charcoal">BETTER_AUTH_SECRET</code> are
            configured on the server.
          </p>
        )}

        {isConfigured && session && (
          <div className="mt-5 space-y-3">
            <div className="rounded-lg border border-forest/20 bg-forest/5 p-4 text-xs">
              <p className="font-medium text-charcoal">{session.name}</p>
              <p className="mt-0.5 text-charcoal-muted">{session.email}</p>
            </div>
            {(session.role === 'OWNER_ADMIN' ||
              session.role === 'COMPLIANCE_REVIEWER' ||
              session.role === 'CATALOGUE_MANAGER') && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/admin');
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={submitting}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-charcoal/20 px-4 text-sm font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        )}

        {isConfigured && !session && (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div className="flex gap-2 border-b border-charcoal/10 pb-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`rounded px-3 py-1.5 ${
                  mode === 'signin' ? 'bg-forest text-cream' : 'text-charcoal-muted hover:text-charcoal'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setFeedback(null);
                }}
                className={`rounded px-3 py-1.5 ${
                  mode === 'signup' ? 'bg-forest text-cream' : 'text-charcoal-muted hover:text-charcoal'
                }`}
              >
                Create Customer Account
              </button>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-charcoal" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-charcoal" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>

            {feedback && (
              <p
                className={`text-xs ${feedback.ok ? 'text-forest' : 'text-red-700'}`}
                role="status"
              >
                {feedback.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] w-full rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
            >
              {submitting
                ? 'Submitting...'
                : mode === 'signin'
                  ? 'Sign In'
                  : 'Register Customer Account'}
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('/governance');
            }}
            className="rounded-md border border-charcoal/20 px-4 py-2 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            View Governance
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-forest px-4 py-2 text-sm font-medium text-cream hover:bg-forest-deep"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
