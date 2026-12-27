import api from "./apiClient"
import type { LeaveRequest, LeaveStatsOverview, LeaveBalance, PaidLeaveBalances, LeaveStatus, RequestableLeaveType, HalfDaySession } from "../types"

async function getLeaves(status?: LeaveStatus): Promise<{ success: boolean; data: { count: number; leaves: LeaveRequest[] } }> {
  const qs = status ? `?status=${status}` : ""
  const { data } = await api.http.request({
    path: `/leaves${qs}`,
    method: "GET",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { count: number; leaves: LeaveRequest[] } }
}

async function approveLeave(leaveId: string): Promise<{ success: boolean; data: { id: string; status: string; approvedAt: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/approve`,
    method: "PUT",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; status: string; approvedAt: string } }
}

async function rejectLeave(leaveId: string, rejectionReason: string): Promise<{ success: boolean; data: { id: string; status: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/reject`,
    method: "PUT",
    body: { rejectionReason },
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; status: string } }
}

async function cancelLeave(leaveId: string, cancellationReason: string): Promise<{ success: boolean; data: { id: string; status: string; cancelledAt: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/cancel`,
    method: "PUT",
    body: { cancellationReason },
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; status: string; cancelledAt: string } }
}

async function delegateLeave(leaveId: string, delegateToUserId: number): Promise<{ success: boolean; data: { id: string; delegatedTo: number; delegatedAt: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/delegate`,
    method: "PUT",
    body: { delegateToUserId },
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; delegatedTo: number; delegatedAt: string } }
}

async function getLeaveStats(): Promise<{ success: boolean; data: LeaveStatsOverview }> {
  const { data } = await api.http.request({
    path: "/leaves/stats/overview",
    method: "GET",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: LeaveStatsOverview }
}

async function getLeaveBalance(staffId: number): Promise<{ success: boolean; data: LeaveBalance }> {
  const { data } = await api.http.request({
    path: `/leaves/balance/${staffId}`,
    method: "GET",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: LeaveBalance }
}

async function getAllPaidLeaveBalances(): Promise<PaidLeaveBalances> {
  const { data } = await api.http.request({
    path: "/leaves/balances",
    method: "GET",
    secure: true,
    format: "json",
  })
  return (data as { success: boolean; data: PaidLeaveBalances }).data
}

interface RequestLeavePayload {
  startDate: string
  endDate: string
  leaveType: RequestableLeaveType
  reason: string
  // Half-day request: startDate === endDate, this half of the shift off.
  halfDaySession?: HalfDaySession
}

async function getMyLeaves(status?: LeaveStatus): Promise<{ success: boolean; data: { count: number; leaves: LeaveRequest[] } }> {
  const qs = status ? `?status=${status}` : ""
  const { data } = await api.http.request({
    path: `/leaves/my-requests${qs}`,
    method: "GET",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { count: number; leaves: LeaveRequest[] } }
}

async function requestLeave(payload: RequestLeavePayload): Promise<{ success: boolean; data: { id: string; status: string; numberOfDays: number; remainingLeaves: number } }> {
  const { data } = await api.http.request({
    path: "/leaves/request",
    method: "POST",
    body: payload,
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; status: string; numberOfDays: number; remainingLeaves: number } }
}

async function deleteLeave(leaveId: string): Promise<{ success: boolean; data: { id: string; message: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}`,
    method: "DELETE",
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; message: string } }
}

async function deleteHalfDayLeave(leaveId: string, reason: string): Promise<{ success: boolean; data: { id: string; message: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/half-day`,
    method: "DELETE",
    body: { reason },
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; message: string } }
}

async function setLeaveExemption(leaveId: string, exempted: boolean, reason?: string): Promise<{ success: boolean; data: { id: string; isExempted: boolean; exemptedBy: string; exemptedAt: string; exemptionReason: string } }> {
  const { data } = await api.http.request({
    path: `/leaves/${leaveId}/exempt`,
    method: "PUT",
    body: { exempted, ...(reason ? { reason } : {}) },
    secure: true,
    format: "json",
  })
  return data as { success: boolean; data: { id: string; isExempted: boolean; exemptedBy: string; exemptedAt: string; exemptionReason: string } }
}

export const leaveService = { getLeaves, getMyLeaves, approveLeave, rejectLeave, cancelLeave, delegateLeave, getLeaveStats, getLeaveBalance, getAllPaidLeaveBalances, requestLeave, deleteLeave, deleteHalfDayLeave, setLeaveExemption }
