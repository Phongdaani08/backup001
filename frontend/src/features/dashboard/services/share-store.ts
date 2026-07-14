import fs from 'fs'
import path from 'path'

// ---------------------------------------------------------------------------
// Type Definitions
// ---------------------------------------------------------------------------

export type DashboardRole = 'owner' | 'editor' | 'viewer'

export interface ShareMember {
  id: string
  email: string
  name: string
  role: DashboardRole
  avatarUrl?: string
}

export interface PublicLinkState {
  enabled: boolean
  token: string | null
  expiresAt: string | null // ISO Date string or null
}

export interface DashboardShareRecord {
  dashboardId: string
  members: ShareMember[]
  publicLink: PublicLinkState
}

// ---------------------------------------------------------------------------
// Storage Config
// ---------------------------------------------------------------------------

const STORAGE_DIR = path.join(process.cwd(), '.gemini')
const STORAGE_FILE = path.join(STORAGE_DIR, 'shares-db.json')

// Default mock members list to populate initial dashboard state
const DEFAULT_MEMBERS: ShareMember[] = [
  {
    id: 'user-alex',
    email: 'alex.chen@revenuepro.io',
    name: 'Alex Chen',
    role: 'owner',
    avatarUrl: '/avatars/alex.png', // Or empty/fallback
  },
  {
    id: 'user-sarah',
    email: 's.jenkins@revenuepro.io',
    name: 'Sarah Jenkins',
    role: 'editor',
    avatarUrl: '/avatars/sarah.png',
  },
  {
    id: 'user-michael',
    email: 'm.brown@revenuepro.io',
    name: 'Michael Brown',
    role: 'viewer',
    avatarUrl: '/avatars/michael.png',
  },
]

// ---------------------------------------------------------------------------
// Core Operations
// ---------------------------------------------------------------------------

function ensureStorageExists(): void {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true })
  }
}

function loadAllShares(): Record<string, DashboardShareRecord> {
  ensureStorageExists()
  if (!fs.existsSync(STORAGE_FILE)) {
    return {}
  }
  try {
    const data = fs.readFileSync(STORAGE_FILE, 'utf8')
    return JSON.parse(data)
  } catch (error) {
    console.error('Failed to read share database file, returning empty state:', error)
    return {}
  }
}

function saveAllShares(data: Record<string, DashboardShareRecord>): void {
  ensureStorageExists()
  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(data, null, 2), 'utf8')
  } catch (error) {
    console.error('Failed to write share database file:', error)
  }
}

// ---------------------------------------------------------------------------
// Public API Methods
// ---------------------------------------------------------------------------

/**
 * Retrieve the share record for a given dashboard.
 * If no record exists, initialize it with a default state.
 */
export function getShares(dashboardId: string): DashboardShareRecord {
  const db = loadAllShares()
  if (!db[dashboardId]) {
    // Populate with default mock configuration
    db[dashboardId] = {
      dashboardId,
      members: [...DEFAULT_MEMBERS],
      publicLink: {
        enabled: false,
        token: null,
        expiresAt: null,
      },
    }
    saveAllShares(db)
  }
  return db[dashboardId]
}

/**
 * Add / invite a member to the dashboard.
 */
export function addInvite(dashboardId: string, email: string, role: DashboardRole): ShareMember {
  const db = loadAllShares()
  const record = getShares(dashboardId)

  // Deduplicate: check if member already exists
  const existing = record.members.find((m) => m.email.toLowerCase() === email.toLowerCase())
  if (existing) {
    throw new Error(`User with email ${email} already has access to this dashboard`)
  }

  // Derive name from email local part
  const namePart = email.split('@')[0]
  const formattedName = namePart
    .split('.')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

  const newMember: ShareMember = {
    id: `user-${Math.random().toString(36).substr(2, 9)}`,
    email: email.toLowerCase(),
    name: formattedName,
    role,
  }

  record.members.push(newMember)
  db[dashboardId] = record
  saveAllShares(db)

  return newMember
}

/**
 * Update the access role of a member.
 */
export function updateRole(dashboardId: string, email: string, role: DashboardRole): void {
  const db = loadAllShares()
  const record = getShares(dashboardId)

  const member = record.members.find((m) => m.email.toLowerCase() === email.toLowerCase())
  if (!member) {
    throw new Error(`Member with email ${email} not found in this dashboard`)
  }

  member.role = role
  db[dashboardId] = record
  saveAllShares(db)
}

/**
 * Remove/evict a member from the dashboard.
 */
export function removeMember(dashboardId: string, email: string): void {
  const db = loadAllShares()
  const record = getShares(dashboardId)

  const initialCount = record.members.length
  record.members = record.members.filter((m) => m.email.toLowerCase() !== email.toLowerCase())

  if (record.members.length === initialCount) {
    throw new Error(`Member with email ${email} not found in this dashboard`)
  }

  db[dashboardId] = record
  saveAllShares(db)
}

/**
 * Toggle public link visibility and generate/remove sharing tokens.
 */
export function togglePublicLink(
  dashboardId: string,
  enabled: boolean,
  expiresAt: string | null = null
): PublicLinkState {
  const db = loadAllShares()
  const record = getShares(dashboardId)

  if (enabled) {
    // Generate a secure look-alike token if not already present
    if (!record.publicLink.token) {
      record.publicLink.token = `xyz${Math.random().toString(36).substr(2, 6)}`
    }
    record.publicLink.enabled = true
    record.publicLink.expiresAt = expiresAt
  } else {
    // Disable but retain token (standard UX pattern, revoking actually deletes it)
    record.publicLink.enabled = false
  }

  db[dashboardId] = record
  saveAllShares(db)
  return record.publicLink
}

/**
 * Revoke public link access immediately, completely removing the sharing token.
 */
export function revokePublicLink(dashboardId: string): PublicLinkState {
  const db = loadAllShares()
  const record = getShares(dashboardId)

  record.publicLink = {
    enabled: false,
    token: null,
    expiresAt: null,
  }

  db[dashboardId] = record
  saveAllShares(db)
  return record.publicLink
}
