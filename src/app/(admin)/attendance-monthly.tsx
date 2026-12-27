import { useState, useMemo, useCallback, useEffect } from "react"
import { View, FlatList, StyleSheet, Pressable, Modal, TextInput, ScrollView } from "react-native"
import { useLocalSearchParams } from "expo-router"
import { useQueryClient } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight, ChevronDown, Search, X, Users, AlertTriangle, Pencil, Clock, LogOut } from "lucide-react-native"
import moment from "moment"
import BackButton from "../../components/shared/BackButton"
import DrawerMenuButton from "../../components/shared/DrawerMenuButton"
import RefreshButton from "../../components/shared/RefreshButton"
import AnimatedListItem from "../../components/shared/AnimatedListItem"
import AttendanceListSkeleton from "../../components/shared/AttendanceListSkeleton"
import Collapsible from "../../components/shared/Collapsible"
import Popup from "../../components/shared/Popup"
import StatusFilterTile from "../../components/shared/StatusFilterTile"
import AppText from "../../components/ui/AppText"
import AppCard from "../../components/ui/AppCard"
import AppButton from "../../components/ui/AppButton"
import EditSessionsModal from "../../components/attendance/EditSessionsModal"
import OvertimeApprovalModal from "../../components/attendance/OvertimeApprovalModal"
import OvertimeBadge from "../../components/attendance/OvertimeBadge"
import OvertimeDecisionChip from "../../components/attendance/OvertimeDecisionChip"
import { EditedFlag, EditedFooter, SessionEditNote, editMarksFor, EDIT_COLOR } from "../../components/attendance/EditedBadge"
import { useTheme } from "../../providers/ThemeProvider"
import { useTablet } from "../../hooks/useTablet"
import { spacing, radii, colors as palette } from "../../constants/theme"
import { useStaff, useCurrentStaff } from "../../hooks/useStaff"
import { useRole } from "../../hooks/useRole"
import { useMonthlyAttendance } from "../../hooks/useMonthlyAttendance"
import useAuthStore from "../../stores/useAuthStore"
import useLastVisitedStaffStore from "../../stores/useLastVisitedStaffStore"
import { attendanceService } from "../../services/attendanceService"
import { statusColor, formatWorkHours, computeSessionGaps } from "../../components/attendance/helpers"
import { sharedStyles } from "../../components/attendance/styles"
import { toTitleCase } from "../../utils/helpers"
import type { AttendanceRecord, MonthlyAttendanceDay, MonthlyAttendanceSummary, StaffResponse } from "../../types"

const CURRENT_MONTH = moment().format("YYYY-MM")

// EditSessionsModal / OvertimeApprovalModal / the OT chip all speak
// AttendanceRecord (the daily-page shape). A monthly day carries the same
// fields minus the staff identity, which lives on the response envelope, so
// reusing those components is a matter of pairing the two rather than
// building month-specific copies.
function toAttendanceRecord(
  day: MonthlyAttendanceDay,
  staffId: number,
  staffName: string,
): AttendanceRecord {
  return {
    staffId,
    staffName,
    sessionCount: day.sessionCount,
    sessions: day.sessions,
    totalWorkHours: day.totalWorkHours,
    totalBreakTime: day.totalBreakTime,
    pendingOvertimeMinutes: day.pendingOvertimeMinutes,
    approvedOvertimeMinutes: day.approvedOvertimeMinutes,
    overtimeApprovalStatus: day.overtimeApprovalStatus,
    lateMinutes: day.lateMinutes,
    break: {
      minutes: day.breakMinutes,
      allowanceMinutes: day.breakAllowanceMinutes,
      excessMinutes: day.breakExcessMinutes,
    },
    status: day.status ?? "absent",
    lastEdit: day.lastEdit ?? null,
    editCount: day.editCount ?? 0,
  }
}

// ─── day-type presentation ──────────────────────────────────────────────────

// A day with no attendance document at all is the one worth chasing, so it
// gets the warning treatment rather than reading as a quiet blank like an
// off day or holiday does.
/** Mirrors the backend's LATE_NEGLIGIBLE_THRESHOLD_MINUTES: below this, a late arrival doesn't count. */
const LATE_COUNT_MIN_MINUTES = 6

function dayLabel(day: MonthlyAttendanceDay): { label: string; color: string; muted: boolean } {
  if (day.dayType === "no-record") return { label: "No record", color: palette.error.default, muted: false }
  if (day.dayType === "holiday") return { label: day.holidayName ?? "Holiday", color: palette.info.default, muted: true }
  if (day.dayType === "off-day") return { label: "Off day", color: palette.neutral[500], muted: true }
  if (day.dayType === "future") return { label: "—", color: palette.neutral[500], muted: true }
  if (day.isOnLeave) return { label: day.leaveType ? toTitleCase(day.leaveType) : "On leave", color: palette.info.default, muted: false }
  const status = day.status ?? "absent"
  const label = status === "half-day" ? "Half-day" : toTitleCase(status)
  return { label, color: statusColor(status), muted: false }
}

