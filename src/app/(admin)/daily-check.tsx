import React, { useState, useMemo, useEffect, useRef } from "react"
import { View, FlatList, ScrollView, ActivityIndicator, StyleSheet, Pressable, useWindowDimensions, Modal, Platform } from "react-native"
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker"
import { useQuery, useQueries, useMutation, useQueryClient } from "@tanstack/react-query"
import { Check, X, AlertCircle, Search, XCircle, ChevronLeft, ChevronRight, LayoutGrid, Table, StickyNote, CalendarDays } from "lucide-react-native"
import moment from "moment"
import Toast from "react-native-toast-message"
import BackButton from "../../components/shared/BackButton"
import AppText from "../../components/ui/AppText"
import AppCard from "../../components/ui/AppCard"
import AppInput from "../../components/ui/AppInput"
import AppButton from "../../components/ui/AppButton"
import { useTheme } from "../../providers/ThemeProvider"
import { useTablet } from "../../hooks/useTablet"
import { spacing, colors as palette, radii } from "../../constants/theme"
import { attendanceService } from "../../services/attendanceService"
import { dailyCheckCategoryService, createCategoryService } from "../../services/dailyCheckCategoryService"
import { useDepartments } from "../../hooks/useDepartments"
import MonthPickerModal from "../../components/shared/MonthPickerModal"
import StaffMonthlyView, { type StaffMonthlyRecord } from "../../components/daily-check/StaffMonthlyView"
import { humanizeViolationKey } from "../../utils/helpers"
import type { DailyCheckCategoryDef, TodayDailyCheckCategory } from "../../types"

const UNASSIGNED_DEPARTMENT = "Other"
const PINNED_DEPARTMENT = "Store"

interface StaffDailyCheck {
  staffId: number
  staffName: string
  categories: DailyCheckCategoryDef[]
  violationsByCategory: Record<string, string[]>
  remarksByCategory: Record<string, string>
}

// ─── ChipsSection ───────────────────────────────────────────────────────────

