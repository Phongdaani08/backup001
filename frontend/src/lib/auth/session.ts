import { NextResponse } from 'next/server'
import crypto from 'crypto'

const ALGORITHM = 'aes-256-cbc'
const IV_LENGTH = 16
const CHUNK_SIZE = 3000 // Safe size limit for each cookie chunk (browser limit is 4096 bytes)

// Retrieve or generate a stable secret key for encryption
function getSecretKey(): Buffer {
  const secret = process.env.SESSION_SECRET || 'genbi-super-secret-key-32-bytes-long!'
  // Ensure the secret key is exactly 32 bytes
  return crypto.createHash('sha256').update(secret).digest()
}

/**
 * Encrypt session data into a secure hex string.
 */
export function encryptSession(data: any): string {
  const text = JSON.stringify(data)
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, getSecretKey(), iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return `${iv.toString('hex')}:${encrypted}`
}

/**
 * Decrypt a secure hex string back into session data.
 */
export function decryptSession(encryptedText: string): any | null {
  try {
    const parts = encryptedText.split(':')
    if (parts.length !== 2) return null
    const iv = Buffer.from(parts[0], 'hex')
    const encrypted = parts[1]
    const decipher = crypto.createDecipheriv(ALGORITHM, getSecretKey(), iv)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return JSON.parse(decrypted)
  } catch (error) {
    console.error('Failed to decrypt session:', error)
    return null
  }
}

/**
 * Get the current session from the request cookies, handling chunked cookies.
 */
export function getSession(request: Request): any | null {
  const cookieHeader = request.headers.get('cookie') || ''
  
  // 1. Try to read single cookie first
  const singleMatch = cookieHeader.match(/genbi_session=([^;]+)/)
  if (singleMatch) {
    return decryptSession(decodeURIComponent(singleMatch[1]))
  }

  // 2. Try to read chunked cookies
  const chunks: { index: number; value: string }[] = []
  const matches = cookieHeader.matchAll(/genbi_session\.(\d+)=([^;]+)/g)
  
  for (const match of matches) {
    chunks.push({
      index: parseInt(match[1], 10),
      value: decodeURIComponent(match[2])
    })
  }

  if (chunks.length === 0) return null

  // Sort chunks by index and combine
  chunks.sort((a, b) => a.index - b.index)
  const fullEncryptedText = chunks.map(c => c.value).join('')
  
  return decryptSession(fullEncryptedText)
}

/**
 * Set the secure session cookie on the response, splitting into chunks if necessary.
 */
export function setSessionCookie(response: NextResponse, sessionData: any) {
  const encrypted = encryptSession(sessionData)
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 30 * 60 // 30 minutes
  }

  if (encrypted.length <= CHUNK_SIZE) {
    // Save as single cookie
    response.cookies.set('genbi_session', encrypted, cookieOptions)
  } else {
    // Split into chunks
    let index = 0
    let offset = 0
    
    while (offset < encrypted.length) {
      const chunk = encrypted.substring(offset, offset + CHUNK_SIZE)
      response.cookies.set(`genbi_session.${index}`, chunk, cookieOptions)
      index++
      offset += CHUNK_SIZE
    }
    
    // Set a marker for chunk count
    response.cookies.set('genbi_session_chunks', String(index), cookieOptions)
  }
}

/**
 * Clear all session cookies (both single and chunked) on the response.
 */
export function clearSessionCookie(response: NextResponse) {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0
  }

  response.cookies.set('genbi_session', '', cookieOptions)
  
  // Clear potential chunks up to a safe index limit
  for (let i = 0; i < 10; i++) {
    response.cookies.set(`genbi_session.${i}`, '', cookieOptions)
  }
  
  response.cookies.set('genbi_session_chunks', '', cookieOptions)
}