// ─── summary ────────────────────────────────────────────────────────────────

function SummaryTile({ label, value, color }: { label: string; value: string; color?: string }) {
  const { colors } = useTheme()
  return (
    <View style={styles.summaryTile}>
      <AppText variant="heading3" style={{ color: color ?? (colors.text.primary as string) }}>{value}</AppText>
      <AppText variant="caption" color="tertiary">{label}</AppText>
    </View>
  )
}

function MonthSummary({
  summary, lateUsed, lateGrace, activeFilter, onToggleFilter,
}: {
  summary: MonthlyAttendanceSummary
  lateUsed: number | null
  lateGrace: number
  activeFilter: DayFilter | null
  onToggleFilter: (filter: DayFilter) => void
}) {
  const { colors } = useTheme()
  const statusFilterOn = activeFilter != null && activeFilter !== "pendingOvertime" && activeFilter !== "missedCheckout"
  const flags: { key: string; label: string; color: string }[] = []
  // Three-day lateness rule: past the grace, every late day is a half-day.
  if (lateUsed != null && lateUsed > 0)
    flags.push({
      key: "lateCount",
      label: lateUsed > lateGrace ? `${lateUsed} late days (${lateUsed - lateGrace} half-day)` : `${lateUsed}/${lateGrace} late days used`,
      color: lateUsed >= lateGrace ? palette.error.default : palette.warning.default,
    })
  if (summary.noRecordDays > 0)
    flags.push({ key: "noRecord", label: `${summary.noRecordDays} day${summary.noRecordDays > 1 ? "s" : ""} with no record`, color: palette.error.default })
  if (summary.missedCheckoutDays > 0)
    flags.push({ key: "missed", label: `${summary.missedCheckoutDays} missed checkout${summary.missedCheckoutDays > 1 ? "s" : ""}`, color: palette.error.default })
  if (summary.totalPendingOvertimeMinutes > 0)
    flags.push({ key: "otPending", label: `${formatWorkHours(summary.totalPendingOvertimeMinutes / 60)} OT pending`, color: palette.warning.default })
  if (summary.totalBreakExcessMinutes > 0)
    flags.push({ key: "break", label: `${summary.totalBreakExcessMinutes}m over break`, color: palette.warning.default })
  if (summary.totalEarlyCheckoutMinutes > 0)
    flags.push({ key: "early", label: `${formatWorkHours(summary.totalEarlyCheckoutMinutes / 60)} early checkout`, color: palette.warning.default })
  if (summary.totalLateMinutes > 0)
    flags.push({ key: "late", label: `${formatWorkHours(summary.totalLateMinutes / 60)} late total`, color: palette.warning.default })

  return (
    <AppCard elevation="sm" style={{ marginBottom: spacing[3] }}>
      <View style={styles.summaryRow}>
        <StatusFilterTile label="Present" count={summary.presentDays} color={palette.success.default} active={activeFilter === "present"} dimmed={statusFilterOn && activeFilter !== "present"} onPress={() => onToggleFilter("present")} />
        <StatusFilterTile label="Late" count={summary.lateDays} color={palette.warning.default} active={activeFilter === "late"} dimmed={statusFilterOn && activeFilter !== "late"} onPress={() => onToggleFilter("late")} />
        <StatusFilterTile label="Half-day" count={summary.halfDayDays} color={palette.info.default} active={activeFilter === "halfDay"} dimmed={statusFilterOn && activeFilter !== "halfDay"} onPress={() => onToggleFilter("halfDay")} />
        <StatusFilterTile label="Absent" count={summary.absentDays} color={palette.error.default} active={activeFilter === "absent"} dimmed={statusFilterOn && activeFilter !== "absent"} onPress={() => onToggleFilter("absent")} />
        <StatusFilterTile label="Leave" count={summary.onLeaveDays} color={palette.neutral[500]} active={activeFilter === "leave"} dimmed={statusFilterOn && activeFilter !== "leave"} onPress={() => onToggleFilter("leave")} />
      </View>
      <View style={[styles.summaryDivider, { backgroundColor: colors.border as string }]} />
      <View style={styles.summaryRow}>
        <SummaryTile label="Worked" value={formatWorkHours(summary.totalWorkHours)} />
        <SummaryTile label="Approved OT" value={formatWorkHours(summary.totalApprovedOvertimeMinutes / 60)} color={palette.success.default} />
        <SummaryTile label="Working days" value={String(summary.workingDays)} />
        <SummaryTile label="Off days" value={String(summary.offDays)} />
      </View>
      {flags.length > 0 && (
        <View style={styles.flagRow}>
          {flags.map((f) => (
            <View key={f.key} style={[styles.flagPill, { backgroundColor: f.color + "18", borderColor: colors.border as string }]}>
              <AppText variant="caption" style={{ color: f.color, fontSize: 11 }}>{f.label}</AppText>
            </View>
          ))}
        </View>
      )}
    </AppCard>
  )
}

