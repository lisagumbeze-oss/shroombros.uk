import type { UserRole } from '../shared/types';

export interface AuthSessionUser {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: UserRole;
}

export interface AuthStatusResponse {
  provider: 'better-auth';
  configured: boolean;
  authenticated: boolean;
  session: AuthSessionUser | null;
  reasonIfDisabled?: string;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  try {
    const res = await fetch('/api/auth/status', { credentials: 'include' });
    if (!res.ok) {
      return {
        provider: 'better-auth',
        configured: false,
        authenticated: false,
        session: null,
        reasonIfDisabled: `Auth status check returned HTTP ${res.status}.`,
      };
    }
    return (await res.json()) as AuthStatusResponse;
  } catch {
    return {
      provider: 'better-auth',
      configured: false,
      authenticated: false,
      session: null,
      reasonIfDisabled: 'Unable to reach Better Auth status endpoint.',
    };
  }
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/sign-in/email', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
  if (!res.ok) {
    return {
      ok: false,
      message: body.message ?? body.error ?? `Sign-in failed (HTTP ${res.status}).`,
    };
  }
  return { ok: true, message: 'Signed in.' };
}

export async function signUpWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/sign-up/email', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
  if (!res.ok) {
    return {
      ok: false,
      message: body.message ?? body.error ?? `Registration failed (HTTP ${res.status}).`,
    };
  }
  return {
    ok: true,
    message: 'Account created. Please check your inbox to verify your email address before signing in.',
  };
}

export async function signOutSession(): Promise<void> {
  await fetch('/api/auth/sign-out', {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});
}
