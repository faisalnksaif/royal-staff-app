import { useMemo, useState } from "react"
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native"
import { useQuery } from "@tanstack/react-query"
import { ChevronDown, ChevronUp } from "lucide-react-native"
import moment from "moment"
import AppText from "../ui/AppText"
import AppCard from "../ui/AppCard"
import ErrorRetry from "../shared/ErrorRetry"
import { useTheme } from "../../providers/ThemeProvider"
import { spacing, radii, colors as palette } from "../../constants/theme"
import { dailyCheckCategoryService } from "../../services/dailyCheckCategoryService"
import { humanizeViolationKey } from "../../utils/helpers"
import type { DailyCheckCategoryDef, MonthlyDailyCheckIssue } from "../../types"

export interface StaffMonthlyRecord {
  staffId: number
  staffName: string
  department: string
  categories: DailyCheckCategoryDef[]
}

interface Props {
  /** YYYY-MM */
  month: string
  staff: StaffMonthlyRecord[]
  isLoadingStaff: boolean
  issuesOnly: boolean
  emptyMessage: string
  onOpenDay: (date: string) => void
}

interface StaffMonth extends StaffMonthlyRecord {
  issues: (MonthlyDailyCheckIssue & { label: string })[]
  countByDate: Map<string, number>
  countByLabel: Map<string, number>
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"]

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

function MonthCalendar({ month, countByDate, onOpenDay }: {
  month: string
  countByDate: Map<string, number>
  onOpenDay: (date: string) => void
}) {
  const { colors } = useTheme()
  const first = moment(month, "YYYY-MM")
  const today = moment().format("YYYY-MM-DD")

  return (
    <View style={styles.calendar}>
      {WEEKDAYS.map((d, i) => (
        <View key={i} style={styles.day}>
          <AppText variant="caption" color="tertiary">{d}</AppText>
        </View>
      ))}
      {Array.from({ length: first.day() }, (_, i) => <View key={`blank-${i}`} style={styles.day} />)}
      {Array.from({ length: first.daysInMonth() }, (_, i) => {
        const date = `${month}-${String(i + 1).padStart(2, "0")}`
        const count = countByDate.get(date) ?? 0
        const isFuture = date > today
        return (
          <Pressable
            key={date}
            disabled={isFuture}
            onPress={() => onOpenDay(date)}
            accessibilityLabel={`${moment(date).format("D MMMM")}, ${count ? plural(count, "issue") : "no issues"}`}
            style={styles.day}
          >
            <View style={[styles.dayInner, count > 0 && { backgroundColor: palette.error.default + "22" }, isFuture && styles.future]}>
              <AppText variant="bodySmall" style={{ color: count > 0 ? palette.error.default : colors.text.secondary }}>
                {i + 1}
              </AppText>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

function StaffMonthCard({ row, month, expanded, onToggle, onOpenDay }: {
  row: StaffMonth
  month: string
  expanded: boolean
  onToggle: () => void
  onOpenDay: (date: string) => void
}) {
  const { colors } = useTheme()
  const hasIssues = row.issues.length > 0
  const Chevron = expanded ? ChevronUp : ChevronDown

  return (
    <AppCard style={styles.card}>
      <Pressable onPress={onToggle} style={styles.cardHeader}>
        <View style={{ flex: 1, gap: spacing[1] }}>
          <AppText variant="bodyMedium" numberOfLines={1}>{row.staffName}</AppText>
          <AppText variant="caption" color="tertiary">{row.department}</AppText>
        </View>
        <AppText variant="bodySmall" style={{ color: hasIssues ? palette.error.default : colors.text.tertiary }}>
          {hasIssues
            ? `${plural(row.issues.length, "issue")} on ${plural(row.countByDate.size, "day")}`
            : "No issues marked"}
        </AppText>
        <Chevron size={18} color={colors.text.tertiary} strokeWidth={2} />
      </Pressable>

      {hasIssues && (
        <View style={styles.chips}>
          {[...row.countByLabel].map(([label, count]) => (
            <View key={label} style={[styles.chip, { backgroundColor: colors.background.secondary, borderColor: colors.border }]}>
              <AppText variant="caption" color="secondary">{label} · {count}</AppText>
            </View>
          ))}
        </View>
      )}

      {expanded && (
        <View style={[styles.detail, { borderTopColor: colors.border }]}>
          <MonthCalendar month={month} countByDate={row.countByDate} onOpenDay={onOpenDay} />
          {hasIssues && (
            <View style={styles.issues}>
              {row.issues.map((issue) => (
                <Pressable
                  key={`${issue.date}:${issue.category}`}
                  onPress={() => onOpenDay(issue.date)}
                  style={[styles.issue, { borderBottomColor: colors.border }]}
                >
                  <AppText variant="bodySmall" color="secondary" style={styles.issueDate}>
                    {moment(issue.date).format("ddd, D MMM")}
                  </AppText>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="bodyMedium">{issue.label}</AppText>
                    {issue.violations.length > 0 && (
                      <AppText variant="bodySmall" style={{ color: palette.error.default }}>
                        {issue.violations.map(humanizeViolationKey).join(", ")}
                      </AppText>
                    )}
                    {!!issue.remarks && <AppText variant="bodySmall" color="secondary">{issue.remarks}</AppText>}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
    </AppCard>
  )
}

export default function StaffMonthlyView({ month, staff, isLoadingStaff, issuesOnly, emptyMessage, onOpenDay }: Props) {
  const { colors } = useTheme()
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["daily-check-monthly", month],
    queryFn: () => dailyCheckCategoryService.getMonthly(month),
  })

  const rows = useMemo<StaffMonth[]>(() => {
    const byStaff = new Map<number, MonthlyDailyCheckIssue[]>()
    data?.data.issues.forEach((issue) => {
      const list = byStaff.get(issue.staffId)
      if (list) list.push(issue)
      else byStaff.set(issue.staffId, [issue])
    })

    const result = staff.map((s) => {
      // Only this person's own criteria count, same as the daily views and scoring.
      const labels = new Map(s.categories.map((c) => [c.category, c.label]))
      const issues: StaffMonth["issues"] = []
      const countByDate = new Map<string, number>()
      const countByLabel = new Map<string, number>()
      byStaff.get(s.staffId)?.forEach((issue) => {
        const label = labels.get(issue.category)
        if (!label) return
        issues.push({ ...issue, label })
        countByDate.set(issue.date, (countByDate.get(issue.date) ?? 0) + 1)
        countByLabel.set(label, (countByLabel.get(label) ?? 0) + 1)
      })
      return { ...s, issues, countByDate, countByLabel }
    })

    return result
      .filter((r) => !issuesOnly || r.issues.length > 0)
      .sort((a, b) => b.issues.length - a.issues.length || a.staffName.localeCompare(b.staffName))
  }, [data, staff, issuesOnly])

  if (isLoading || isLoadingStaff) {
    return <ActivityIndicator size="large" color={colors.accent} style={styles.center} />
  }
  if (isError || !data) {
    return <ErrorRetry message="Couldn't load this month's checks." onRetry={refetch} />
  }

  return (
    <FlatList
      style={{ flex: 1 }}
      data={rows}
      extraData={expandedId}
      keyExtractor={(row) => String(row.staffId)}
      renderItem={({ item }) => (
        <StaffMonthCard
          row={item}
          month={month}
          expanded={expandedId === item.staffId}
          onToggle={() => setExpandedId((id) => (id === item.staffId ? null : item.staffId))}
          onOpenDay={onOpenDay}
        />
      )}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <View style={styles.center}>
          <AppText color="tertiary">{emptyMessage}</AppText>
        </View>
      }
    />
  )
}

const styles = StyleSheet.create({
  list: { padding: spacing[4], paddingBottom: spacing[10], gap: spacing[3] },
  center: { alignItems: "center", justifyContent: "center", paddingTop: spacing[16] },
  card: { gap: spacing[3] },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  chip: { paddingHorizontal: spacing[2], paddingVertical: spacing[1], borderRadius: radii.full, borderWidth: StyleSheet.hairlineWidth },
  detail: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: spacing[5],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[4],
  },
  calendar: { width: 280, flexDirection: "row", flexWrap: "wrap" },
  day: { width: 40, height: 36, alignItems: "center", justifyContent: "center" },
  dayInner: { width: 32, height: 32, borderRadius: radii.full, alignItems: "center", justifyContent: "center" },
  future: { opacity: 0.35 },
  issues: { flexGrow: 1, flexShrink: 1, flexBasis: 280 },
  issue: { flexDirection: "row", gap: spacing[3], paddingVertical: spacing[3], borderBottomWidth: StyleSheet.hairlineWidth },
  issueDate: { width: 90 },
})
