import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../shared/types.ts';
import { getAuthReadinessStatus, resolveServerAuthSession } from './auth.ts';

/**
 * Role-Based Access Control (RBAC) & Better Auth Server Session Verification.
 *
 * SECURITY GUARANTEES:
 * 1. Never trusts roles supplied by the browser (headers, cookies, query params, or JSON bodies).
 * 2. Verifies Better Auth sessions on the server and resolves roles exclusively from Neon `staff_roles`.
 * 3. Fails closed (401 / 503) on all privileged routes when authentication is inactive or missing.
 */

export const ALL_USER_ROLES: ReadonlySet<UserRole> = new Set<UserRole>([
  'OWNER_ADMIN',
  'COMPLIANCE_REVIEWER',
  'CATALOGUE_MANAGER',
  'CUSTOMER',
]);

export interface VerifiedServerPrincipal {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  sessionVerifiedByServer: boolean;
}

export interface AuthenticatedRequest extends Request {
  principal?: VerifiedServerPrincipal;
}

export interface SessionResolverAdapter {
  isAuthActive(): boolean;
  resolvePrincipal(req: Request): Promise<VerifiedServerPrincipal | null>;
}

export const betterAuthSessionResolver: SessionResolverAdapter = {
  isAuthActive(): boolean {
    return getAuthReadinessStatus().configured;
  },
  async resolvePrincipal(req: Request): Promise<VerifiedServerPrincipal | null> {
    const session = await resolveServerAuthSession(req.headers);
    if (!session) {
      return null;
    }
    return {
      uid: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      sessionVerifiedByServer: true,
    };
  },
};

/**
 * Middleware factory enforcing server-side Better Auth session & Neon RBAC authorisation.
 * Explicitly ignores any client-asserted role headers or body fields.
 */
export function requireServerRoles(
  allowedRoles: readonly UserRole[],
  resolver: SessionResolverAdapter = betterAuthSessionResolver
) {
  const allowedSet = new Set<UserRole>(allowedRoles);

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!resolver.isAuthActive()) {
        res.status(401).json({
          error: 'Authentication required.',
          code: 'AUTH_NOT_ACTIVE_FAIL_CLOSED',
          message:
            'Governance and privileged endpoints fail closed until Better Auth and Neon PostgreSQL RBAC are configured.',
        });
        return;
      }

      const principal = await resolver.resolvePrincipal(req);
      if (!principal || !principal.sessionVerifiedByServer) {
        res.status(401).json({
          error: 'Authenticated staff session required.',
          code: 'UNAUTHORIZED',
        });
        return;
      }

      if (!ALL_USER_ROLES.has(principal.role) || !allowedSet.has(principal.role)) {
        res.status(403).json({
          error: 'Insufficient permissions for this resource.',
          code: 'FORBIDDEN',
        });
        return;
      }

      req.principal = principal;
      next();
    } catch {
      res.status(401).json({
        error: 'Authentication verification failed.',
        code: 'UNAUTHORIZED',
      });
    }
  };
}
