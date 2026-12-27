import { useEffect, useState } from "react"
import { Modal, Pressable, StyleSheet, View } from "react-native"
import { ChevronLeft, ChevronRight } from "lucide-react-native"
import moment from "moment"
import AppText from "../ui/AppText"
import { useTheme } from "../../providers/ThemeProvider"
import { spacing, radii } from "../../constants/theme"

interface Props {
  visible: boolean
  /** YYYY-MM */
  month: string
  /** YYYY-MM; later months can't be picked. */
  maxMonth?: string
  onSelect: (month: string) => void
  onClose: () => void
}

const MONTHS = moment.monthsShort()

export default function MonthPickerModal({
  visible,
  month,
  maxMonth = moment().format("YYYY-MM"),
  onSelect,
  onClose,
}: Props) {
  const { colors } = useTheme()
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const atMaxYear = year >= Number(maxMonth.slice(0, 4))

  useEffect(() => {
    if (visible) setYear(Number(month.slice(0, 4)))
  }, [visible, month])

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close month picker" />
        <View style={[styles.card, { backgroundColor: colors.background.secondary, borderColor: colors.border }]}>
          <View style={styles.yearRow}>
            <Pressable onPress={() => setYear((y) => y - 1)} hitSlop={10} accessibilityLabel="Previous year">
              <ChevronLeft size={20} color={colors.text.secondary} strokeWidth={2} />
            </Pressable>
            <AppText variant="bodyMedium">{year}</AppText>
            <Pressable
              onPress={() => setYear((y) => y + 1)}
              hitSlop={10}
              disabled={atMaxYear}
              style={atMaxYear && styles.disabled}
              accessibilityLabel="Next year"
            >
              <ChevronRight size={20} color={colors.text.secondary} strokeWidth={2} />
            </Pressable>
          </View>
          <View style={styles.grid}>
            {MONTHS.map((label, i) => {
              const value = `${year}-${String(i + 1).padStart(2, "0")}`
              const active = value === month
              const disabled = value > maxMonth
              return (
                <Pressable
                  key={value}
                  disabled={disabled}
                  onPress={() => {
                    onSelect(value)
                    onClose()
                  }}
                  style={[styles.month, active && { backgroundColor: colors.accent + "18" }, disabled && styles.disabled]}
                >
                  <AppText variant="bodyMedium" style={{ color: active ? colors.accent : colors.text.primary }}>
                    {label}
                  </AppText>
                </Pressable>
              )
            })}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing[5] },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.5)" },
  card: { width: "100%", maxWidth: 320, borderRadius: radii.xl, borderWidth: StyleSheet.hairlineWidth, padding: spacing[4], gap: spacing[4] },
  yearRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  month: { width: "33.33%", paddingVertical: spacing[3], alignItems: "center", borderRadius: radii.md },
  disabled: { opacity: 0.35 },
})