function ChipsSection({
  title,
  items,
  activeKeys,
  isUpdating,
  onToggle,
  disabled,
  disabledNote,
  remarks,
  onRemarksChange,
  onRemarksSave,
}: {
  title: string
  items: { key: string; label: string }[]
  activeKeys: string[]
  isUpdating: boolean
  onToggle: (key: string) => void
  disabled?: boolean
  disabledNote?: string
  remarks: string
  onRemarksChange: (remarks: string) => void
  onRemarksSave: (remarks: string, violations?: string[]) => void
}) {
  const { colors } = useTheme()
  const [draftRemarks, setDraftRemarks] = useState(remarks)
  const [notesOpen, setNotesOpen] = useState(false)
  const [pendingToggleKey, setPendingToggleKey] = useState<string | null>(null)
  useEffect(() => setDraftRemarks(remarks), [remarks])
  const isAllOk = activeKeys.length === 0
  const hasRemarks = remarks.trim().length > 0

  // The API rejects a violation with no remark, so a toggle that would create
  // one opens the notes popover instead of firing a request that cannot succeed.
  function handleChipPress(key: string) {
    if (isUpdating) return
    const wouldBeActive = activeKeys.includes(key) ? activeKeys.filter((k) => k !== key) : [...activeKeys, key]
    if (wouldBeActive.length > 0 && !hasRemarks) {
      setPendingToggleKey(key)
      setDraftRemarks(remarks)
      setNotesOpen(true)
      return
    }
    onToggle(key)
  }

  function closeNotes() {
    setPendingToggleKey(null)
    setNotesOpen(false)
  }

  // What the violation state will be once a pending chip toggle is applied.
  const pendingKeys = pendingToggleKey
    ? activeKeys.includes(pendingToggleKey)
      ? activeKeys.filter((k) => k !== pendingToggleKey)
      : [...activeKeys, pendingToggleKey]
    : activeKeys
  const willHaveIssues = pendingKeys.length > 0

  if (disabled) {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="bodySmall" color="secondary">
            {title}
          </AppText>
        </View>
        <View style={[styles.chipsRow, { borderTopColor: colors.border }]}>
          <AppText variant="bodySmall" color="tertiary" style={{ fontStyle: "italic" }}>
            {disabledNote ?? "Not applicable"}
          </AppText>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText variant="bodyMedium" color="secondary">
          {title}
        </AppText>
        <View style={styles.sectionHeaderRight}>
          {isAllOk ? (
            <View style={[styles.badge, { backgroundColor: palette.success.default + "18" }]}>
              <Check size={13} color={palette.success.default} strokeWidth={2.5} />
              <AppText variant="bodySmall" style={{ color: palette.success.default }}>
                OK
              </AppText>
            </View>
          ) : (
            <View style={[styles.badge, { backgroundColor: palette.error.default + "18" }]}>
              <AlertCircle size={13} color={palette.error.default} strokeWidth={2} />
              <AppText variant="bodySmall" style={{ color: palette.error.default }}>
                {activeKeys.length} issue{activeKeys.length > 1 ? "s" : ""}
              </AppText>
            </View>
          )}
          <Pressable
            onPress={() => setNotesOpen(true)}
            hitSlop={8}
            style={[
              styles.notesButton,
              { borderColor: hasRemarks ? colors.accent : colors.border, backgroundColor: hasRemarks ? colors.accent + "14" : "transparent" },
            ]}
          >
            <StickyNote size={13} color={hasRemarks ? colors.accent : colors.text.tertiary} strokeWidth={2} />
          </Pressable>
        </View>
      </View>
      <View style={[styles.chipsRow, { borderTopColor: colors.border }]}>
        {items.map((item) => {
          const isBad = activeKeys.includes(item.key)
          const chipColor = isBad ? palette.error.default : palette.success.default
          return (
            <Pressable
              key={item.key}
              onPress={() => handleChipPress(item.key)}
              disabled={isUpdating}
              style={({ pressed, hovered }: any) => [
                styles.chip,
                {
                  backgroundColor: chipColor + "14",
                  borderColor: chipColor + (pressed || hovered ? "" : "80"),
                  opacity: isUpdating ? 0.5 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              {isBad ? (
                <X size={15} color={chipColor} strokeWidth={2.5} />
              ) : (
                <Check size={15} color={chipColor} strokeWidth={2.5} />
              )}
              <AppText variant="bodySmall" style={{ color: chipColor }}>
                {item.label}
              </AppText>
            </Pressable>
          )
        })}
      </View>

      {notesOpen ? (
        <Modal transparent animationType="fade" onRequestClose={closeNotes} visible={notesOpen}>
          <Pressable style={styles.sheetModalBackdrop} onPress={closeNotes}>
            <Pressable
              style={[styles.sheetPopover, { backgroundColor: colors.background.primary, borderColor: colors.border }]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.sheetPopoverHeader}>
                <AppText variant="heading3">{title}</AppText>
                {!willHaveIssues ? (
                  <View style={[styles.badge, { backgroundColor: palette.success.default + "18" }]}>
                    <Check size={13} color={palette.success.default} strokeWidth={2.5} />
                    <AppText variant="bodySmall" style={{ color: palette.success.default }}>OK</AppText>
                  </View>
                ) : (
                  <View style={[styles.badge, { backgroundColor: palette.error.default + "18" }]}>
                    <AlertCircle size={13} color={palette.error.default} strokeWidth={2} />
                    <AppText variant="bodySmall" style={{ color: palette.error.default }}>
                      {pendingKeys.length} issue{pendingKeys.length > 1 ? "s" : ""}
                    </AppText>
                  </View>
                )}
              </View>
              <AppText variant="bodySmall" color="secondary" style={{ marginBottom: spacing[2] }}>
                {willHaveIssues ? "Remarks (required)" : "Remarks"}
              </AppText>
              <AppInput
                placeholder="Add a note..."
                value={draftRemarks}
                onChangeText={setDraftRemarks}
                editable={!isUpdating}
              />
              <AppButton
                label="Save"
                size="md"
                onPress={() => {
                  onRemarksChange(draftRemarks)
                  onRemarksSave(draftRemarks, pendingKeys)
                  closeNotes()
                }}
                disabled={isUpdating || (willHaveIssues && draftRemarks.trim().length === 0)}
                style={{ marginTop: spacing[3] }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  )
}

// ─── StaffDailyCheckCard ──────────────────────────────────────────────────────

function StaffDailyCheckCard({
  record,
  isUpdating,
  onToggle,
  onRemarksChange,
  onRemarksSave,
}: {
  record: StaffDailyCheck
  isUpdating: (category: string) => boolean
  onToggle: (category: string, key: string) => void
  onRemarksChange: (category: string, remarks: string) => void
  onRemarksSave: (category: string, remarks: string, violations?: string[]) => void
}) {
  const { colors } = useTheme()
  const isAllOk = record.categories.every((c) => (record.violationsByCategory[c.category] ?? []).length === 0)
  const initials = record.staffName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()

  const statusColor = isAllOk ? palette.success.default : palette.error.default
  const anyUpdating = record.categories.some((c) => isUpdating(c.category))

  return (
    <AppCard elevation="sm" style={[styles.staffCard]}>
      <View style={styles.nameRow}>
        <View style={[styles.avatar, { backgroundColor: statusColor + "1f" }]}>
          <AppText variant="bodyMedium" style={{ color: statusColor }}>
            {initials}
          </AppText>
        </View>
        <AppText variant="bodyMedium" style={styles.staffName}>
          {record.staffName}
        </AppText>
        {anyUpdating ? (
          <ActivityIndicator size="small" color={colors.accent} />
        ) : isAllOk ? (
          <View style={[styles.badge, { backgroundColor: palette.success.default + "18" }]}>
            <Check size={13} color={palette.success.default} strokeWidth={2.5} />
            <AppText variant="bodySmall" style={{ color: palette.success.default }}>
              All OK
            </AppText>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: palette.error.default + "18" }]}>
            <AlertCircle size={13} color={palette.error.default} strokeWidth={2} />
            <AppText variant="bodySmall" style={{ color: palette.error.default }}>
              Issues
            </AppText>
          </View>
        )}
      </View>

      {record.categories.map((category) => (
        <ChipsSection
          key={category.category}
          title={category.label}
          items={category.violations.map((v) => ({ key: v, label: humanizeViolationKey(v) }))}
          activeKeys={record.violationsByCategory[category.category] ?? []}
          isUpdating={isUpdating(category.category)}
          onToggle={(key) => onToggle(category.category, key)}
          disabled={Boolean(category.note)}
          disabledNote={category.note}
          remarks={record.remarksByCategory[category.category] ?? ""}
          onRemarksChange={(remarks) => onRemarksChange(category.category, remarks)}
          onRemarksSave={(remarks, violations) => onRemarksSave(category.category, remarks, violations)}
        />
      ))}
    </AppCard>
  )
}

// ─── SheetView ────────────────────────────────────────────────────────────────

const SHEET_NAME_COL_WIDTH = 180
const SHEET_CATEGORY_COL_WIDTH = 150
const SHEET_ROW_HEIGHT = 52

function SheetCategoryCell({
  category,
  activeKeys,
  isUpdating,
  isOpen,
  onOpen,
  onClose,
  onToggle,
  remarks,
  onRemarksChange,
  onRemarksSave,
}: {
  category: DailyCheckCategoryDef
  activeKeys: string[]
  isUpdating: boolean
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onToggle: (keys: string[]) => void
  remarks: string
  onRemarksChange: (remarks: string) => void
  onRemarksSave: (remarks: string) => void
}) {
  const { colors } = useTheme()
  const [draftRemarks, setDraftRemarks] = useState(remarks)
  const [draftKeys, setDraftKeys] = useState(activeKeys)
  useEffect(() => setDraftRemarks(remarks), [remarks])
  useEffect(() => {
    if (isOpen) {
      setDraftRemarks(remarks)
      setDraftKeys(activeKeys)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  if (category.note) {
    return (
      <View style={[styles.sheetCell, { width: SHEET_CATEGORY_COL_WIDTH, borderColor: colors.border }]}>
        <AppText variant="caption" color="tertiary" style={{ fontStyle: "italic" }} numberOfLines={1}>
          {category.note}
        </AppText>
      </View>
    )
  }

  const isOk = activeKeys.length === 0
  const cellColor = isOk ? palette.success.default : palette.error.default

  return (
    <View style={[styles.sheetCell, { width: SHEET_CATEGORY_COL_WIDTH, borderColor: colors.border }]}>
      <Pressable
        onPress={onOpen}
        disabled={isUpdating}
        style={({ pressed }) => [
          styles.sheetCellButton,
          {
            backgroundColor: cellColor + (pressed ? "22" : "14"),
            borderColor: cellColor + "80",
            opacity: isUpdating ? 0.5 : 1,
          },
        ]}
      >
        {isUpdating ? (
          <ActivityIndicator size="small" color={cellColor} />
        ) : isOk ? (
          <Check size={16} color={cellColor} strokeWidth={2.5} />
        ) : (
          <>
            <X size={16} color={cellColor} strokeWidth={2.5} />
            <AppText variant="bodySmall" style={{ color: cellColor }}>
              {activeKeys.length}
            </AppText>
          </>
        )}
      </Pressable>

      {isOpen ? (
        <Modal transparent animationType="fade" onRequestClose={onClose} visible={isOpen}>
          <Pressable style={styles.sheetModalBackdrop} onPress={onClose}>
            <Pressable
              style={[styles.sheetPopover, { backgroundColor: colors.background.primary, borderColor: colors.border }]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.sheetPopoverHeader}>
                <AppText variant="heading3">
                  {category.label}
                </AppText>
                {draftKeys.length === 0 ? (
                  <View style={[styles.badge, { backgroundColor: palette.success.default + "18" }]}>
                    <Check size={13} color={palette.success.default} strokeWidth={2.5} />
                    <AppText variant="bodySmall" style={{ color: palette.success.default }}>
                      OK
                    </AppText>
                  </View>
                ) : (
                  <View style={[styles.badge, { backgroundColor: palette.error.default + "18" }]}>
                    <AlertCircle size={13} color={palette.error.default} strokeWidth={2} />
                    <AppText variant="bodySmall" style={{ color: palette.error.default }}>
                      {draftKeys.length} issue{draftKeys.length > 1 ? "s" : ""}
                    </AppText>
                  </View>
                )}
              </View>
              <View style={styles.sheetPopoverChips}>
                {category.violations.map((v) => {
                  const isBad = draftKeys.includes(v)
                  const chipColor = isBad ? palette.error.default : palette.success.default
                  return (
                    <Pressable
                      key={v}
                      onPress={() =>
                        !isUpdating &&
                        setDraftKeys((prev) => (prev.includes(v) ? prev.filter((k) => k !== v) : [...prev, v]))
                      }
                      disabled={isUpdating}
                      style={({ pressed, hovered }: any) => [
                        styles.popoverChip,
                        {
                          backgroundColor: chipColor + "14",
                          borderColor: chipColor + (pressed || hovered ? "" : "80"),
                          transform: [{ scale: pressed ? 0.98 : 1 }],
                        },
                      ]}
                    >
                      {isBad ? (
                        <X size={15} color={chipColor} strokeWidth={2.5} />
                      ) : (
                        <Check size={15} color={chipColor} strokeWidth={2.5} />
                      )}
                      <AppText variant="bodySmall" style={{ color: chipColor, flexShrink: 1 }} numberOfLines={1}>
                        {humanizeViolationKey(v)}
                      </AppText>
                    </Pressable>
                  )
                })}
              </View>
              <View style={[styles.sheetPopoverDivider, { backgroundColor: colors.border }]} />
              <View style={styles.sheetPopoverRemarks}>
                <AppText variant="bodySmall" color="secondary" style={{ marginBottom: spacing[2] }}>
                  {draftKeys.length === 0 ? "Remarks" : "Remarks (required)"}
                </AppText>
                <AppInput
                  placeholder="Add a note..."
                  value={draftRemarks}
                  onChangeText={setDraftRemarks}
                  editable={!isUpdating}
                />
                <AppButton
                  label="Save"
                  size="md"
                  onPress={() => {
                    onToggle(draftKeys)
                    onRemarksChange(draftRemarks)
                    onRemarksSave(draftRemarks)
                    onClose()
                  }}
                  disabled={isUpdating || (draftKeys.length > 0 && draftRemarks.trim().length === 0)}
                  style={{ marginTop: spacing[3] }}
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  )
}

function SheetView({
  records,
  categories,
  isUpdating,
  onToggle,
  onRemarksChange,
  onRemarksSave,
}: {
  records: StaffDailyCheck[]
  categories: DailyCheckCategoryDef[]
  isUpdating: (category: string, staffId: number) => boolean
  onToggle: (staffId: number, category: string, keys: string[]) => void
  onRemarksChange: (staffId: number, category: string, remarks: string) => void
  onRemarksSave: (staffId: number, category: string, remarks: string) => void
}) {
  const { colors } = useTheme()
  const [openCell, setOpenCell] = useState<string | null>(null)
  const [headerHeight, setHeaderHeight] = useState(SHEET_ROW_HEIGHT)
  const headerCellHeights = useRef<Map<string, number>>(new Map())
  const handleHeaderCellLayout = (key: string, height: number) => {
    headerCellHeights.current.set(key, height)
    const tallest = Math.max(SHEET_ROW_HEIGHT, ...headerCellHeights.current.values())
    if (tallest !== headerHeight) setHeaderHeight(tallest)
  }
  // Departments may each define their own category (different key + violation list) under the
  // same label (e.g. "Major Violations" for Store / Plywood Godown / Glass Godown). Collapse
  // those into a single column keyed by label; each staff row resolves its own department's
  // variant via record.categories.
  const columnsByLabel = useMemo(() => {
    const seen = new Set<string>()
    const result: DailyCheckCategoryDef[] = []
    categories.forEach((c) => {
      if (seen.has(c.label)) return
      seen.add(c.label)
      result.push(c)
    })
    return result
  }, [categories])
  const nameScrollRef = useRef<ScrollView>(null)
  const bodyScrollRef = useRef<ScrollView>(null)
  const syncingFrom = useRef<"name" | "body" | null>(null)

  function handleNameScroll(y: number) {
    if (syncingFrom.current === "body") {
      syncingFrom.current = null
      return
    }
    syncingFrom.current = "name"
    bodyScrollRef.current?.scrollTo({ y, animated: false })
  }

  function handleBodyScroll(y: number) {
    if (syncingFrom.current === "name") {
      syncingFrom.current = null
      return
    }
    syncingFrom.current = "body"
    nameScrollRef.current?.scrollTo({ y, animated: false })
  }

  return (
    <View style={styles.sheetContainer}>
      {/* Fixed name column */}
      <View style={[styles.sheetNameColumn, { borderColor: colors.border }]}>
        <View style={[styles.sheetRow, styles.sheetHeaderRow, { backgroundColor: colors.background.secondary, borderColor: colors.border }]}>
          <View style={[styles.sheetCell, styles.sheetHeaderCell, styles.sheetNameCell, { height: headerHeight, width: SHEET_NAME_COL_WIDTH, borderColor: colors.border, borderRightWidth: 0 }]}>
            <AppText variant="bodySmall" color="secondary">Staff</AppText>
          </View>
        </View>
        <ScrollView
          ref={nameScrollRef}
          style={styles.sheetVScroll}
          showsVerticalScrollIndicator={false}
          onScroll={(e) => handleNameScroll(e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={16}
        >
          {records.map((record) => {
            const isAllOk = record.categories.every((c) => (record.violationsByCategory[c.category] ?? []).length === 0)
            const statusColor = isAllOk ? palette.success.default : palette.error.default
            return (
              <View key={record.staffId} style={[styles.sheetRow, { borderColor: colors.border }]}>
                <View style={[styles.sheetCell, styles.sheetNameCell, { width: SHEET_NAME_COL_WIDTH, borderColor: colors.border, borderRightWidth: 0 }]}>
                  <View style={[styles.sheetDot, { backgroundColor: statusColor }]} />
                  <AppText variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                    {record.staffName}
                  </AppText>
                </View>
              </View>
            )
          })}
        </ScrollView>
      </View>

      {/* Scrollable category columns */}
      <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={styles.sheetHScroll} style={{ flex: 1 }}>
        <View>
          <View style={[styles.sheetRow, styles.sheetHeaderRow, { backgroundColor: colors.background.secondary, borderColor: colors.border }]}>
            {columnsByLabel.map((c) => (
              <View
                key={c.label}
                style={[styles.sheetCell, styles.sheetHeaderCell, { height: headerHeight, width: SHEET_CATEGORY_COL_WIDTH, borderColor: colors.border }]}
                onLayout={(e) => handleHeaderCellLayout(c.label, e.nativeEvent.layout.height)}
              >
                <AppText variant="bodySmall" color="secondary" style={styles.sheetHeaderText}>{c.label}</AppText>
              </View>
            ))}
          </View>

          <ScrollView
            ref={bodyScrollRef}
            style={styles.sheetVScroll}
            showsVerticalScrollIndicator={false}
            onScroll={(e) => handleBodyScroll(e.nativeEvent.contentOffset.y)}
            scrollEventThrottle={16}
          >
            {records.map((record) => (
              <View key={record.staffId} style={[styles.sheetRow, { borderColor: colors.border }]}>
                {columnsByLabel.map((col) => {
                  const ownDef = record.categories.find((rc) => rc.label === col.label)
                  if (!ownDef) {
                    return (
                      <View key={col.label} style={[styles.sheetCell, { width: SHEET_CATEGORY_COL_WIDTH, borderColor: colors.border }]}>
                        <AppText variant="caption" color="tertiary">—</AppText>
                      </View>
                    )
                  }
                  const cellKey = `${record.staffId}:${ownDef.category}`
                  return (
                    <SheetCategoryCell
                      key={col.label}
                      category={ownDef}
                      activeKeys={record.violationsByCategory[ownDef.category] ?? []}
                      isUpdating={isUpdating(ownDef.category, record.staffId)}
                      isOpen={openCell === cellKey}
                      onOpen={() => setOpenCell(cellKey)}
                      onClose={() => setOpenCell(null)}
                      onToggle={(keys) => onToggle(record.staffId, ownDef.category, keys)}
                      remarks={record.remarksByCategory[ownDef.category] ?? ""}
                      onRemarksChange={(remarks) => onRemarksChange(record.staffId, ownDef.category, remarks)}
                      onRemarksSave={(remarks) => onRemarksSave(record.staffId, ownDef.category, remarks)}
                    />
                  )
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  )
}

// ─── DailyCheckScreen ─────────────────────────────────────────────────────────

export default function DailyCheckScreen() {
  const { colors, isDark } = useTheme()
  const { isTablet } = useTablet()
  const [search, setSearch] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "sheet" | "month">("sheet")
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null)
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() => moment().format("YYYY-MM-DD"))
  const [selectedMonth, setSelectedMonth] = useState(() => moment().format("YYYY-MM"))
  const [monthPickerVisible, setMonthPickerVisible] = useState(false)
  const [updatingKeys, setUpdatingKeys] = useState<Set<string>>(new Set())
  const pendingViolationsRef = useRef<Map<string, string[]>>(new Map())
  const queryClient = useQueryClient()

  const [iosPickerVisible, setIosPickerVisible] = useState(false)
  const [iosTempDate, setIosTempDate] = useState(new Date())
  const webDateInputRef = useRef<HTMLInputElement | null>(null)

  const today = moment().format("YYYY-MM-DD")
  const isToday = selectedDate === today
  const displayDate = moment(selectedDate).format("ddd, D MMM YYYY")
  const isMonthView = viewMode === "month"
  // The arrows step by month in the monthly view and by day otherwise.
  const atLatest = isMonthView ? selectedMonth >= today.slice(0, 7) : isToday

  function shiftMonth(n: number) {
    setSelectedMonth((m) => moment(m, "YYYY-MM").add(n, "month").format("YYYY-MM"))
  }

  function openDay(date: string) {
    setSelectedDate(date)
    setViewMode("sheet")
  }

  function goToPreviousDay() {
    setSelectedDate((d) => moment(d).subtract(1, "day").format("YYYY-MM-DD"))
  }

  function goToNextDay() {
    if (isToday) return
    setSelectedDate((d) => moment(d).add(1, "day").format("YYYY-MM-DD"))
  }

  function openDatePicker() {
    const current = moment(selectedDate).toDate()
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: current,
        mode: "date",
        maximumDate: new Date(),
        onChange: (event, d) => {
          if (event.type === "set" && d) setSelectedDate(moment(d).format("YYYY-MM-DD"))
        },
      })
    } else if (Platform.OS === "ios") {
      setIosTempDate(current)
      setIosPickerVisible(true)
    } else if (Platform.OS === "web") {
      webDateInputRef.current?.showPicker?.()
    }
  }

  const { data: staffData, isLoading: isLoadingStaff } = useQuery({
    queryKey: ["staff"],
    queryFn: () => attendanceService.getStaff(),
  })

  const { data: departmentsData } = useDepartments()

  const { data: categoriesData, isLoading: isLoadingCategories } = useQuery({
    queryKey: ["daily-check-categories-by-rubric"],
    queryFn: () => dailyCheckCategoryService.getCategoriesByRubric(),
  })

  // department -> scoring role -> categories; leader roles (Store) get their own set
  const categoriesByRubric = categoriesData?.data ?? {}

  const allCategories = useMemo(() => {
    const byKey = new Map<string, DailyCheckCategoryDef>()
    Object.values(categoriesByRubric).forEach((byRole) => {
      Object.values(byRole).forEach((defs) => {
        defs?.forEach((def) => byKey.set(def.category, def))
      })
    })
    return [...byKey.values()]
  }, [categoriesByRubric])

  const categoryQueries = useQueries({
    queries: allCategories.map((def) => ({
      queryKey: ["category-today", def.apiBasePath, selectedDate],
      queryFn: () => createCategoryService(def.apiBasePath).getToday(selectedDate),
      enabled: allCategories.length > 0,
    })),
  })

  const isLoadingCategoryData = categoryQueries.some((q) => q.isLoading)
  const isLoading = isLoadingStaff || isLoadingCategories || isLoadingCategoryData

  const violationsByCategoryByStaff = useMemo(() => {
    const map: Record<string, Record<number, string[]>> = {}
    allCategories.forEach((def, i) => {
      const staffList = categoryQueries[i]?.data?.data?.staff ?? []
      const byStaff: Record<number, string[]> = {}
      staffList.forEach((r) => {
        byStaff[r.staffId] = (r.violations ?? r.issues ?? []) as string[]
      })
      map[def.category] = byStaff
    })
    return map
  }, [allCategories, categoryQueries])

  const remarksByCategoryByStaff = useMemo(() => {
    const map: Record<string, Record<number, string>> = {}
    allCategories.forEach((def, i) => {
      const staffList = categoryQueries[i]?.data?.data?.staff ?? []
      const byStaff: Record<number, string> = {}
      staffList.forEach((r) => {
        byStaff[r.staffId] = r.remarks ?? ""
      })
      map[def.category] = byStaff
    })
    return map
  }, [allCategories, categoryQueries])

  const departmentById = useMemo(() => {
    const departmentNameById = new Map<string, string>()
    departmentsData?.data.forEach((d) => {
      departmentNameById.set(d._id, d.name)
    })
    const byId = new Map<number, string>()
    staffData?.data.forEach((s) => {
      const deptName = s.departmentId ? departmentNameById.get(s.departmentId) : undefined
      byId.set(s.id, deptName ?? UNASSIGNED_DEPARTMENT)
    })
    return byId
  }, [staffData, departmentsData])

  const records: StaffDailyCheck[] = useMemo(
    () =>
      (staffData?.data ?? []).map((s) => {
        const deptName = departmentById.get(s.id) ?? UNASSIGNED_DEPARTMENT
        const byRole = categoriesByRubric[deptName]
        const categories = byRole?.[s.scoringRole ?? "executive"] ?? byRole?.executive ?? []
        const violationsByCategory: Record<string, string[]> = {}
        const remarksByCategory: Record<string, string> = {}
        categories.forEach((c) => {
          violationsByCategory[c.category] = violationsByCategoryByStaff[c.category]?.[s.id] ?? []
          remarksByCategory[c.category] = remarksByCategoryByStaff[c.category]?.[s.id] ?? ""
        })
        return {
          staffId: s.id,
          staffName: s.name,
          categories,
          violationsByCategory,
          remarksByCategory,
        }
      }),
    [staffData, departmentById, categoriesByRubric, violationsByCategoryByStaff, remarksByCategoryByStaff]
  )

  const categoryMutation = useMutation({
    mutationFn: ({
      apiBasePath,
      staffId,
      violations,
      remarks,
    }: {
      category: string
      apiBasePath: string
      staffId: number
      violations: string[]
      remarks: string
    }) => createCategoryService(apiBasePath).update(staffId, violations, remarks, selectedDate),
    onSuccess: (_, { apiBasePath, staffId, violations, remarks }) => {
      queryClient.invalidateQueries({ queryKey: ["daily-check-monthly"] })
      queryClient.setQueryData(
        ["category-today", apiBasePath, selectedDate],
        (old: { success: boolean; data: TodayDailyCheckCategory } | undefined) => {
          if (!old?.data) return old
          const staff = old.data.staff.some((r) => r.staffId === staffId)
            ? old.data.staff.map((r) => (r.staffId === staffId ? { ...r, violations, issues: violations, remarks } : r))
            : [...old.data.staff, { staffId, staffName: "", violations, issues: violations, remarks }]
          return { ...old, data: { ...old.data, staff } }
        }
      )
    },
    onError: (_e, { apiBasePath }) => {
      // The optimistic write is now known to be wrong, so drop it and refetch
      // rather than leaving the screen showing a state the server rejected.
      queryClient.invalidateQueries({ queryKey: ["category-today", apiBasePath, selectedDate] })
      Toast.show({ type: "error", text1: "Failed to save", text2: "Your change was not applied" })
    },
    onSettled: (_, __, { category, staffId }) => {
      setUpdatingKeys((prev) => {
        const next = new Set(prev)
        next.delete(`${category}:${staffId}`)
        return next
      })
    },
  })

  function handleToggle(staffId: number, category: string, apiBasePath: string, key: string) {
    const record = records.find((r) => r.staffId === staffId)
    const current = record?.violationsByCategory[category] ?? []
    const isBad = current.includes(key)
    const updated = isBad ? current.filter((k) => k !== key) : [...current, key]
    const remarks = record?.remarksByCategory[category] ?? ""

    queryClient.setQueryData(
      ["category-today", apiBasePath, selectedDate],
      (old: { success: boolean; data: TodayDailyCheckCategory } | undefined) => {
        if (!old?.data) return old
        const staff = old.data.staff.some((r) => r.staffId === staffId)
          ? old.data.staff.map((r) => (r.staffId === staffId ? { ...r, violations: updated, issues: updated } : r))
          : [...old.data.staff, { staffId, staffName: "", violations: updated, issues: updated }]
        return { ...old, data: { ...old.data, staff } }
      }
    )

    // The optimistic cache write above only changes what is on screen. Without
    // this the toggle is never persisted and is lost on the next refetch.
    handleSave(staffId, category, apiBasePath, remarks, updated)
  }

  function handleRemarksChange(staffId: number, category: string, apiBasePath: string, remarks: string) {
    queryClient.setQueryData(
      ["category-today", apiBasePath, selectedDate],
      (old: { success: boolean; data: TodayDailyCheckCategory } | undefined) => {
        if (!old?.data) return old
        const staff = old.data.staff.some((r) => r.staffId === staffId)
          ? old.data.staff.map((r) => (r.staffId === staffId ? { ...r, remarks } : r))
          : [...old.data.staff, { staffId, staffName: "", violations: [], issues: [], remarks }]
        return { ...old, data: { ...old.data, staff } }
      }
    )
  }

  function handleSave(staffId: number, category: string, apiBasePath: string, remarks: string, pendingViolations?: string[]) {
    const updatingKey = `${category}:${staffId}`
    if (updatingKeys.has(updatingKey)) return
    const record = records.find((r) => r.staffId === staffId)
    const violations = pendingViolations ?? record?.violationsByCategory[category] ?? []
    setUpdatingKeys((prev) => new Set([...prev, updatingKey]))
    categoryMutation.mutate(
      { category, apiBasePath, staffId, violations, remarks },
      { onSuccess: () => Toast.show({ type: "success", text1: "Saved" }) }
    )
  }

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase()
    let result = records
    if (query) result = result.filter((r) => r.staffName.toLowerCase().includes(query))
    if (issuesOnly) {
      result = result.filter((r) => r.categories.some((c) => (r.violationsByCategory[c.category] ?? []).length > 0))
    }
    return result
  }, [records, search, issuesOnly])

  const monthlyStaff = useMemo<StaffMonthlyRecord[]>(() => {
    const query = search.trim().toLowerCase()
    return records
      .map((r) => ({
        staffId: r.staffId,
        staffName: r.staffName,
        categories: r.categories,
        department: departmentById.get(r.staffId) ?? UNASSIGNED_DEPARTMENT,
      }))
      .filter((r) => r.categories.length > 0)
      .filter((r) => !query || r.staffName.toLowerCase().includes(query))
      .filter((r) => !selectedDepartment || r.department === selectedDepartment)
  }, [records, departmentById, search, selectedDepartment])

  // Empty lists are usually the result of a filter, so say which one rather
  // than implying there are no staff at all.
  const emptyMessage = search
    ? "No staff match your search"
    : issuesOnly
      ? "No staff with issues"
      : selectedDepartment
        ? `No staff in ${selectedDepartment}`
        : "No staff records found"

  const { width: winWidth } = useWindowDimensions()
  const numColumns = winWidth >= 1400 ? 3 : winWidth >= 1024 ? 3 : winWidth >= 768 ? 2 : 1

  type GridRow =
    | { type: "header"; key: string; label: string; count: number }
    | { type: "records"; key: string; items: StaffDailyCheck[] }

  const allDepartmentNames = useMemo(() => {
    const names = new Set<string>()
    departmentById.forEach((name) => names.add(name))
    return [
      ...(names.has(PINNED_DEPARTMENT) ? [PINNED_DEPARTMENT] : []),
      ...[...names].filter((d) => d !== UNASSIGNED_DEPARTMENT && d !== PINNED_DEPARTMENT).sort(),
      ...(names.has(UNASSIGNED_DEPARTMENT) ? [UNASSIGNED_DEPARTMENT] : []),
    ]
  }, [departmentById])

  const gridRows = useMemo<GridRow[]>(() => {
    const departmentGroups = new Map<string, StaffDailyCheck[]>()
    filteredRecords.forEach((r) => {
      const dept = departmentById.get(r.staffId) ?? UNASSIGNED_DEPARTMENT
      if (selectedDepartment && dept !== selectedDepartment) return
      if (!departmentGroups.has(dept)) departmentGroups.set(dept, [])
      departmentGroups.get(dept)!.push(r)
    })

    const departmentNames = selectedDepartment
      ? [selectedDepartment].filter((d) => departmentGroups.has(d))
      : allDepartmentNames

    const rows: GridRow[] = []
    departmentNames.forEach((dept) => {
      const items = departmentGroups.get(dept) ?? []
      rows.push({ type: "header", key: `header-${dept}`, label: dept, count: items.length })
      for (let i = 0; i < items.length; i += numColumns) {
        rows.push({ type: "records", key: `${dept}-${i}`, items: items.slice(i, i + numColumns) })
      }
    })
    return rows
  }, [filteredRecords, departmentById, allDepartmentNames, selectedDepartment, numColumns])

  return (
    <View style={[styles.screen, { backgroundColor: colors.background.primary }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          {!isTablet && <BackButton />}
          <View>
            <AppText variant="heading3">Daily Check</AppText>
          </View>
        </View>

        <View style={styles.dateNav}>
          <Pressable onPress={isMonthView ? () => shiftMonth(-1) : goToPreviousDay} hitSlop={8} style={styles.dateNavBtn}>
            <ChevronLeft size={18} color={colors.text.secondary} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={isMonthView ? () => setMonthPickerVisible(true) : openDatePicker}
            hitSlop={8}
            style={styles.dateNavPicker}
          >
            <AppText variant="bodyMedium" style={styles.dateNavLabel}>
              {isMonthView ? moment(selectedMonth, "YYYY-MM").format("MMM YYYY") : isToday ? "Today" : displayDate}
            </AppText>
            {/* Invisible input over the label so the browser anchors its calendar here */}
            {Platform.OS === "web" && !isMonthView &&
              React.createElement("input", {
                ref: webDateInputRef,
                type: "date",
                "aria-label": "Select date",
                value: selectedDate,
                max: today,
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  const next = e.target.value
                  if (next && next <= today) setSelectedDate(next)
                },
                style: {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  opacity: 0,
                  cursor: "pointer",
                  colorScheme: isDark ? "dark" : "light",
                },
              })}
          </Pressable>
          <Pressable
            onPress={isMonthView ? () => shiftMonth(1) : goToNextDay}
            hitSlop={8}
            disabled={atLatest}
            style={[styles.dateNavBtn, atLatest && styles.dateNavBtnDisabled]}
          >
            <ChevronRight size={18} color={atLatest ? colors.text.tertiary : colors.text.secondary} strokeWidth={2} />
          </Pressable>

          <View style={[styles.viewSwitch, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => setViewMode("grid")}
              style={[styles.viewSwitchBtn, viewMode === "grid" && { backgroundColor: colors.accent + "18" }]}
            >
              <LayoutGrid size={15} color={viewMode === "grid" ? colors.accent : colors.text.secondary} strokeWidth={2} />
            </Pressable>
            <Pressable
              onPress={() => setViewMode("sheet")}
              style={[styles.viewSwitchBtn, viewMode === "sheet" && { backgroundColor: colors.accent + "18" }]}
            >
              <Table size={15} color={viewMode === "sheet" ? colors.accent : colors.text.secondary} strokeWidth={2} />
            </Pressable>
            <Pressable
              onPress={() => setViewMode("month")}
              accessibilityLabel="Monthly view by staff"
              style={[styles.viewSwitchBtn, isMonthView && { backgroundColor: colors.accent + "18" }]}
            >
              <CalendarDays size={15} color={isMonthView ? colors.accent : colors.text.secondary} strokeWidth={2} />
            </Pressable>
          </View>
        </View>
      </View>

      <MonthPickerModal
        visible={monthPickerVisible}
        month={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setMonthPickerVisible(false)}
      />

      {Platform.OS === "ios" && (
        <Modal
          transparent
          visible={iosPickerVisible}
          animationType="slide"
          onRequestClose={() => setIosPickerVisible(false)}
        >
          <Pressable style={styles.datePickerOverlay} onPress={() => setIosPickerVisible(false)} />
          <View style={[styles.datePickerSheet, { backgroundColor: colors.background.secondary, borderTopColor: colors.border }]}>
            <DateTimePicker
              mode="date"
              value={iosTempDate}
              display="inline"
              maximumDate={new Date()}
              onChange={(_, d) => { if (d) setIosTempDate(d) }}
              themeVariant={isDark ? "dark" : "light"}
              accentColor={colors.accent}
              style={styles.datePickerCalendar}
            />
            <AppButton
              label="Done"
              onPress={() => {
                setSelectedDate(moment(iosTempDate).format("YYYY-MM-DD"))
                setIosPickerVisible(false)
              }}
            />
          </View>
        </Modal>
      )}

      {/* Search */}
      <View style={[styles.searchWrap, { borderBottomColor: colors.border }]}>
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <AppInput
              placeholder="Search staff name..."
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              rightIcon={
                search.length > 0 ? (
                  <Pressable onPress={() => setSearch("")} hitSlop={8}>
                    <XCircle size={16} color={colors.text.tertiary} strokeWidth={1.75} />
                  </Pressable>
                ) : (
                  <Search size={16} color={colors.text.tertiary} strokeWidth={1.75} />
                )
              }
            />
          </View>
          <Pressable
            onPress={() => setIssuesOnly((v) => !v)}
            style={[
              styles.issuesToggle,
              {
                backgroundColor: issuesOnly ? palette.error.default + "18" : colors.background.secondary,
                borderColor: issuesOnly ? palette.error.default : colors.border,
              },
            ]}
          >
            <AlertCircle size={16} color={issuesOnly ? palette.error.default : colors.text.secondary} strokeWidth={2} />
            <AppText variant="bodySmall" style={{ color: issuesOnly ? palette.error.default : colors.text.secondary }}>
              Issues only
            </AppText>
          </Pressable>
        </View>
      </View>

      {/* Department filter */}
      <View style={[styles.deptFilterWrap, { borderBottomColor: colors.border }]}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[null, ...allDepartmentNames]}
          keyExtractor={(d) => d ?? "all"}
          contentContainerStyle={styles.deptFilterList}
          renderItem={({ item: dept }) => {
            const isActive = selectedDepartment === dept
            return (
              <Pressable
                onPress={() => setSelectedDepartment(dept)}
                style={[
                  styles.deptChip,
                  {
                    backgroundColor: isActive ? colors.accent + "18" : colors.background.secondary,
                    borderColor: isActive ? colors.accent : colors.border,
                  },
                ]}
              >
                <AppText variant="bodySmall" style={{ color: isActive ? colors.accent : colors.text.secondary }}>
                  {dept ?? "All"}
                </AppText>
              </Pressable>
            )
          }}
        />
      </View>

      {!isToday && !isMonthView && (
        <View style={[styles.pastBanner, { backgroundColor: palette.warning.default + "14", borderBottomColor: colors.border }]}>
          <AlertCircle size={15} color={palette.warning.default} strokeWidth={2} />
          <AppText variant="bodySmall" style={{ color: palette.warning.default }}>
            You are editing {displayDate}, not today
          </AppText>
        </View>
      )}

      {/* Legend */}
      {!isMonthView && <View style={[styles.legend, { backgroundColor: colors.background.secondary, borderBottomColor: colors.border }]}>
        <AppText variant="bodySmall" color="tertiary">
          {viewMode === "sheet"
            ? "Tap any cell to review and record its violations"
            : "Tap any item on a staff card to toggle its violation status"}
        </AppText>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <Check size={13} color={palette.success.default} strokeWidth={2.5} />
            <AppText variant="bodySmall" style={{ color: palette.success.default }}>
              OK
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <X size={13} color={palette.error.default} strokeWidth={2.5} />
            <AppText variant="bodySmall" style={{ color: palette.error.default }}>
              Violation
            </AppText>
          </View>
        </View>
      </View>}

      {isMonthView ? (
        <StaffMonthlyView
          month={selectedMonth}
          staff={monthlyStaff}
          isLoadingStaff={isLoadingStaff || isLoadingCategories}
          issuesOnly={issuesOnly}
          emptyMessage={emptyMessage}
          onOpenDay={openDay}
        />
      ) : viewMode === "sheet" ? (
        isLoading ? (
          <ActivityIndicator size="large" color={colors.accent} style={styles.center} />
        ) : filteredRecords.length === 0 ? (
          <View style={styles.center}>
            <AppText color="tertiary">
              {emptyMessage}
            </AppText>
          </View>
        ) : (
          <SheetView
            records={
              selectedDepartment
                ? filteredRecords.filter((r) => (departmentById.get(r.staffId) ?? UNASSIGNED_DEPARTMENT) === selectedDepartment)
                : filteredRecords
            }
            categories={allCategories}
            isUpdating={(category, staffId) => updatingKeys.has(`${category}:${staffId}`)}
            onToggle={(staffId, category, keys) => {
              pendingViolationsRef.current.set(`${category}:${staffId}`, keys)
            }}
            onRemarksChange={(staffId, category, remarks) => {
              const record = records.find((r) => r.staffId === staffId)
              const def = record?.categories.find((c) => c.category === category)
              if (!def) return
              handleRemarksChange(staffId, category, def.apiBasePath, remarks)
            }}
            onRemarksSave={(staffId, category, remarks) => {
              const record = records.find((r) => r.staffId === staffId)
              const def = record?.categories.find((c) => c.category === category)
              if (!def) return
              const pendingKey = `${category}:${staffId}`
              const pendingViolations = pendingViolationsRef.current.get(pendingKey)
              pendingViolationsRef.current.delete(pendingKey)
              handleSave(staffId, category, def.apiBasePath, remarks, pendingViolations)
            }}
          />
        )
      ) : (
        <FlatList
          data={gridRows}
          keyExtractor={(row) => row.key}
          renderItem={({ item: row }) =>
            row.type === "header" ? (
              <View style={[styles.deptHeader, numColumns === 1 && styles.deptHeaderPadded]}>
                <AppText variant="bodyMedium" color="secondary">{row.label}</AppText>
                <AppText variant="caption" color="tertiary">{"  "}{row.count}</AppText>
              </View>
            ) : (
              <View style={numColumns > 1 ? styles.gridRow : undefined}>
                {row.items.map((item) => (
                  <View key={item.staffId} style={numColumns > 1 ? styles.gridCell : { marginBottom: spacing[3] }}>
                    <StaffDailyCheckCard
                      record={item}
                      isUpdating={(category) => updatingKeys.has(`${category}:${item.staffId}`)}
                      onToggle={(category, key) => {
                        const def = item.categories.find((c) => c.category === category)
                        if (!def) return
                        handleToggle(item.staffId, category, def.apiBasePath, key)
                      }}
                      onRemarksChange={(category, remarks) => {
                        const def = item.categories.find((c) => c.category === category)
                        if (!def) return
                        handleRemarksChange(item.staffId, category, def.apiBasePath, remarks)
                      }}
                      onRemarksSave={(category, remarks, violations) => {
                        const def = item.categories.find((c) => c.category === category)
                        if (!def) return
                        handleSave(item.staffId, category, def.apiBasePath, remarks, violations)
                      }}
                    />
                  </View>
                ))}
              </View>
            )
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            isLoading ? (
              <ActivityIndicator size="large" color={colors.accent} style={styles.center} />
            ) : (
              <View style={styles.center}>
                <AppText color="tertiary">
                  {emptyMessage}
                </AppText>
              </View>
            )
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  pastBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  screen: { flex: 1 },
  header: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[12],
    paddingBottom: spacing[5],
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    rowGap: spacing[3],
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  dateNav: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  dateNavBtn: { padding: spacing[1] },
  dateNavBtnDisabled: { opacity: 0.35 },
  dateNavPicker: { position: "relative", paddingVertical: spacing[1] },
  dateNavLabel: { minWidth: 90, textAlign: "center" },
  datePickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  datePickerSheet: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radii["2xl"],
    borderTopRightRadius: radii["2xl"],
    paddingTop: spacing[4],
    paddingBottom: spacing[10],
    paddingHorizontal: spacing[5],
    gap: spacing[4],
  },
  datePickerCalendar: { width: "100%", height: 340 },
  searchWrap: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  issuesToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radii.full,
    borderWidth: 1,
  },
  deptFilterWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing[2],
  },
  deptFilterList: {
    paddingHorizontal: spacing[5],
    gap: spacing[2],
  },
  deptChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radii.full,
    borderWidth: 1,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  legendItems: { flexDirection: "row", gap: spacing[4] },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  list: { padding: spacing[4], paddingBottom: spacing[10] },
  deptHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: spacing[2],
    marginBottom: spacing[1],
  },
  deptHeaderPadded: { paddingHorizontal: spacing[1] },
  gridRow: { flexDirection: "row", gap: spacing[3] },
  gridCell: { flex: 1, marginBottom: spacing[3] },
  center: { alignItems: "center", justifyContent: "center", paddingTop: spacing[16] },
  staffCard: { padding: spacing[4] },
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  staffName: { flex: 1 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radii.full,
  },
  section: { marginTop: spacing[4] },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing[2],
  },
  sectionHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  notesButton: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsRow: {
    flexDirection: "row",
    gap: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[3],
    flexWrap: "wrap",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radii.full,
    borderWidth: 1.5,
  },
  viewSwitch: {
    flexDirection: "row",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    overflow: "hidden",
    marginLeft: spacing[3],
  },
  viewSwitchBtn: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
  },
  sheetContainer: { flex: 1, flexDirection: "row", paddingLeft: spacing[4] },
  sheetNameColumn: {
    borderRightWidth: 1,
    zIndex: 1,
  },
  sheetHScroll: { paddingRight: spacing[4] },
  sheetVScroll: {},
  sheetRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetHeaderRow: {
    borderBottomWidth: 1,
  },
  sheetCell: {
    height: SHEET_ROW_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing[2],
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  sheetHeaderCell: {
    height: "auto",
    minHeight: SHEET_ROW_HEIGHT,
    paddingVertical: spacing[2],
  },
  sheetHeaderText: {
    textAlign: "center",
  },
  sheetNameCell: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: spacing[2],
    paddingLeft: spacing[3],
  },
  sheetDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
  },
  sheetCellButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    width: "100%",
    height: 36,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  sheetModalBackdrop: {
    flex: 1,
    backgroundColor: "#00000070",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetPopover: {
    minWidth: 340,
    maxWidth: 440,
    padding: spacing[5],
    borderRadius: radii.xl,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  sheetPopoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing[4],
  },
  sheetPopoverChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
  },
  popoverChip: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  sheetPopoverDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: spacing[4],
  },
  sheetPopoverRemarks: {
    marginTop: spacing[4],
  },
})