// ─── day row ────────────────────────────────────────────────────────────────

/** Small toggle button in a day row: accent while available, neutral once applied ("… · undo"). */
function DayActionButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  const tint = (active ? colors.text.secondary : colors.accent) as string
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 2, bottom: 2, left: 6, right: 6 }}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.dayAction,
        {
          borderColor: active ? (colors.border as string) : tint,
          backgroundColor: active ? colors.background.secondary : tint + "1a",
          opacity: pressed ? 0.6 : 1,
        },
      ]}
    >
      <AppText variant="caption" style={{ color: tint, fontSize: 11 }} numberOfLines={1}>{label}</AppText>
    </Pressable>
  )
}

function DayRow({
  day, record, canEdit, onEdit, canDecideOvertime, onApproveOvertime, onRejectOvertime, onToggleBreakWaiver,
  lateGrace, onToggleLateExemption, onToggleLatePermission,
}: {
  day: MonthlyAttendanceDay
  record: AttendanceRecord
  canEdit: boolean
  onEdit: (day: MonthlyAttendanceDay) => void
  canDecideOvertime: boolean
  onApproveOvertime: (day: MonthlyAttendanceDay) => void
  onRejectOvertime: (day: MonthlyAttendanceDay) => void
  onToggleBreakWaiver: (day: MonthlyAttendanceDay) => void
  lateGrace: number
  onToggleLateExemption: (day: MonthlyAttendanceDay) => void
  onToggleLatePermission: (day: MonthlyAttendanceDay) => void
}) {
  const { colors } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const { label, color, muted } = dayLabel(day)
  const hasSessions = day.sessions.length > 0
  const canExpand = hasSessions || !!record.lastEdit
  const gaps = useMemo(() => computeSessionGaps(day.sessions), [day.sessions])
  const { bySession: editMarks } = editMarksFor(record)
  const isWeekend = moment(day.date).day() === 0

  const attention = day.dayType === "no-record" || day.hasMissedCheckout
  const showOtChip = canDecideOvertime && day.overtimeApprovalStatus === "pending" && day.pendingOvertimeMinutes > 0

  // Three-day lateness rule. Exempt: any late day (>= 6 min). Permission:
  // only matters past 30 min, so offer it on such days and on days not
  // worked yet (granted in advance).
  const isLateDay = day.lateMinutes >= LATE_COUNT_MIN_MINUTES
  const lateRuleActions = canDecideOvertime && day.lateRuleApplies && !day.isOffDay
  const canExempt = lateRuleActions && day.dayType === "working" && isLateDay
  const notWorkedYet = day.dayType === "future" || (day.dayType === "no-record" && day.date === moment().format("YYYY-MM-DD"))
  const canPermit = lateRuleActions && (notWorkedYet || day.lateMinutes > 30 || day.latePermission)
  const lateTag = !day.lateRuleApplies || !isLateDay
    ? null
    : day.lateExempt
      ? "exempt"
      : day.lateCountNumber != null
        ? `${day.lateCountNumber}/${lateGrace}`
        : null

  return (
    <View style={[styles.dayCard, { borderColor: attention ? palette.error.default + "55" : (colors.border as string), backgroundColor: colors.surface }]}>
      <Pressable
        onPress={() => canExpand && setExpanded((v) => !v)}
        style={styles.dayHeader}
        disabled={!canExpand}
      >
        {/* date */}
        <View style={styles.dayDate}>
          <AppText variant="bodyMedium" style={{ color: isWeekend ? colors.text.tertiary : colors.text.primary }}>
            {moment(day.date).format("DD")}
          </AppText>
          <AppText variant="caption" color="tertiary">{moment(day.date).format("ddd")}</AppText>
        </View>

        {/* status */}
        <View style={styles.dayStatus}>
          <View style={[styles.statusDot, { backgroundColor: color, opacity: muted ? 0.5 : 1 }]} />
          <AppText variant="caption" style={{ color: muted ? colors.text.tertiary : color }} numberOfLines={1}>
            {label}
          </AppText>
        </View>

        {/* in / out span */}
        <View style={styles.daySpan}>
          {hasSessions ? (
            <AppText variant="caption" color="secondary" numberOfLines={1}>
              {moment(day.sessions[0].checkIn).format("h:mm A")}
              {" – "}
              {day.sessions[day.sessions.length - 1].checkOut
                ? moment(day.sessions[day.sessions.length - 1].checkOut!).format("h:mm A")
                : day.hasMissedCheckout ? "no checkout" : "still in"}
            </AppText>
          ) : (
            <AppText variant="caption" color="tertiary">—</AppText>
          )}
        </View>

        {/* hours */}
        <View style={styles.dayHours}>
          <AppText variant="caption" style={{ color: colors.text.primary }}>
            {day.totalWorkHours != null ? formatWorkHours(day.totalWorkHours) : "—"}
          </AppText>
          {day.lateMinutes > 0 && (
            <AppText variant="caption" style={{ color: palette.warning.default, fontSize: 10 }}>
              {day.lateMinutes}m late{lateTag ? ` · ${lateTag}` : ""}{day.latePermission ? " · permitted" : ""}
            </AppText>
          )}
          {day.lateMinutes === 0 && day.latePermission && (
            <AppText variant="caption" style={{ color: colors.text.tertiary, fontSize: 10 }}>
              late permitted
            </AppText>
          )}
          <OvertimeBadge record={record} hidePending={showOtChip} />
          {showOtChip && (
            <OvertimeDecisionChip
              record={record}
              onApprove={() => onApproveOvertime(day)}
              onReject={() => onRejectOvertime(day)}
            />
          )}
          {/* Break excess is deducted from pay unless waived here; off days
              have no allowance, so nothing to deduct or waive. */}
          {day.breakExcessMinutes > 0 && (
            <AppText
              variant="caption"
              style={{
                color: day.breakExcessWaived ? colors.text.tertiary : palette.warning.default,
                fontSize: 10,
                textDecorationLine: day.breakExcessWaived ? "line-through" : "none",
              }}
            >
              {day.breakExcessMinutes}m over break
            </AppText>
          )}
          {/* Deducted from pay; no waiver - a valid reason is handled by editing the session. */}
          {day.earlyCheckoutMinutes > 0 && (
            <AppText variant="caption" style={{ color: palette.warning.default, fontSize: 10 }}>
              {day.earlyCheckoutMinutes}m early out
            </AppText>
          )}
          <EditedFlag record={record} small />
          {day.breakExcessMinutes > 0 && !day.isOffDay && canDecideOvertime && (
            <DayActionButton
              label={day.breakExcessWaived ? "Waived · undo" : "Waive"}
              active={!!day.breakExcessWaived}
              onPress={() => onToggleBreakWaiver(day)}
            />
          )}
          {canExempt && (
            <DayActionButton
              label={day.lateExempt ? "Late exempt · undo" : "Exempt late"}
              active={!!day.lateExempt}
              onPress={() => onToggleLateExemption(day)}
            />
          )}
          {canPermit && (
            <DayActionButton
              label={day.latePermission ? "Permitted · undo" : "Permit late"}
              active={!!day.latePermission}
              onPress={() => onToggleLatePermission(day)}
            />
          )}
        </View>

        {/* markers */}
        <View style={styles.dayMarkers}>
          {attention && <AlertTriangle size={13} color={palette.error.default} strokeWidth={2} />}
          {canEdit && (
            <Pressable onPress={() => onEdit(day)} hitSlop={8}>
              <Pencil size={15} color={colors.accent} strokeWidth={2} />
            </Pressable>
          )}
          {canExpand && (
            <ChevronDown
              size={15}
              color={colors.text.tertiary}
              strokeWidth={2}
              style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}
            />
          )}
        </View>
      </Pressable>

      {canExpand && (
        <Collapsible expanded={expanded}>
          <View style={[styles.sessionBlock, { borderTopColor: colors.border as string }]}>
            {day.sessions.map((session, idx) => {
              const gapAfter = gaps.find((g) => g.startTime === session.checkOut)
              const mark = editMarks.get(session.sessionNumber)
              return (
                <View key={session.sessionNumber} style={{ gap: spacing[2] }}>
                  <View style={sharedStyles.timelineRow}>
                    <View style={sharedStyles.timelineLeft}>
                      <View style={[sharedStyles.sessionDot, { backgroundColor: color }]} />
                      <AppText variant="caption" color="tertiary">Session {session.sessionNumber}</AppText>
                    </View>
                    <View style={sharedStyles.timelineTimes}>
                      <AppText variant="caption" style={{ color: mark?.inWas !== undefined || mark?.added ? EDIT_COLOR : colors.text.primary }}>
                        {moment(session.checkIn).format("h:mm A")}
                      </AppText>
                      <View style={[sharedStyles.timeDash, { backgroundColor: colors.border as string }]} />
                      {session.checkOut ? (
                        <AppText variant="caption" style={{ color: mark?.outWas !== undefined || mark?.added ? EDIT_COLOR : colors.text.primary }}>
                          {moment(session.checkOut).format("h:mm A")}
                        </AppText>
                      ) : session.autoClosed ? (
                        <AppText variant="caption" style={{ color: palette.warning.default }}>Auto-closed</AppText>
                      ) : (
                        <AppText variant="caption" style={{ color: palette.success.default }}>Still in</AppText>
                      )}
                      {session.workHours != null && (
                        <AppText variant="caption" color="tertiary" style={{ marginLeft: spacing[2] }}>
                          {formatWorkHours(session.workHours)}
                        </AppText>
                      )}
                    </View>
                  </View>

                  <SessionEditNote mark={mark} indent={108 + spacing[2]} />

                  {gapAfter && idx < day.sessions.length - 1 && (
                    <View style={sharedStyles.timelineRow}>
                      <View style={sharedStyles.timelineLeft}>
                        <View style={[sharedStyles.sessionDot, { backgroundColor: colors.text.tertiary as string }]} />
                        <AppText variant="caption" color="tertiary">Break</AppText>
                      </View>
                      <View style={sharedStyles.timelineTimes}>
                        <AppText variant="caption" color="tertiary">
                          {formatWorkHours(gapAfter.minutes / 60)}
                        </AppText>
                      </View>
                    </View>
                  )}
                </View>
              )
            })}

            {day.breakMinutes != null && (
              <AppText variant="caption" color="tertiary">
                Break total {day.breakMinutes}m of {day.breakAllowanceMinutes}m allowed
                {day.breakExcessMinutes > 0 ? ` · ${day.breakExcessMinutes}m over` : ""}
              </AppText>
            )}
            {day.notes && (
              <AppText variant="caption" style={{ color: palette.warning.default }}>{day.notes}</AppText>
            )}
            <EditedFooter record={record} />
          </View>
        </Collapsible>
      )}
    </View>
  )
}

