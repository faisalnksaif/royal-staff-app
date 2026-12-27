import { Pressable, StyleSheet, View } from "react-native"
import AppText from "../ui/AppText"
import { useTheme } from "../../providers/ThemeProvider"
import { radii, spacing } from "../../constants/theme"

/** A count that filters the list to the items behind it. Not tappable at zero, unless already active. */
export default function StatusFilterTile({
  label, count, color, active, dimmed, onPress,
}: {
  label: string
  count: number
  color: string
  active: boolean
  /** Another count is the active filter, so this one steps back. */
  dimmed: boolean
  onPress: () => void
}) {
  const { colors } = useTheme()
  const disabled = count === 0 && !active
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count}`}
      accessibilityState={{ selected: active, disabled }}
      style={({ pressed }) => [
        styles.tile,
        dimmed && { opacity: 0.4 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <AppText variant="heading3" style={{ color }}>{String(count)}</AppText>
      <AppText variant="caption" style={{ color: active ? color : colors.text.tertiary }}>{label}</AppText>
      <View style={[styles.underline, active && { backgroundColor: color }]} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 64,
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing[1],
  },
  underline: {
    width: 24,
    height: 3,
    borderRadius: radii.full,
    marginTop: 2,
  },
})
