/**
 * GenBI Dashboard Sharing Service (Client-Side)
 *
 * Provides typed methods for interfacing with the dashboard sharing BFF endpoints.
 */

import { apiService } from '@/lib/apiClient'
import { DashboardShareRecord, DashboardRole, ShareMember, PublicLinkState } from './share-store'

export async function fetchDashboardShares(dashboardId: string): Promise<DashboardShareRecord> {
  return apiService.get<DashboardShareRecord>(`/v1/dashboards/${dashboardId}/shares`)
}

export async function inviteDashboardMember(
  dashboardId: string,
  email: string,
  role: DashboardRole
): Promise<{ success: boolean; member: ShareMember }> {
  return apiService.post<{ success: boolean; member: ShareMember }>(
    `/v1/dashboards/${dashboardId}/shares/invite`,
    { email, role }
  )
}

export async function updateDashboardMemberRole(
  dashboardId: string,
  email: string,
  role: DashboardRole
): Promise<{ success: boolean }> {
  return apiService.put<{ success: boolean }>(
    `/v1/dashboards/${dashboardId}/shares/role`,
    { email, role }
  )
}

export async function removeDashboardMember(
  dashboardId: string,
  email: string
): Promise<{ success: boolean }> {
  // Use Native Fetch through proxy via standard URL Search Params
  const query = new URLSearchParams({ email }).toString()
  const response = await fetch(`/api/v1/dashboards/${dashboardId}/shares/member?${query}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody?.error ?? `Failed to remove member`)
  }
  return response.json()
}

export async function updatePublicLinkState(
  dashboardId: string,
  enabled: boolean,
  expiresAt: string | null
): Promise<{ success: boolean; publicLink: PublicLinkState }> {
  return apiService.post<{ success: boolean; publicLink: PublicLinkState }>(
    `/v1/dashboards/${dashboardId}/shares/public`,
    { enabled, expiresAt }
  )
}

export async function revokePublicLinkState(
  dashboardId: string
): Promise<{ success: boolean; publicLink: PublicLinkState }> {
  const response = await fetch(`/api/v1/dashboards/${dashboardId}/shares/public`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody?.error ?? `Failed to revoke public link`)
  }
  return response.json()
}