// ─── staff picker ───────────────────────────────────────────────────────────

function StaffPicker({
  visible, staff, currentId, onSelect, onClose,
}: {
  visible: boolean
  staff: StaffResponse[]
  currentId: number | null
  onSelect: (s: StaffResponse) => void
  onClose: () => void
}) {
  const { colors } = useTheme()
  const [q, setQ] = useState("")
  const filtered = q.trim()
    ? staff.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
    : staff

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalBox, { backgroundColor: colors.background.primary, borderColor: colors.border as string }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <AppText variant="bodyMedium">Select staff</AppText>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={18} color={colors.text.tertiary} strokeWidth={1.75} />
            </Pressable>
          </View>
          <View style={[styles.searchBox, { borderColor: colors.border as string, backgroundColor: colors.background.secondary }]}>
            <Search size={14} color={colors.text.tertiary} strokeWidth={1.75} />
            <TextInput
              style={[styles.searchInput, { color: colors.text.primary as string }]}
              placeholder="Search staff..."
              placeholderTextColor={colors.text.tertiary as string}
              value={q}
              onChangeText={setQ}
              autoFocus
            />
          </View>
          <ScrollView style={{ maxHeight: 340 }}>
            {filtered.map((s) => {
              const active = s.id === currentId
              return (
                <Pressable
                  key={s.id}
                  onPress={() => { onSelect(s); setQ("") }}
                  style={[styles.staffOption, active && { backgroundColor: colors.accent + "18" }]}
                >
                  <AppText variant="body" style={{ color: active ? colors.accent : colors.text.primary }}>
                    {toTitleCase(s.name)}
                  </AppText>
                  {active && <AppText variant="caption" color="accent">Current</AppText>}
                </Pressable>
              )
            })}
            {filtered.length === 0 && (
              <AppText variant="caption" color="tertiary" style={{ padding: spacing[4], textAlign: "center" }}>
                No staff found
              </AppText>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

// ─── filters ────────────────────────────────────────────────────────────────

type DayFilter = "pendingOvertime" | "missedCheckout" | "present" | "late" | "halfDay" | "absent" | "leave"

const EMPTY_FILTER_MESSAGE: Record<DayFilter, string> = {
  pendingOvertime: "No overtime awaiting approval this month.",
  missedCheckout: "No missed checkouts this month.",
  present: "No present days this month.",
  late: "No late days this month.",
  halfDay: "No half-days this month.",
  absent: "No absent days this month.",
  leave: "No leave days this month.",
}

function isDayFilter(value: string | undefined): value is DayFilter {
  return value != null && Object.keys(EMPTY_FILTER_MESSAGE).includes(value)
}

/** Buckets a day exactly as the backend's monthly summary counts it, so a filtered list matches its tile. */
function matchesStatusFilter(day: MonthlyAttendanceDay, filter: DayFilter): boolean {
  if (day.isOnLeave) return filter === "leave"
  return day.status === (filter === "halfDay" ? "half-day" : filter)
}

/**
 * A previous day someone didn't check out of: either the stale-session job
 * already force-closed it (hasMissedCheckout), or a session is still open
 * because the job hasn't run yet. Today is excluded - an open session there
 * just means they're still in.
 */
function isMissedCheckout(day: MonthlyAttendanceDay): boolean {
  if (day.date >= moment().format("YYYY-MM-DD")) return false
  return day.hasMissedCheckout || day.sessions.some((s) => !s.checkOut)
}

/** Toggle chip for the day list; hidden while there's nothing to filter to, unless already active. */
function FilterChip({
  label,
  count,
  icon: Icon,
  tone,
  active,
  onPress,
}: {
  label: string
  count: number
  icon: React.ComponentType<any>
  tone: string
  active: boolean
  onPress: () => void
}) {
  const { colors } = useTheme()
  if (!active && count === 0) return null
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.filterChip,
        active
          ? { backgroundColor: tone + "22", borderColor: tone }
          : { backgroundColor: colors.background.secondary, borderColor: colors.border as string },
      ]}
    >
      <Icon size={14} color={active ? tone : colors.text.tertiary} strokeWidth={2} />
      <AppText variant="caption" style={{ color: active ? tone : colors.text.secondary }}>
        {label} · {count}
      </AppText>
      {active && <X size={12} color={tone} strokeWidth={2.5} />}
    </Pressable>
  )
}

