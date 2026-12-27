import { useEffect, useState } from "react"
import { Modal, Pressable, StyleSheet, TextInput, View } from "react-native"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import AppText from "../ui/AppText"
import AppButton from "../ui/AppButton"
import { useTheme } from "../../providers/ThemeProvider"
import { spacing, radii, colors as palette } from "../../constants/theme"
import { mappingService } from "../../services/mappingService"

export interface IncentiveExclusionTarget {
  ledgerId: number
  name: string
  excluded: boolean
  reason?: string | null
}

/** Confirms and saves excluding a customer from incentives, or including them again. Open while `target` is set. */
export default function IncentiveExclusionModal({
  target,
  onClose,
}: {
  target: IncentiveExclusionTarget | null
  onClose: () => void
}) {
  const { colors } = useTheme()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState("")

  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: (t: IncentiveExclusionTarget) =>
      mappingService.setIncentiveExclusion(t.ledgerId, {
        excluded: !t.excluded,
        reason: t.excluded ? undefined : reason.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] })
      queryClient.invalidateQueries({ queryKey: ["customer-ledger"] })
      queryClient.invalidateQueries({ queryKey: ["sales-collection"] })
      onClose()
    },
  })

  useEffect(() => {
    setReason("")
    reset()
  }, [target?.ledgerId, reset])

  const excluded = target?.excluded ?? false

  return (
    <Modal visible={target !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.box, { backgroundColor: colors.background.primary, borderColor: colors.border }]}>
          <AppText variant="heading3">{excluded ? "Include in incentives" : "Exclude from incentives"}</AppText>
          <AppText variant="caption" color="secondary">{target?.name}</AppText>
          <AppText variant="body" color="secondary" style={{ marginTop: spacing[2] }}>
            {excluded
              ? "Their sales and collections will count towards incentives again, for every month."
              : "Their sales and collections will stop counting towards anyone's incentive, for every month including past ones. Staff can still see and follow up with them."}
          </AppText>

          {excluded ? (
            target?.reason ? (
              <AppText variant="caption" color="tertiary">Excluded because: {target.reason}</AppText>
            ) : null
          ) : (
            <TextInput
              style={[styles.input, {
                borderColor: colors.border,
                color: colors.text.primary,
                backgroundColor: colors.background.secondary,
              }]}
              placeholder="Reason (optional)"
              placeholderTextColor={colors.text.tertiary}
              value={reason}
              onChangeText={setReason}
              multiline
              textAlignVertical="top"
            />
          )}

          {error ? (
            <AppText variant="caption" style={{ color: palette.error.default }}>
              {(error as { message?: string }).message ?? "Couldn't save. Try again."}
            </AppText>
          ) : null}

          <View style={styles.actions}>
            <AppButton label="Cancel" variant="ghost" onPress={onClose} />
            <AppButton
              label={isPending ? "Saving…" : excluded ? "Include" : "Exclude"}
              onPress={() => target && mutate(target)}
              disabled={isPending}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[5],
  },
  box: {
    width: "100%",
    maxWidth: 420,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[5],
    gap: spacing[2],
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    padding: spacing[3],
    minHeight: 72,
    fontSize: 14,
    fontFamily: "Geist_400Regular",
    ...({ outlineStyle: "none" } as object),
  },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing[3], marginTop: spacing[3] },
})
