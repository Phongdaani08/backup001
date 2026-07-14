import type { Credentials, LoginResult, ForgotPasswordRequest, ForgotPasswordResult, ResetPasswordRequest, ResetPasswordResult } from './types';

/**
 * Client-side gateway to the authentication API.
 * The UI layer talks to this service only — it never knows about transport,
 * endpoints or credential storage.
 */
export async function signIn(credentials: Credentials): Promise<LoginResult> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });

    const data = (await response.json()) as LoginResult;
    return data;
  } catch {
    return {
      ok: false,
      code: 'UNKNOWN',
      message: 'Unable to reach the server. Please try again.',
    };
  }
}

/**
 * Client-side gateway to terminate the session and logout.
 */
export async function signOut(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Client-side gateway to request password reset.
 */
export async function requestPasswordReset(request: ForgotPasswordRequest): Promise<ForgotPasswordResult> {
  try {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    const data = (await response.json()) as ForgotPasswordResult;
    return data;
  } catch {
    return {
      ok: false,
      code: 'UNKNOWN',
      message: 'Unable to reach the server. Please try again.',
    };
  }
}

/**
 * Client-side gateway to reset password with token.
 */
export async function resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResult> {
  try {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    const data = (await response.json()) as ResetPasswordResult;
    return data;
  } catch {
    return {
      ok: false,
      code: 'UNKNOWN',
      message: 'Unable to reach the server. Please try again.',
    };
  }
}
