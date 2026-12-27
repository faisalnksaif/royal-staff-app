export interface User {
  id: string
  email: string
  fullName: string
  avatarUrl: string | null
  role: UserRole
  department: string | null
  createdAt: string
  updatedAt: string
}

export type UserRole = "superAdmin" | "manager" | "staff" | "hr" | "scanner"

export type AttendanceStatus = "present" | "late" | "absent" | "half-day"

export interface StaffResponse {
  id: number
  user_id: number
  name: string
  email: string
  phone: string | null
  sales_target: number | null
  collection_target: number | null
  isEligibleForAttendance?: boolean
  departmentId?: string | null
  shiftId?: string | null
  hasPhoto?: boolean
  photoCount?: number
  role?: UserRole
  hasLogin?: boolean // only set by GET /staff
  scoringRole?: ScoringRole
  createdAt: string
  updatedAt: string
}

// Which scoring rubric a staff member gets within their department - leader
// roles only exist for Store.
export type ScoringRole = "executive" | "sales_team_leader" | "sales_manager"

export interface StaffListResponse {
  success: boolean
  count: number
  data: StaffResponse[]
}

export interface StaffOption {
  id: number
  name: string
}

export interface ShiftResponse {
  _id: string
  name: string
  startTime: string
  endTime1: string
  endTime2: string
  breakAllowanceMinutes: number
  fridayBreakAllowanceMinutes: number
  isDefault?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ShiftListResponse {
  success: boolean
  count: number
  data: ShiftResponse[]
}

export interface HolidayResponse {
  _id: string
  date: string
  name: string
  notes: string | null
  createdByStaffId: number | null
  createdAt?: string
  updatedAt?: string
}

export interface HolidayListResponse {
  success: boolean
  count: number
  data: HolidayResponse[]
}

export interface DepartmentResponse {
  _id: string
  name: string
  isDefault?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface DepartmentListResponse {
  success: boolean
  count: number
  data: DepartmentResponse[]
}

export interface ScanningDeviceResponse {
  id: string
  email: string
  name: string | null
  isActive: boolean
  departmentId: string | DepartmentResponse
  location: {
    lat: number
    lng: number
    radiusMeters: number
  } | null
}

export interface ScanningDeviceListResponse {
  success: boolean
  count: number
  data: ScanningDeviceResponse[]
}


export type Theme = "light" | "dark" | "system"

export interface AppError {
  code: string
  message: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export interface Bill {
  _id: string
  staff_id: number
  user_id: number
  staff_name: string
  voucher_id: string
  voucher_date: string
  voucher_number: string
  amount: number
  aging_balance: number
  aging: number
  remarks: string | null
  createdAt: string
  updatedAt: string
}

export interface BillsPagination {
  page: number
  limit: number
  total: number
  pages: number
}

export interface StaffBillsResponse {
  success: boolean
  pagination: BillsPagination
  data: Bill[]
}

export interface StaffBillsParams {
  page?: number
  limit?: number
  search?: string
}


export interface CustomerFollowUpEntry {
  id: string
  staff_id: number
  contact_method: ContactMethod
  outcome: FollowUpOutcome
  promised_amount: number | null
  promised_date: string | null
  next_follow_up_date: string | null
  remarks: string | null
  logged_at: string
}

export interface CustomerWithFollowUps {
  customer_id: number
  customer_name: string
  total_outstanding_amount: number
  follow_ups: CustomerFollowUpEntry[]
}

export interface StaffCustomersParams {
  page?: number
  limit?: number
  search?: string
}

export interface StaffCustomersResponse {
  success: boolean
  pagination: BillsPagination
  data: CustomerWithFollowUps[]
}

// ─── Ledger outstanding ───────────────────────────────────────────────────────

export interface LedgerCustomerFollowUp {
  total: number
  open: number
  resolved: number
  last_logged_at: string | null
  last_outcome: FollowUpOutcome | null
  next_followup_date: string | null
  is_overdue: boolean
  total_promised_amount: number
}

export interface LedgerCustomerOutstanding {
  ledger_id: number
  name: string
  mobile: string | null
  outstanding_balance: number
  outstanding_dr_cr: "Dr" | "Cr"
  ownership_source: "assigned" | "unassigned"
  staff_sales_total: number
  other_contributors: { staff_id: number; staff_name: string; sales_total: number }[]
  follow_up: LedgerCustomerFollowUp
  last_purchase_date: string | null
  days_since_last_purchase: number | null
  retention_status: RetentionStatus
  avg_days_to_clear: number | null
  last_payment_date: string | null
  last_payment_amount: number | null
  days_since_last_payment: number | null
  is_in_red_list?: boolean
  is_new?: boolean
  created_at?: string
  on_hold?: boolean
  hold_reason?: string | null
}

export interface LedgerFollowUpInsights {
  customers_total: number
  customers_never_followed_up: number
  customers_overdue_followup: number
  total_followups: number
  open_followups: number
  resolved_followups: number
  resolution_rate_pct: number
  by_outcome: Record<string, number>
  total_promised_amount: number
  total_received_via_resolved_followups: number
  avg_days_to_resolve: number | null
}

export interface LedgerOutstandingResponse {
  success: boolean
  pagination: BillsPagination
  data: LedgerCustomerOutstanding[]
  totals: { total_outstanding: number; total_staff_sales: number }
  follow_up_insights: LedgerFollowUpInsights
  sortBy?: "priority" | "balance" | "newest"
  retention_thresholds?: { activeDays: number; churnedDays: number }
}

export type LedgerOutstandingFilter = "all" | "followed_up" | "not_followed_up" | "paid" | "overdue" | "open_followup" | "red_list"


export interface LedgerOutstandingParams {
  page?: number
  limit?: number
  search?: string
  filter?: LedgerOutstandingFilter
  retentionStatus?: RetentionStatus | "all"
  sortBy?: "priority" | "balance" | "newest"
  activeDays?: number
  churnedDays?: number
}

export interface LedgerEntry {
  voucher_id: number
  accounting_voucher_id: number | null
  ledger_id: number
  ledger_name: string
  voucher_number: string | null
  voucher_date: string
  voucher_date_raw: string
  sequence: number
  voucher_type: string
  dr_or_cr: "Dr" | "Cr" | null
  amount: number | null
  debit: number
  credit: number
  running_balance: number | null
  running_balance_dr_cr: "Dr" | "Cr" | null
  particulars: string | null
  cost_center: string | null
  remarks: string | null
  payment_type: string | null
  sales_executive_raw: string | null
  sales_executive_normalized: string | null
  staff_id: number | null
  staff_match_status: "matched" | "unmatched" | "ambiguous" | "not_applicable"
}

export interface CustomerLedgerResponse {
  success: boolean
  pagination: BillsPagination
  data: {
    customer: {
      ledger_id: number
      name: string
      balance: number
      on_hold?: boolean | null
      hold_reason?: string | null
      held_by_staff_name?: string | null
      held_at?: string | null
      incentive_excluded?: boolean | null
      incentive_excluded_reason?: string | null
      incentive_excluded_by_staff_name?: string | null
      incentive_excluded_at?: string | null
    }
    entries: LedgerEntry[]
  }
  summary: {
    total_entries: number
    total_debit: number
    total_credit: number
    net_movement: number
    opening_balance: number | null
    opening_dr_cr: "Dr" | "Cr" | null
    closing_balance: number | null
    closing_dr_cr: "Dr" | "Cr" | null
  }
  retention: {
    first_purchase_date: string | null
    last_purchase_date: string | null
    total_purchases: number
    days_since_last_purchase: number | null
    status: RetentionStatus
    activeDays: number
    churnedDays: number
  } | null
  payment_velocity: {
    avg_days_to_clear: number | null
    total_debt_amount: number
    total_cleared_amount: number
    cleared_pct: number
    last_payment_date: string | null
    last_payment_amount: number | null
    days_since_last_payment: number | null
  } | null
  follow_up: LedgerCustomerFollowUp | null
  ownership: {
    staffId: number | null
    staffName: string | null
    source: "assigned" | "unassigned"
  } | null
  feedback?: CustomerFeedbackSubmission[]
}

export interface CustomerFeedbackSubmission {
  _id: string
  staffId: number
  staffName: string | null
  questions: FeedbackSnapshotQuestion[]
  answers: FeedbackAnswer[]
  flagged: boolean
  flagReason: string | null
  sentAt: string
  completedAt: string
}

export interface AgingBucket {
  _id: number
  count: number
  amount: number
}

export interface StaffBillsSummaryResponse {
  success: boolean
  data: {
    total_customers: number
    total_outstanding: number
    total_follow_ups: number
    customers: Array<{
      customer_name: string
      customer_id: number
      outstanding: number
      follow_ups_count: number
    }>
    by_aging: AgingBucket[]
  }
}

export type ContactMethod = "phoneCall" | "sms" | "email" | "inPerson" | "whatsapp"
export type FollowUpOutcome = "promisedToPay" | "promisedPartial" | "dispute" | "noResponse" | "reminderSent"

export interface FollowUp {
  _id: string
  customerId: string
  customerName: string
  ledgerId: number | null
  mobile: string | null
  staffId: number
  userId: number
  staffName: string
  loggedAt: string
  contactMethod: ContactMethod
  outcome: FollowUpOutcome
  promisedAmount: number | null
  promisedDate: string | null
  nextFollowUpDate: string | null
  quickRemarks: string[]
  freeTextRemark: string | null
  disputeDetails: string | null
  resolvedByPayment: boolean
  resolvedAt: string | null
  resolvedVoucherId: number | null
  outstandingAmount: number | null
  outstandingDrCr: "Dr" | "Cr" | null
  outstandingAmountAtResolution: number | null
  outstandingDrCrAtResolution: "Dr" | "Cr" | null
  amountRecovered: number | null
  outstandingBackfilled: boolean
  whatsapp: {
    lastReceiptSentAt: string | null
    lastReminderSentAt: string | null
  } | null
  whatsappSends: {
    _id: string
    staffId: number
    type: "receipt" | "reminder"
    mobile: string
    amountMentioned: number | null
    sentAt: string
  }[]
  createdAt: string
  updatedAt: string
}

export interface AppNotification {
  _id: string
  staffId: number
  userId: number
  type:
    | "new_transaction"
    | "leave_requested"
    | "leave_approved"
    | "work_assigned"
    | "work_due"
    | "work_overdue"
    | "work_status_updated"
    | "work_note_added"
    | "meeting_scheduled"
    | "meeting_reminder"
  title: string
  message: string
  ledgerId: number | null
  ledgerName: string | null
  metadata: Record<string, unknown> | null
  isRead: boolean
  readAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NotificationsResponse {
  success: boolean
  pagination: BillsPagination
  unread_count: number
  data: AppNotification[]
}

export interface UnreadCountResponse {
  success: boolean
  data: { unread_count: number }
}

export interface AttendanceSession {
  sessionNumber: number
  checkIn: string
  checkOut: string | null
  workHours: number | null
  autoClosed?: boolean
}

export interface AttendanceScanResponse {
  success: boolean
  matched: boolean
  staff?: { id: number; name: string }
  confidence?: number
  reason?: "no_match" | "low_confidence" | "no_face_detected"
  error?: string
  action?: "checkIn" | "checkOut"
  attendance?: {
    id: string
    staffId: number
    date: string
    sessionCount: number
    sessions: AttendanceSession[]
    totalWorkHours: number
    totalBreakTime: number
    status: AttendanceStatus
  }
}

export interface RecentScanEvent {
  staffId: number
  staffName: string
  action: "checkIn" | "checkOut"
  timestamp: string
  confidence: number
  locationVerified: boolean
}

export interface RecentScansResponse {
  success: boolean
  count: number
  data: RecentScanEvent[]
}

export type TodoStatus = "planned" | "done" | "cancelled"
export type TodoPriority = "low" | "normal" | "high"

export interface TodoResponse {
  _id: string
  staffId: number
  title: string
  notes: string | null
  plannedFor: string | null
  priority: TodoPriority
  status: TodoStatus
  actionNote: string | null
  reminderSentAt?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface TodoListResponse {
  success: boolean
  count: number
  data: TodoResponse[]
}

export type EnrollmentPose = "straight" | "left" | "right"

export interface FaceEnrollResponse {
  success: boolean
  message: string
  staffId: number
  pose: EnrollmentPose
  photoCount: number
  posesCaptured: EnrollmentPose[]
  posesRemaining: EnrollmentPose[]
  readyForAttendance: boolean
}

export interface BreakSummary {
  minutes: number | null
  allowanceMinutes: number
  excessMinutes: number
}

export interface AttendanceRecord {
  staffId: number
  staffName: string
  sessionCount: number
  sessions: AttendanceSession[]
  totalWorkHours: number | null
  totalBreakTime: number | null
  pendingOvertimeMinutes?: number
  approvedOvertimeMinutes?: number
  overtimeApprovalStatus?: 'none' | 'pending' | 'approved' | 'rejected'
  lateMinutes?: number
  break?: BreakSummary
  status: AttendanceStatus
  /** Most recent manual session edit by a manager/HR/superAdmin; null if never edited. */
  lastEdit?: AttendanceLastEdit | null
  editCount?: number
}

export interface AttendanceLastEdit {
  editedAt: string
  editedByStaffId: number
  editedByName: string | null
  editedByRole: string
  reason: string | null
  before: { checkIn: string; checkOut: string | null }[]
  after: { checkIn: string; checkOut: string | null }[]
}

/**
 * What a calendar day in the monthly view represents. Mirrors MonthlyDayType
 * on the backend - "no-record" is a rostered day with no attendance document
 * at all, which is the discrepancy the monthly page exists to surface.
 */
export type MonthlyDayType = "working" | "no-record" | "off-day" | "holiday" | "future"

export interface MonthlyAttendanceDay {
  date: string
  dayType: MonthlyDayType
  holidayName: string | null
  status: AttendanceStatus | null
  sessionCount: number
  sessions: AttendanceSession[]
  totalWorkHours: number | null
  totalBreakTime: number | null
  lateMinutes: number
  pendingOvertimeMinutes: number
  approvedOvertimeMinutes: number
  overtimeApprovalStatus: "none" | "pending" | "approved" | "rejected"
  breakMinutes: number | null
  breakAllowanceMinutes: number
  breakExcessMinutes: number
  /** Excused from the payroll deduction by a manager/HR/superAdmin. */
  breakExcessWaived: boolean
  /** Three-day lateness rule applies (false before the switch-over date). */
  lateRuleApplies: boolean
  /** A manager permitted arriving late - >30 min isn't an instant half-day. */
  latePermission: boolean
  /** A manager exempted the day - it doesn't count toward the monthly 3. */
  lateExempt: boolean
  /** This day's place in the month's late count (beyond lateGraceCount = half-day); null if not counted. */
  lateCountNumber: number | null
  /** Minutes the last checkout fell before shift end (0 within the 5-min grace) - deducted from pay. */
  earlyCheckoutMinutes: number
  isOnLeave: boolean
  leaveType: string | null
  isOffDay: boolean
  hasMissedCheckout: boolean
  wasEdited: boolean
  lastEdit?: AttendanceLastEdit | null
  editCount?: number
  notes: string | null
}

export interface MonthlyAttendanceSummary {
  workingDays: number
  presentDays: number
  absentDays: number
  lateDays: number
  halfDayDays: number
  onLeaveDays: number
  noRecordDays: number
  offDays: number
  totalWorkHours: number
  totalLateMinutes: number
  totalApprovedOvertimeMinutes: number
  totalPendingOvertimeMinutes: number
  totalBreakExcessMinutes: number
  totalEarlyCheckoutMinutes: number
  missedCheckoutDays: number
}

export interface MonthlyAttendanceResponse {
  success: boolean
  data: {
    staffId: number
    staffName: string
    month: string
    period: { start: string; end: string }
    summary: MonthlyAttendanceSummary
    days: MonthlyAttendanceDay[]
    /** Late days a month forgiven before they turn into half-days. */
    lateGraceCount: number
  }
}

export interface AttendanceDayResponse {
  success: boolean
  date: string
  summary: { present: number; absent: number; late: number }
  data: AttendanceRecord[]
}

export interface AttendanceSummaryResponse {
  success: boolean;
  date: string; // YYYY-MM-DD
  totalStaff: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  onLeaveCount: number;
  totalWorkHours: number;
  totalBreakTime: number;
  averageWorkHours: number;
  averageBreakTime: number;
  attendanceRate: number;
}

export interface AttendanceDashboardResponse {
  success: boolean;
  data: {
    period: { start: string; end: string; days: number };
    totalStaff: number;
    summary: {
      totalPresent: number;
      totalLate: number;
      totalHalfDay: number;
      totalAbsent: number;
      totalOnLeave: number;
      overallAttendanceRate: number;
    };
    trend: Array<{
      date: string;
      present: number;
      late: number;
      halfDay: number;
      absent: number;
      onLeave: number;
      attendanceRate: number;
    }>;
    staffBreakdown: Array<{
      staffId: number;
      staffName: string;
      presentDays: number;
      lateDays: number;
      halfDayDays: number;
      absentDays: number;
      onLeaveDays: number;
      totalWorkHours: number;
      totalApprovedOvertimeMinutes: number;
      totalPendingOvertimeMinutes: number;
      totalBreakExcessMinutes: number;
      missedCheckoutDays: number;
      attendanceRate: number;
    }>;
    flags: {
      chronicallyLate: Array<{ staffId: number; staffName: string; lateDays: number }>;
      excessiveOvertime: Array<{ staffId: number; staffName: string; totalApprovedOvertimeMinutes: number }>;
      pendingOvertimeApprovals: Array<{ staffId: number; staffName: string; totalPendingOvertimeMinutes: number }>;
      frequentAbsentees: Array<{ staffId: number; staffName: string; absentDays: number }>;
      missedCheckouts: Array<{ staffId: number; staffName: string; missedCheckoutDays: number }>;
      excessiveBreaks: Array<{ staffId: number; staffName: string; totalBreakExcessMinutes: number }>;
    };
  };
}

export interface FollowupsSummary {
  totalFollowUps: number
  byOutcome: {
    promisedToPay: number
    promisedPartial: number
    dispute: number
    noResponse: number
    reminderSent?: number
  }
  byResolution: {
    resolved: number
    open: number
  }
  totalFollowedUpAmount: number
  totalPromisedAmount: number
  totalPaidAmount: number
}

export interface StaffFollowupsResponse {
  success: boolean
  count: number
  data: FollowUp[]
  summary?: FollowupsSummary
}

export interface CustomerFollowupsResponse {
  success: boolean
  count: number
  data: FollowUp[]
  outstanding: {
    ledger_id: number
    outstanding_balance: number
    outstanding_dr_cr: "Dr" | "Cr"
  } | null
}

export interface AllFollowUpsResponse {
  success: boolean
  pagination: BillsPagination
  data: FollowUp[]
  summary: FollowupsSummary
}

export type CustomersExportTab = "outstanding" | "retention" | "velocity"

export interface DashboardStaffLeaderboardEntry {
  staff_id: number
  user_id: number
  staff_name: string
  customers_owned: number
  customers_with_debt?: number
  total_outstanding: number
  totalFollowUps: number
  byOutcome: FollowupsSummary["byOutcome"]
  byResolution: FollowupsSummary["byResolution"]
  totalFollowedUpAmount: number
  totalPromisedAmount: number
  totalPaidAmount: number
}

export interface DashboardOverviewData {
  generated_at: string
  period: {
    startDate: string | null
    endDate: string | null
    dateField: "loggedAt" | "promisedDate" | "resolvedAt"
  }
  totals: {
    total_staff: number
    total_customers: number
    customers_with_debt?: number
    total_outstanding: number
  }
  followups: {
    totalFollowUps: number
    uniqueStaffCount: number
    uniqueCustomerCount: number
    byOutcome: FollowupsSummary["byOutcome"]
    byResolution: FollowupsSummary["byResolution"]
    totalFollowedUpAmount: number
    totalPromisedAmount: number
    totalPaidAmount: number
  }
  notifications: {
    sent_in_period: number
    unread_total: number
  }
  staff_leaderboard: DashboardStaffLeaderboardEntry[]
}

export interface DashboardOverviewResponse {
  success: boolean
  data: DashboardOverviewData
}

export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled"
// "Attendance" is never user-requested - it is stamped on auto-generated
// half-day leaves by AttendanceRuleFinalizer (see the request-form pickers,
// which offer only Personal/Medical).
export type LeaveType = "Personal" | "Medical" | "Attendance"
// The subset a user may actually request. "Attendance" is excluded by design.
export type RequestableLeaveType = Exclude<LeaveType, "Attendance">
// Which half of the shift a requested half-day leave takes off.
export type HalfDaySession = "first" | "second"

export interface LeaveRequest {
  id: string
  staffId: number
  staffName: string
  leaveType: LeaveType
  startDate: string
  endDate: string
  numberOfDays: number
  /** Set only on a staff-requested half-day (numberOfDays 0.5, one date). */
  halfDaySession?: HalfDaySession | null
  reason: string
  status: LeaveStatus
  approvedAt?: string | null
  approvedBy?: string | null
  approvedByName?: string | null
  rejectionReason?: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  /** Server-computed: the caller may cancel this approved leave now (it hasn't started yet). */
  canCancel?: boolean
  delegatedTo?: number | null
  delegatedAt?: string | null
  canApprove: boolean
  isExemptionEligible?: boolean
  isExempted?: boolean | null
  exemptedBy?: string | null
  exemptedAt?: string | null
  exemptionReason?: string | null
  createdAt: string
}

export interface LeaveStatsOverview {
  total: number
  byStatus: { pending: number; approved: number; rejected: number; cancelled?: number }
  byType: { personal: number; medical: number }
  currentMonth: number
}

export interface LeaveBalance {
  staffId: number
  name: string
  totalLeavePerYear: number
  /** Entitlement minus everything used. Goes negative once the allowance is spent. */
  leaveBalance: number
  /** Approved leave only - excludes pending leave and no-show days. */
  leaveUsedThisYear: number
  leaveUsedThisMonth: number
  /** Everything drawing on the allowance: approved + pending leave + no-show days. */
  totalRequestedThisYear: number
  totalRequestedThisMonth: number
  /** Absences with no leave requested. Already included in totalRequestedThisYear. */
  noShowDaysThisYear: number
  recommendedMonthlyLimit: number
  /** What payroll pays for: 1 day accrues monthly, unused days carry forward, resets each January. */
  paidLeave?: {
    balance: number
    carriedForward: number
    accruedThisMonth: number
    usedThisMonth: number
  }
}

/** One staff member's paid leave as of today (all figures in days). */
export interface StaffPaidLeaveBalance {
  staffId: number
  name: string
  balance: number
  carriedForward: number
  accruedThisMonth: number
  usedThisMonth: number
  accruedThisYear: number
  usedThisYear: number
}

export interface PaidLeaveBalances {
  asOf: string // YYYY-MM-DD
  staff: StaffPaidLeaveBalance[]
}

export type MeetingAttendanceStatus = "present" | "absent" | "excused"

export interface Meeting {
  _id: string
  title: string
  date: string
  endTime?: string | null
  notes?: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface MeetingAttendanceEntry {
  staffId: number
  staffName: string
  status: MeetingAttendanceStatus
  reason?: string | null
}

export interface MeetingHistoryEntry {
  meeting: Meeting
  status: MeetingAttendanceStatus
  reason?: string | null
}

export type AppearanceItemKey = "uniform" | "socks_banyan" | "hair_beard_moustache"

export interface AppearanceRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: AppearanceItemKey[]
  issues?: AppearanceItemKey[]
  remarks?: string | null
  markedAt?: string | null
}

export interface TodayAppearance {
  date: string
  count: number
  badCount: number
  staff: AppearanceRecord[]
}

export type CleaningItemKey = "cleanliness"

export interface CleaningRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: CleaningItemKey[]
  issues?: CleaningItemKey[]
  remarks?: string | null
  markedAt?: string | null
}

export type WelcomingCustomerItemKey = "no_greeting" | "no_smile" | "ignored_customer"

export interface WelcomingCustomerRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: WelcomingCustomerItemKey[]
  issues?: WelcomingCustomerItemKey[]
  remarks?: string | null
  markedAt?: string | null
}

export interface TodayWelcomingCustomer {
  date: string
  count: number
  badCount: number
  staff: WelcomingCustomerRecord[]
}

export interface TodayCleaning {
  date: string
  count: number
  badCount: number
  staff: CleaningRecord[]
}

export type CustomerDealingItemKey = "poor_customer_dealing"

export interface CustomerDealingRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: CustomerDealingItemKey[]
  issues?: CustomerDealingItemKey[]
  remarks?: string | null
  markedAt?: string | null
}

export interface TodayCustomerDealing {
  date: string
  count: number
  badCount: number
  staff: CustomerDealingRecord[]
}

export type CustomerQuotationFollowupItemKey = "missed_followup"

export interface CustomerQuotationFollowupRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: CustomerQuotationFollowupItemKey[]
  issues?: CustomerQuotationFollowupItemKey[]
  remarks?: string | null
  markedAt?: string | null
}

export interface TodayCustomerQuotationFollowup {
  date: string
  count: number
  badCount: number
  staff: CustomerQuotationFollowupRecord[]
}

export interface DailyCheckCategoryDef {
  category: string
  label: string
  apiBasePath: string
  violations: string[]
  note?: string
}

export type DailyCheckCategoriesByDepartment = Record<string, DailyCheckCategoryDef[]>

// department -> scoring role -> categories (leader roles only listed for departments that have them)
export type DailyCheckCategoriesByRubric = Record<string, Partial<Record<ScoringRole, DailyCheckCategoryDef[]>>>

export interface DailyCheckCategoryRecord {
  staffId: number
  staffName: string
  date?: string
  status?: "ok" | "bad"
  violations?: string[]
  issues?: string[]
  remarks?: string | null
  markedAt?: string | null
}

export interface TodayDailyCheckCategory {
  date: string
  count: number
  badCount: number
  staff: DailyCheckCategoryRecord[]
}

export interface MonthlyDailyCheckIssue {
  staffId: number
  /** YYYY-MM-DD, IST */
  date: string
  category: string
  violations: string[]
  remarks: string | null
}

export interface MonthlyDailyCheck {
  /** YYYY-MM */
  month: string
  issues: MonthlyDailyCheckIssue[]
}

export interface ScoreBreakdownItem {
  rule: string
  category: string
  earned: number
  possible: number
  metrics: { name: string; value: number; contribution: number }[]
  passed: boolean
  explanation: string
}

export interface StaffScore {
  _id: string
  staffId: number
  staffName: string
  month: string
  year: number
  monthNumber: number
  totalScore: number
  maxPossibleScore: number
  percentageScore: number
  breakdown: ScoreBreakdownItem[]
  calculatedAt: string
  calculatedBy: string
  remarks: string | null
}

export interface MonthlyScoresData {
  month: string
  count: number
  scores: StaffScore[]
}

// Shared shape of the Store leader-rubric criteria (all flat daily checks)
export interface DailyCheckRuleConfig {
  enabled: boolean
  maxPoints: number
  mode?: ScoringRuleMode
  pointsPerBadDay?: number
}

export interface ScoringConfig {
  _id: string
  month: string
  role?: ScoringRole
  year: number
  monthNumber: number
  /** @deprecated superseded by timeKeeping, kept for older config documents */
  attendance?: {
    maxLateCases: number
    pointsIfNoLate: number
    penaltyIfExceeds: number
    lateThresholdMinutes: number
  }
  /** @deprecated superseded by attendanceLeave, kept for older config documents */
  leaves?: {
    maxAllowedPerMonth: number
    pointsIfWithinLimit: number
    penaltyIfExceeds: number
  }
  timeKeeping?: {
    maxLateCases: number
    pointsIfWithinLimit: number
    penaltyIfExceeds: number
    mode?: "flat" | "perExcess"
    pointsPerExtraCase?: number
  }
  attendanceLeave?: {
    casual?: {
      maxAllowedPerMonth: number
      pointsIfWithinLimit: number
      penaltyIfExceeds: number
      pointsPerExtraLeave?: number
    }
    medical?: {
      maxAllowedPerMonth: number
      penaltyIfExceeds: number
      pointsPerExtraLeave?: number
    }
    mode?: "flat" | "perExcess"
  }
  appearance?: {
    enabled: boolean
    pointsPerViolation: number
    maxPoints: number
    mode?: ScoringRuleMode
    violations: string[]
  }
  cleaning?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  welcomingCustomer?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  customerDealing?: {
    enabled: boolean
    maxPoints: number
    pointsPerBadFeedback?: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  customerQuotationFollowup?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadMark: number
  }
  meeting?: {
    enabled: boolean
    maxPoints: number
    maxMissedAllowed: number
  }
  extraPerformance?: {
    pointsPerPerformance: number
    maxPointsAllowed: number
  }
  testimonial?: {
    pointsPerTestimonial: number
    maxPointsAllowed: number
  }
  stockMaintenance?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  salesReturnHandling?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  wastage?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  stockTaking?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  workflowStatus?: {
    enabled: boolean
    maxPoints: number
    mode?: ScoringRuleMode
    pointsPerBadDay?: number
  }
  displayShuffling?: DailyCheckRuleConfig
  deadStockSales?: DailyCheckRuleConfig
  hardwareReportSubmission?: DailyCheckRuleConfig
  showroomCleanliness?: DailyCheckRuleConfig
  productKnowledgeTraining?: DailyCheckRuleConfig
  customerExperience?: DailyCheckRuleConfig
  dailyReportCollection?: DailyCheckRuleConfig
  quotationMonitoring?: DailyCheckRuleConfig
  packingBillCrossCheck?: DailyCheckRuleConfig
  isActive: boolean
}

export type ScoringRuleMode = "flat" | "perDay"

export type ScoringDepartmentName = "Store" | "Plywood Godown" | "Glass Godown" | "Hardware"

export interface ScoringRubricRule {
  ruleKey: string
  category: string
  maxPoints: number
}

export type ScoringRubricByDepartment = Record<string, ScoringRubricRule[]>

// department -> scoring role -> rubric
export type ScoringRubricByRole = Record<string, Partial<Record<ScoringRole, ScoringRubricRule[]>>>

export type ScoringConfigUpdatePayload = { month: string; department: string; role?: ScoringRole } & Partial<
  Omit<ScoringConfig, "_id" | "year" | "monthNumber" | "isActive" | "month" | "role">
>

export type ExtraPerformanceStatus = "pending" | "approved" | "rejected"
export type ExtraPerformanceCategory =
  | "Training"
  | "Process Improvement"
  | "Customer Excellence"
  | "Team Leadership"
  | "Other"

export interface ExtraPerformance {
  _id: string
  staffId: number
  staffName: string
  month: string
  year: number
  monthNumber: number
  title: string
  description: string
  date: string
  category: ExtraPerformanceCategory
  status: ExtraPerformanceStatus
  points: number
  approvedBy: string | null
  approvedAt: string | null
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

export interface ExtraPerformanceStats {
  total: number
  approved: number
  pending: number
  rejected: number
}

// ─── Testimonials ─────────────────────────────────────────────────────────────

export type TestimonialStatus = "pending" | "approved" | "rejected"

export interface Testimonial {
  _id: string
  reviewerUserId: number
  reviewerName: string
  revieweeUserId: number
  revieweeName: string
  month: string
  year: number
  monthNumber: number
  message: string
  status: TestimonialStatus
  points: number
  approvedBy: string | null
  approvedAt: string | null
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

export interface TestimonialStats {
  total: number
  approved: number
  pending: number
  rejected: number
}

// ─── Customer Feedback ─────────────────────────────────────────────────────────

export interface FeedbackQuestion {
  _id: string
  text: string
  isActive: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export type FeedbackRequestStatus = "pending" | "completed" | "expired"

export interface FeedbackSnapshotQuestion {
  questionId: string
  text: string
}

export interface FeedbackAnswer {
  questionId: string
  answer: boolean
}

export interface FeedbackRequest {
  _id: string
  token: string
  staffId: number
  staffUserId: number
  staffName?: string | null
  ledgerId: number
  customerName: string
  customerMobile: string
  status: FeedbackRequestStatus
  questions: FeedbackSnapshotQuestion[]
  answers?: FeedbackAnswer[]
  device?: {
    fingerprint?: string
    ipAddress?: string
    userAgent?: string
  }
  flagged: boolean
  flagReason?: string
  sentAt: string
  completedAt?: string
  expiresAt: string
  createdAt: string
  updatedAt: string
}

// ─── Payment velocity ─────────────────────────────────────────────────────────

export interface PaymentVelocityCustomer {
  ledger_id: number
  name: string
  mobile: string | null
  avg_days_to_clear: number
  total_debt_amount: number
  total_cleared_amount: number
  cleared_pct: number
  outstanding_balance: number
  outstanding_dr_cr: "Dr" | "Cr"
  last_payment_date: string | null
  last_payment_amount: number | null
  days_since_last_payment: number | null
  is_new?: boolean
  created_at?: string
}

export interface PaymentVelocityResponse {
  success: boolean
  pagination: BillsPagination
  data: PaymentVelocityCustomer[]
  summary: {
    customers_ranked: number
    company_avg_days_to_clear: number | null
  }
}

export type PaymentVelocitySortBy = "avg_days_to_clear" | "total_debt_amount" | "total_cleared_amount" | "cleared_pct" | "outstanding_balance" | "days_since_last_payment"
export type SortOrder = "asc" | "desc"

export interface PaymentVelocityParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: PaymentVelocitySortBy
  order?: SortOrder
}

// ─── Retention ───────────────────────────────────────────────────────────────

export type RetentionStatus = "active" | "at_risk" | "churned" | "never_purchased"

export interface RetentionCustomer {
  ledger_id: number
  name: string
  mobile: string | null
  status: RetentionStatus
  days_since_last_purchase: number | null
  total_purchases: number
  first_purchase_date: string | null
  last_purchase_date: string | null
  outstanding_balance: number
  outstanding_dr_cr: "Dr" | "Cr"
  is_new?: boolean
  created_at?: string
  on_hold?: boolean
  hold_reason?: string | null
  held_by_staff_name?: string | null
  held_at?: string | null
}

export interface RetentionResponse {
  success: boolean
  pagination: BillsPagination
  data: RetentionCustomer[]
  filters: {
    activeDays: number
    churnedDays: number
    status: RetentionStatus | "all"
  }
  summary: {
    total_customers: number
    active: number
    at_risk: number
    churned: number
    never_purchased: number
    active_pct: number
    churn_pct: number
  }
}

export type RetentionSortBy = "last_purchase_date" | "days_since_last_purchase" | "total_purchases" | "outstanding_balance" | "created_at"

export interface RetentionParams {
  page?: number
  limit?: number
  search?: string
  status?: RetentionStatus | "all"
  activeDays?: number
  churnedDays?: number
  sortBy?: RetentionSortBy
  order?: SortOrder
}

export interface CreateFollowupPayload {
  customerId: string
  customerName: string
  staffId: number
  userId?: number
  staffName: string
  loggedAt?: string
  contactMethod: ContactMethod
  outcome: FollowUpOutcome
  promisedAmount?: number | null
  promisedDate?: string | null
  nextFollowUpDate?: string | null
  quickRemarks?: string[]
  freeTextRemark?: string | null
  disputeDetails?: string | null
}

export type SalaryStructureStatus = "pending" | "active" | "approved" | "rejected"

export interface SalaryStructure {
  id: string
  staffId: number
  staffName?: string
  basicPay: number
  incentives: number
  effectiveFrom: string
  status: SalaryStructureStatus
  proposedBy?: string | null
  proposedByName?: string | null
  approvedBy?: string | null
  approvedByName?: string | null
  approvedAt?: string | null
  rejectionReason?: string | null
  createdAt: string
}

export interface SalaryStructureResponse {
  active: SalaryStructure | null
  pending: SalaryStructure[]
}

export interface PayslipDeductionDetail {
  date: string
  type: "absent" | "half-day"
  reason: string
  days: number
  /** Portion of `days` covered by paid leave - not deducted. */
  paidLeaveDays?: number
  amount: number
}

export interface PayslipIncentiveDetail {
  reason: string
  amount: number
  source: IncentiveSource
}

export interface PayslipOvertimeDetail {
  date: string
  minutes: number
  /** Weekly off day or public holiday - paid at the off-day multiplier. */
  isOffDay: boolean
  multiplier: number
  amount: number
}

export interface PayslipBreakExcessDetail {
  date: string
  minutes: number
  amount: number
}

export interface PayslipEarlyCheckoutDetail {
  date: string
  minutes: number
  amount: number
}

/** One day's late arrival. Only the minutes past the threshold are charged. */
export interface PayslipLateArrivalDetail {
  date: string
  /** How late they actually were. */
  lateMinutes?: number
  /** Charged minutes - lateMinutes past the threshold. */
  minutes: number
  amount: number
}

export interface PayslipPenaltyDetail {
  reason: string
  amount: number
  imposedBy: string
}

export interface Payslip {
  id: string
  staffId: number
  staffName?: string
  month: number
  year: number
  basicPay: number
  /** Basic pay after attendance deductions, before incentives. */
  basicPayEarned: number
  incentives: number
  incentiveDetails: PayslipIncentiveDetail[]
  /** Attendance-driven deductions only (absence + half-day). */
  deductionAmount: number
  deductionDetails: PayslipDeductionDetail[]
  /** Paid-leave balance for the month - absent on payslips from before paid leave. */
  paidLeaveOpening?: number
  paidLeaveAccrued?: number
  paidLeaveUsed?: number
  paidLeaveClosing?: number
  /** December only: the year-end paid-leave balance paid out. Added to gross. */
  leaveEncashmentDays?: number
  leaveEncashmentAmount?: number
  hourlyRate?: number
  overtimeMinutes?: number
  overtimeDetails?: PayslipOvertimeDetail[]
  overtimePay?: number
  /** Overtime still awaiting approval at generation - not paid. */
  pendingOvertimeMinutes?: number
  breakExcessMinutes?: number
  breakExcessDetails?: PayslipBreakExcessDetail[]
  /** Comes off overtime first, then basic - never incentives. */
  breakExcessDeduction?: number
  waivedBreakExcessMinutes?: number
  earlyCheckoutMinutes?: number
  earlyCheckoutDetails?: PayslipEarlyCheckoutDetail[]
  /** Comes out of whatever basic + overtime break excess left - never incentives. */
  earlyCheckoutDeduction?: number
  /** Per-minute charge for arriving late past the negligible threshold; half-days excluded. */
  lateArrivalDeduction?: number
  lateArrivalMinutes?: number
  lateArrivalDetails?: PayslipLateArrivalDetail[]
  penaltyAmount: number
  penaltyDetails: PayslipPenaltyDetail[]
  advanceDeducted: number
  grossPay: number
  netPay: number
  /** True when generated before the month ended - covers only up to periodEnd. */
  isPartial: boolean
  periodEnd: string
  /** 'generated' is a regenerable draft; 'finalized' (approved) and 'paid' lock the month. */
  status: PayslipStatus
  generatedAt: string
  approvedAt?: string
  /** Past days never checked out of, as of generation - approval is refused while any remain. */
  missedCheckoutDates?: string[]
}

/** Missed checkouts for a month across staff with an active salary structure (staffId = user_id). */
export interface MissedCheckoutsResult {
  totalDays: number
  staff: { staffId: number; staffName: string; dates: string[] }[]
}

export type PayslipStatus = "generated" | "finalized" | "paid"

/** Read-only month-to-date projection - never a persisted payroll record. */
export interface PayrollPreview {
  staffId: number
  staffName: string
  month: number
  year: number
  basicPay: number
  basicPayEarned: number
  incentives: number
  incentiveDetails: PayslipIncentiveDetail[]
  deductionAmount: number
  deductionDetails: PayslipDeductionDetail[]
  hourlyRate: number
  overtimeMinutes: number
  overtimeDetails: PayslipOvertimeDetail[]
  overtimePay: number
  pendingOvertimeMinutes: number
  breakExcessMinutes: number
  breakExcessDetails: PayslipBreakExcessDetail[]
  breakExcessDeduction: number
  waivedBreakExcessMinutes: number
  earlyCheckoutMinutes: number
  earlyCheckoutDetails: PayslipEarlyCheckoutDetail[]
  earlyCheckoutDeduction: number
  /** Per-minute charge for arriving late past the negligible threshold; half-days excluded. */
  lateArrivalDeduction: number
  lateArrivalMinutes: number
  lateArrivalDetails: PayslipLateArrivalDetail[]
  penaltyAmount: number
  penaltyDetails: PayslipPenaltyDetail[]
  advanceDeducted: number
  /** Paid-leave balance for the month - absent on payslips from before paid leave. */
  paidLeaveOpening?: number
  paidLeaveAccrued?: number
  paidLeaveUsed?: number
  paidLeaveClosing?: number
  /** December only: the year-end paid-leave balance paid out. Added to gross. */
  leaveEncashmentDays?: number
  leaveEncashmentAmount?: number
  unpaidAbsenceDays: number
  halfDays: number
  daysInMonth: number
  perDayPay: number
  grossPay: number
  netPay: number
  isPartial: boolean
  isPreview: true
  /** Past days never checked out of - must be fixed before the month's payroll can be approved. */
  missedCheckoutDates: string[]
  asOf: string
  /** Payroll for this month is approved - nothing more can change it. */
  payrollAlreadyGenerated: boolean
  projected: {
    basicPayEarned: number
    grossPay: number
    netPay: number
  }
}

export type IncentiveSource = "manual" | "auto"

export interface SalaryIncentive {
  id: string
  staffId: number
  staffName?: string
  month: number
  year: number
  amount: number
  reason: string
  source: IncentiveSource
  ruleKey?: string | null
  createdBy: string
  createdAt: string
}

export interface SalaryPenalty {
  id: string
  staffId: number
  staffName?: string
  month: number
  year: number
  amount: number
  reason: string
  createdBy: string
  isRevoked: boolean
  revokedBy?: string | null
  revokedAt?: string | null
  revokeReason?: string | null
  createdAt: string
}

export type SalaryAdvanceStatus = "pending" | "approved" | "rejected" | "paid"

export interface GenerateAllPayrollResultItem {
  staffId: number
  success: boolean
  error?: string | null
  payslip?: Payslip | null
}

export interface GenerateAllPayrollResult {
  totalStaff: number
  generated: number
  failed: number
  /** Staff whose overtime was still pending at generation - it goes unpaid. */
  pendingOvertime?: { staffId: number; staffName: string; pendingOvertimeMinutes: number }[]
  results: GenerateAllPayrollResultItem[]
}

export interface SalaryAdvance {
  id: string
  staffId: number
  staffName?: string
  amount: number
  daysWorkedAtRequest: number
  status: SalaryAdvanceStatus
  requestedAt: string
  approvedBy?: string | null
  approvedByName?: string | null
  approvedAt?: string | null
  rejectionReason?: string | null
}

// ─── Work scheduling ─────────────────────────────────────────────────────────

export type WorkStatus = "pending" | "in_progress" | "completed" | "cancelled"
export type WorkPriority = "low" | "normal" | "high"
export type RecurrenceFrequency = "none" | "daily" | "weekly" | "monthly"

export interface WorkRecurrence {
  frequency: RecurrenceFrequency
  interval: number
  daysOfWeek: number[]
  dayOfMonth: number | null
  until: string | null
}

export interface WorkStatusEvent {
  status: WorkStatus
  note: string | null
  byStaffId: number
  /** Resolved server-side; null when the staff row is gone. */
  byName?: string | null
  at: string
}

/** A progress note the assignee posted while the work was open. */
export interface WorkNote {
  _id: string
  text: string
  byStaffId: number
  byName?: string | null
  at: string
}

/** A single occurrence - what an assignee actually works on. */
export interface WorkAssignment {
  _id: string
  scheduleId: string
  assigneeStaffId: number
  assignedByStaffId: number
  /**
   * Resolved server-side. Null only when the staff row is gone - the
   * assignable-staff list can't cover every assignee (deactivated, role
   * changed, or outside the viewer's assign matrix), so the API stamps it.
   */
  assigneeName?: string | null
  assignedByName?: string | null
  title: string
  description: string | null
  priority: WorkPriority
  dueDate: string
  deadline: string
  status: WorkStatus
  statusHistory: WorkStatusEvent[]
  /** Absent on payloads from before notes existed. */
  notes?: WorkNote[]
  completionNote: string | null
  startedAt: string | null
  completedAt: string | null
  isLate: boolean
  createdAt?: string
  updatedAt?: string
}

/** The work definition, including its recurrence rule. */
export interface WorkScheduleResponse {
  _id: string
  title: string
  description: string | null
  assigneeStaffId: number
  assignedByStaffId: number
  assignedByRole: string
  priority: WorkPriority
  startDate: string
  dueTime: string | null
  recurrence: WorkRecurrence
  isActive: boolean
  lastGeneratedDate: string | null
  createdAt?: string
  updatedAt?: string
}

export interface AssignableStaff {
  staffId: number
  name: string
  role: UserRole
  departmentId?: string
}

export interface AssignableStaffResponse {
  success: boolean
  count: number
  allowedRoles: UserRole[]
  data: AssignableStaff[]
}

export interface WorkAssignmentListResponse {
  success: boolean
  count: number
  data: WorkAssignment[]
}

export interface WorkScheduleListResponse {
  success: boolean
  count: number
  data: WorkScheduleResponse[]
}

export interface WorkSummary {
  staffId: number
  from: string
  to: string
  total: number
  completed: number
  late: number
  pending: number
  cancelled: number
  onTimeRate: number
  completionRate: number
}

// ─── Sales Collection ────────────────────────────────────────────────────────
// Per sales executive: a month's bills and what was collected towards them
// within the window (backend BillCollectionAllocator decides which bill each
// payment paid). Manager/superAdmin only.

export interface SalesCollectionExecutive {
  /** `staff:<id>`, `name:<rowbest name>` or `unscraped` */
  key: string
  name: string
  staffId: number | null
  /** false for Super Admin, unmatched names and unscraped bills */
  isStaff: boolean
}

export interface SalesCollectionStaffRow extends SalesCollectionExecutive {
  bills: number
  customers: number
  sales: number
  collected: number
  sharedCollected: number
  sharedReceipts: number
  /** collected x incentiveRate; 0 when not a staff member */
  incentive: number
}

export interface SalesCollectionSummary {
  month: string
  windowDays: number
  incentiveRate: number
  windowClosesOn: string
  windowOpen: boolean
  totals: {
    bills: number
    customers: number
    sales: number
    collected: number
    incentive: number
    /** Every receipt dated in the month - the month's cash in. Optional until the backend is deployed. */
    received?: number
    receivedForMonthBills?: number
    receivedForOlder?: number
  }
  staff: SalesCollectionStaffRow[]
  /** Left out of everything above: customers excluded from incentives. Optional until the backend is deployed. */
  excluded?: { customers: number; sales: number; collected: number; received: number }
}

export interface SalesCollectionReceiptShare {
  executiveKey: string
  executiveName: string
  billVoucherId: number
  billNumber: string | null
  billDate: string
  amount: number
}

export interface SalesCollectionBillReceipt {
  voucherId: number
  voucherNumber: string | null
  date: string
  receiptAmount: number
  allocated: number
  shares: SalesCollectionReceiptShare[]
  isShared: boolean
}

export interface SalesCollectionBill {
  voucherId: number
  voucherNumber: string | null
  date: string
  ledgerId: number
  customerName: string
  amount: number
  collected: number
  pending: number
  windowEndsOn: string
  windowOpen: boolean
  receipts: SalesCollectionBillReceipt[]
}

export interface SalesCollectionDetail {
  month: string
  windowDays: number
  incentiveRate: number
  windowClosesOn: string
  windowOpen: boolean
  executive: SalesCollectionStaffRow
  bills: SalesCollectionBill[]
}
