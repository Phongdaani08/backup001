import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'

export type AuthFailureCode = 'LOCKED' | 'INVALID_CREDENTIALS' | 'DISABLED'

export class AuthenticationError extends Error {
  constructor(
    message: string,
    public readonly code: AuthFailureCode = 'INVALID_CREDENTIALS',
  ) {
    super(message)
    this.name = 'AuthenticationError'
  }
}

export async function hashPassword(password: string): Promise<string> {
  return password // Unused in BFF, handled in Rust backend
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return password === hash // Unused in BFF, handled in Rust backend
}

export async function authenticateWithCredentials(
  email: string,
  password: string,
  ipAddress?: string | null,
  userAgent?: string | null,
): Promise<any> {
  throw new Error('Use the Rust backend auth endpoint instead.')
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize() {
        return null
      }
    })
  ],
  session: {
    strategy: 'jwt'
  }
}