// ─── screen ─────────────────────────────────────────────────────────────────

export default function MonthlyAttendanceScreen() {
  const { colors } = useTheme()
  const { isTablet } = useTablet()
  const { isHR, isAdmin } = useRole()
  // staffId is Staff.id; userId (Users.user_id) is what salary pages link with.
  const params = useLocalSearchParams<{ staffId?: string; userId?: string; month?: string; filter?: string }>()

  const { currentStaff } = useCurrentStaff()
  const { data: staffData } = useStaff()
  const eligibleStaff = useMemo(
    () => (staffData?.data ?? [])
      .filter((s) => s.isEligibleForAttendance !== false)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [staffData?.data],
  )

  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(
    params.staffId != null ? Number(params.staffId) : null,
  )
  const [month, setMonth] = useState(() =>
    params.month && moment(params.month, "YYYY-MM", true).isValid() && params.month <= CURRENT_MONTH
      ? params.month
      : CURRENT_MONTH,
  )
  const [editMode, setEditMode] = useState(false)
  const [dayFilter, setDayFilter] = useState<DayFilter | null>(
    isDayFilter(params.filter) ? params.filter : null,
  )
  const [editTarget, setEditTarget] = useState<MonthlyAttendanceDay | null>(null)
  const [otApprovalTarget, setOtApprovalTarget] = useState<MonthlyAttendanceDay | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Default to the staff member this user last viewed, or the first eligible
  // one (first visit, or that person has since left) so the page isn't empty.
  const authUserId = useAuthStore((s) => s.user?.user_id)
  const storedStaffId = useLastVisitedStaffStore((s) => (authUserId != null ? s.byUser[authUserId] : undefined))
  const setLastVisited = useLastVisitedStaffStore((s) => s.setLastVisited)
  const lastVisitedId = eligibleStaff.find((s) => s.id === storedStaffId)?.id ?? null
  const linkedStaffId = params.userId != null
    ? eligibleStaff.find((s) => s.user_id === Number(params.userId))?.id ?? null
    : null
  const activeStaffId = selectedStaffId ?? linkedStaffId ?? lastVisitedId ?? eligibleStaff[0]?.id ?? null
  const activeStaff = eligibleStaff.find((s) => s.id === activeStaffId) ?? null

  // Remember staff that were picked or linked to, not the fallback default.
  const visitedStaffId = selectedStaffId ?? linkedStaffId
  useEffect(() => {
    if (authUserId != null && visitedStaffId != null) setLastVisited(authUserId, visitedStaffId)
  }, [authUserId, visitedStaffId, setLastVisited])

  const { data, isLoading, isError, refetch, isRefetching } = useMonthlyAttendance(activeStaffId, month)
  const monthly = data?.data

  // Session edits and overtime decisions change what the salary screens show
  // (missed checkouts, pending overtime), so refresh those too, not just this list.
  const queryClient = useQueryClient()
  const handleSaved = useCallback(() => {
    refetch()
    queryClient.invalidateQueries({ queryKey: ["salary-missed-checkouts"] })
    queryClient.invalidateQueries({ queryKey: ["salary-preview"] })
  }, [refetch, queryClient])
  // Same test DayRow uses for its approve/reject chip.
  const pendingOtDays = (monthly?.days ?? []).filter(
    (d) => d.overtimeApprovalStatus === "pending" && d.pendingOvertimeMinutes > 0,
  )
  const missedCheckoutDays = (monthly?.days ?? []).filter(isMissedCheckout)
  const visibleDays =
    dayFilter === "pendingOvertime" ? pendingOtDays
    : dayFilter === "missedCheckout" ? missedCheckoutDays
    : dayFilter ? (monthly?.days ?? []).filter((d) => matchesStatusFilter(d, dayFilter))
    : monthly?.days ?? []
  const toggleDayFilter = (filter: DayFilter) => setDayFilter((f) => (f === filter ? null : filter))

  // Reaching this screen at all already requires superAdmin/manager/hr (the
  // (admin) layout redirects anyone else, and the API re-checks), so the only
  // extra rule to enforce here is the self-edit block: AttendanceEditPolicy
  // rejects editing or approving your own record whatever your role.
  const isNotSelf = !!currentStaff && activeStaffId !== currentStaff.id
  const canDecide = (isAdmin || isHR) && isNotSelf
  const canEditDays = editMode && isNotSelf

  const handleApproveOvertime = useCallback((day: MonthlyAttendanceDay) => {
    setOtApprovalTarget(day)
  }, [])

  const handleRejectOvertime = useCallback(
    async (day: MonthlyAttendanceDay) => {
      if (activeStaffId == null) return
      try {
        await attendanceService.decideOvertime(activeStaffId, day.date, false)
        refetch()
      } catch (e) {
        setActionError(
          e instanceof Error && e.message
            ? e.message
            : `Could not reject overtime for ${moment(day.date).format("D MMM")}. Please try again.`,
        )
      }
    },
    [activeStaffId, refetch],
  )

  const handleToggleBreakWaiver = useCallback(
    async (day: MonthlyAttendanceDay) => {
      if (activeStaffId == null) return
      try {
        await attendanceService.setBreakExcessWaiver(activeStaffId, day.date, !day.breakExcessWaived)
        refetch()
      } catch (e) {
        setActionError(
          e instanceof Error && e.message
            ? e.message
            : `Could not update the break waiver for ${moment(day.date).format("D MMM")}. Please try again.`,
        )
      }
    },
    [activeStaffId, refetch],
  )

  const handleToggleLateExemption = useCallback(
    async (day: MonthlyAttendanceDay) => {
      if (activeStaffId == null) return
      try {
        await attendanceService.setLateExemption(activeStaffId, day.date, !day.lateExempt)
        refetch()
      } catch (e) {
        setActionError(
          e instanceof Error && e.message
            ? e.message
            : `Could not update the late exemption for ${moment(day.date).format("D MMM")}. Please try again.`,
        )
      }
    },
    [activeStaffId, refetch],
  )

  const handleToggleLatePermission = useCallback(
    async (day: MonthlyAttendanceDay) => {
      if (activeStaffId == null) return
      try {
        await attendanceService.setLatePermission(activeStaffId, day.date, !day.latePermission)
        refetch()
      } catch (e) {
        setActionError(
          e instanceof Error && e.message
            ? e.message
            : `Could not update late permission for ${moment(day.date).format("D MMM")}. Please try again.`,
        )
      }
    },
    [activeStaffId, refetch],
  )

  // Highest place in the month's late count = late days used so far.
  const lateUsed = useMemo(() => {
    const days = monthly?.days ?? []
    if (!days.some((d) => d.lateRuleApplies)) return null
    return days.reduce((max, d) => Math.max(max, d.lateCountNumber ?? 0), 0)
  }, [monthly])
  const lateGrace = monthly?.lateGraceCount ?? 3

  const isCurrentMonth = month === CURRENT_MONTH
  const goPrevMonth = useCallback(() => {
    setMonth((m) => moment(m, "YYYY-MM").subtract(1, "month").format("YYYY-MM"))
  }, [])
  const goNextMonth = useCallback(() => {
    setMonth((m) => {
      if (m === CURRENT_MONTH) return m
      return moment(m, "YYYY-MM").add(1, "month").format("YYYY-MM")
    })
  }, [])

  return (
    <View style={[styles.screen, { backgroundColor: colors.background.primary }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        {!isTablet && (isHR ? <DrawerMenuButton /> : <BackButton />)}
        <View style={{ flex: 1 }}>
          <AppText variant="heading3">Monthly Attendance</AppText>
          <AppText variant="caption" color="tertiary">Day-by-day record with sessions</AppText>
        </View>
        <RefreshButton onPress={() => refetch()} isRefreshing={isRefetching} />
        {isNotSelf && (
          <Pressable onPress={() => setEditMode((v) => !v)} style={{ padding: spacing[2] }} hitSlop={8}>
            <Pencil size={22} color={editMode ? colors.accent : colors.text.tertiary} strokeWidth={1.75} />
          </Pressable>
        )}
      </View>

      {/* Staff + month selectors */}
      <View style={[styles.controls, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={[styles.staffPill, { backgroundColor: colors.background.secondary, borderColor: colors.border as string }]}
        >
          <Users size={16} color={colors.text.tertiary} strokeWidth={1.75} />
          <AppText variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
            {activeStaff ? toTitleCase(activeStaff.name) : "Select staff"}
          </AppText>
          <ChevronDown size={16} color={colors.text.tertiary} strokeWidth={2} />
        </Pressable>

        <View style={styles.monthNav}>
          <Pressable onPress={goPrevMonth} hitSlop={10} style={[styles.monthArrow, { backgroundColor: colors.background.secondary }]}>
            <ChevronLeft size={18} color={colors.text.secondary} strokeWidth={2} />
          </Pressable>
          <View style={[styles.monthPill, { backgroundColor: isCurrentMonth ? colors.accentSubtle : colors.background.secondary }]}>
            <AppText variant="bodyMedium" style={{ color: isCurrentMonth ? colors.accent : colors.text.primary }}>
              {moment(month, "YYYY-MM").format("MMMM YYYY")}
            </AppText>
          </View>
          <Pressable
            onPress={goNextMonth}
            hitSlop={10}
            disabled={isCurrentMonth}
            style={[styles.monthArrow, { backgroundColor: colors.background.secondary, opacity: isCurrentMonth ? 0.35 : 1 }]}
          >
            <ChevronRight size={18} color={colors.text.secondary} strokeWidth={2} />
          </Pressable>
        </View>

        <FilterChip
          label="Pending overtime"
          count={pendingOtDays.length}
          icon={Clock}
          tone={palette.warning.default}
          active={dayFilter === "pendingOvertime"}
          onPress={() => toggleDayFilter("pendingOvertime")}
        />
        <FilterChip
          label="Missed checkout"
          count={missedCheckoutDays.length}
          icon={LogOut}
          tone={palette.error.default}
          active={dayFilter === "missedCheckout"}
          onPress={() => toggleDayFilter("missedCheckout")}
        />
      </View>

      {/* Day list */}
      {isLoading ? (
        <AttendanceListSkeleton />
      ) : isError ? (
        <View style={styles.center}>
          <AppText color="secondary">Couldn't load this month's attendance.</AppText>
        </View>
      ) : activeStaffId == null ? (
        <View style={styles.center}>
          <AppText color="tertiary">Select a staff member to see their month.</AppText>
        </View>
      ) : (
        <FlatList
          data={visibleDays}
          keyExtractor={(day) => day.date}
          renderItem={({ item, index }) => (
            <AnimatedListItem index={index}>
              <DayRow
                day={item}
                record={toAttendanceRecord(item, monthly!.staffId, monthly!.staffName)}
                canEdit={canEditDays}
                onEdit={setEditTarget}
                canDecideOvertime={canDecide}
                onApproveOvertime={handleApproveOvertime}
                onRejectOvertime={handleRejectOvertime}
                onToggleBreakWaiver={handleToggleBreakWaiver}
                lateGrace={lateGrace}
                onToggleLateExemption={handleToggleLateExemption}
                onToggleLatePermission={handleToggleLatePermission}
              />
            </AnimatedListItem>
          )}
          ListHeaderComponent={monthly ? (
            <MonthSummary
              summary={monthly.summary}
              lateUsed={lateUsed}
              lateGrace={lateGrace}
              activeFilter={dayFilter}
              onToggleFilter={toggleDayFilter}
            />
          ) : null}
          contentContainerStyle={styles.listContent}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListEmptyComponent={
            <View style={styles.center}>
              <AppText color="tertiary">
                {dayFilter ? EMPTY_FILTER_MESSAGE[dayFilter] : "No days to show for this month."}
              </AppText>
            </View>
          }
        />
      )}

      <StaffPicker
        visible={pickerOpen}
        staff={eligibleStaff}
        currentId={activeStaffId}
        onSelect={(s) => { setSelectedStaffId(s.id); setPickerOpen(false) }}
        onClose={() => setPickerOpen(false)}
      />

      {editTarget && monthly && (
        <EditSessionsModal
          record={toAttendanceRecord(editTarget, monthly.staffId, monthly.staffName)}
          date={editTarget.date}
          onClose={() => setEditTarget(null)}
          onSaved={handleSaved}
        />
      )}

      {otApprovalTarget && monthly && (
        <OvertimeApprovalModal
          record={toAttendanceRecord(otApprovalTarget, monthly.staffId, monthly.staffName)}
          date={otApprovalTarget.date}
          onClose={() => setOtApprovalTarget(null)}
          onSaved={handleSaved}
        />
      )}

      {actionError && (
        <Popup title="Action failed" onClose={() => setActionError(null)}>
          <AppText color="secondary">{actionError}</AppText>
          <View style={{ marginTop: spacing[4] }}>
            <AppButton label="Close" onPress={() => setActionError(null)} />
          </View>
        </Popup>
      )}
    </View>
  )
}

// ─── styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: spacing[12],
    paddingBottom: spacing[4],
    paddingHorizontal: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing[3],
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  staffPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 190,
    flexGrow: 1,
    maxWidth: 280,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  monthArrow: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1] + 2,
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  monthPill: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radii.full,
    minWidth: 150,
    alignItems: "center",
  },

  listContent: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[20],
    gap: spacing[2],
  },

  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  summaryTile: {
    flex: 1,
    minWidth: 64,
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing[1],
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing[3],
  },
  flagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    marginTop: spacing[3],
  },
  flagPill: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },

  dayCard: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
  },
  dayDate: {
    width: 38,
    alignItems: "center",
  },
  dayStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    width: 104,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  daySpan: {
    flex: 1,
    minWidth: 110,
  },
  dayHours: {
    alignItems: "flex-end",
    gap: 1,
    minWidth: 76,
  },
  dayAction: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 28,
    marginTop: spacing[1],
    paddingHorizontal: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1,
  },
  dayMarkers: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    width: 52,
    justifyContent: "flex-end",
  },
  sessionBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    gap: spacing[3],
  },

  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[16],
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBox: {
    width: 360,
    maxHeight: 480,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    margin: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Geist_400Regular",
    padding: 0,
    ...({ outlineStyle: "none" } as object),
  },
  staffOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
})
