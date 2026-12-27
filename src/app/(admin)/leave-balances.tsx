import { useState } from "react"
import { View, FlatList, ActivityIndicator, StyleSheet, TextInput, TouchableOpacity } from "react-native"
import { useQuery } from "@tanstack/react-query"
import { Search } from "lucide-react-native"
import moment from "moment"
import AppText from "../../components/ui/AppText"
import DrawerMenuButton from "../../components/shared/DrawerMenuButton"
import RefreshButton from "../../components/shared/RefreshButton"
import ErrorRetry from "../../components/shared/ErrorRetry"
import { useTheme } from "../../providers/ThemeProvider"
import { spacing, colors as palette } from "../../constants/theme"
import { leaveService } from "../../services/leaveService"
import { toTitleCase } from "../../utils/helpers"
import type { StaffPaidLeaveBalance } from "../../types"

type SortKey = "name" | "most" | "least"

const SORTS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "most", label: "Most left" },
  { value: "least", label: "Least left" },
]

function formatDays(n: number) {
  return `${n} day${n === 1 ? "" : "s"}`
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.figure}>
      <AppText variant="caption" color="tertiary">{label}</AppText>
      <AppText variant="bodyMedium">{value}</AppText>
    </View>
  )
}

function BalanceRow({ row }: { row: StaffPaidLeaveBalance }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.row, { borderBottomColor: colors.border as string }]}>
      <View style={styles.rowTop}>
        <AppText variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>{toTitleCase(row.name)}</AppText>
        <AppText
          variant="bodyMedium"
          style={{ color: row.balance > 0 ? palette.success.default : palette.error.default }}
        >
          {formatDays(row.balance)} left
        </AppText>
      </View>
      <View style={styles.figures}>
        <Figure label="Earned this year" value={row.accruedThisYear} />
        <Figure label="Used this year" value={row.usedThisYear} />
        <Figure label="Used this month" value={row.usedThisMonth} />
      </View>
    </View>
  )
}

export default function LeaveBalancesScreen() {
  const { colors } = useTheme()
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<SortKey>("name")

  // Shares the "leave-balance" prefix so existing invalidations refresh it too.
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["leave-balance", "all"],
    queryFn: leaveService.getAllPaidLeaveBalances,
  })

  const term = search.trim().toLowerCase()
  // The server returns staff by name; the sort is stable, so ties stay that way.
  const rows = (data?.staff ?? []).filter((s) => s.name.toLowerCase().includes(term))
  if (sort === "most") rows.sort((a, b) => b.balance - a.balance)
  if (sort === "least") rows.sort((a, b) => a.balance - b.balance)

  return (
    <View style={[styles.screen, { backgroundColor: colors.background.primary }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <DrawerMenuButton />
        <View style={{ flex: 1 }}>
          <AppText variant="heading2">Leave Balances</AppText>
          <AppText variant="caption" color="tertiary">
            Paid leave{data ? ` as of ${moment(data.asOf, "YYYY-MM-DD").format("D MMM YYYY")} · ${data.staff.length} staff` : ""} · Absences and half-days use it up; unused days are encashed in December
          </AppText>
        </View>
        <RefreshButton onPress={() => refetch()} isRefreshing={isRefetching} />
      </View>

      <View style={[styles.searchWrap, { borderBottomColor: colors.border, backgroundColor: colors.background.secondary }]}>
        <Search size={15} color={colors.text.tertiary} strokeWidth={1.75} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search staff…"
          placeholderTextColor={colors.text.tertiary as string}
          style={[styles.searchInput, { color: colors.text.primary as string }]}
        />
      </View>

      <View style={[styles.sortRow, { borderBottomColor: colors.border }]}>
        {SORTS.map((s) => {
          const active = sort === s.value
          return (
            <TouchableOpacity
              key={s.value}
              activeOpacity={0.7}
              onPress={() => setSort(s.value)}
              style={[styles.sortTab, { borderBottomColor: active ? colors.accent : "transparent" }]}
            >
              <AppText
                variant={active ? "bodyMedium" : "body"}
                style={{ color: active ? colors.accent : colors.text.secondary, fontSize: 13 }}
              >
                {s.label}
              </AppText>
            </TouchableOpacity>
          )
        })}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.accent} style={styles.center} />
      ) : isError || !data ? (
        <ErrorRetry message="Couldn't load leave balances." onRetry={refetch} />
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={rows}
          keyExtractor={(item) => String(item.staffId)}
          renderItem={({ item }) => <BalanceRow row={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.center}>
              <AppText color="tertiary">No staff found</AppText>
            </View>
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingTop: spacing[12],
    paddingBottom: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  sortRow: { flexDirection: "row", paddingHorizontal: spacing[4], borderBottomWidth: StyleSheet.hairlineWidth },
  sortTab: { paddingHorizontal: spacing[3], paddingVertical: spacing[3], borderBottomWidth: 2 },
  list: { paddingBottom: spacing[12] },
  center: { alignItems: "center", justifyContent: "center", paddingVertical: spacing[16] },
  row: { paddingHorizontal: spacing[6], paddingVertical: spacing[4], borderBottomWidth: 1, gap: spacing[2] },
  rowTop: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  figures: { flexDirection: "row", gap: spacing[6] },
  figure: { gap: 2 },
})
