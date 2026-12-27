import { useState, useRef, useEffect } from "react"
import { View, Pressable, ScrollView, StyleSheet, Platform, StatusBar, Modal, Animated, TouchableWithoutFeedback } from "react-native"
import { Stack, useRouter, usePathname } from "expo-router"
import { MessageCircleMore, CalendarCheck, CalendarClock, CalendarHeart, CalendarOff, CalendarRange, ClipboardCheck, Trophy, Award, Users, Settings, Settings2, LogOut, UsersRound, Bell, ChevronLeft, ChevronRight, IdCard, Radar, ListChecks, BriefcaseBusiness, MessageSquareQuote, Presentation, ThumbsUp, Star, Wallet, HandCoins } from "lucide-react-native"
import { AdminDrawerContext } from "../../contexts/adminDrawer"
import { useQuery } from "@tanstack/react-query"
import AppText from "../../components/ui/AppText"
import { useTheme } from "../../providers/ThemeProvider"
import { useTablet } from "../../hooks/useTablet"
import { useRole } from "../../hooks/useRole"
import { spacing, radii } from "../../constants/theme"
import useAuthStore from "../../stores/useAuthStore"
import { notificationService } from "../../services/notificationService"
import type { UserRole } from "../../types"

const EXPANDED_WIDTH = 240
const COLLAPSED_WIDTH = 60

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<any>
  matchExact: boolean
  roles?: UserRole[]
  section: "overview" | "team" | "scoring" | "admin"
}

const NAV_ITEMS: NavItem[] = [
  { label: "Follow Up Dashboard", href: "/(admin)",                   icon: MessageCircleMore, matchExact: true,  roles: ["superAdmin", "manager"], section: "overview" },
  { label: "Customers",           href: "/(admin)/customers-with-debt",     icon: UsersRound,        matchExact: false, roles: ["superAdmin", "manager"], section: "overview" },
  { label: "Sales & Collection",  href: "/(admin)/sales-collection",  icon: HandCoins,         matchExact: false, roles: ["superAdmin", "manager"], section: "overview" },

  { label: "Attendance",          href: "/(admin)/attendance",        icon: CalendarCheck,     matchExact: false, section: "team" },
  { label: "Monthly Attendance",  href: "/(admin)/attendance-monthly", icon: CalendarRange,    matchExact: false, section: "team" },
  { label: "Leaves",              href: "/(admin)/team-leaves",       icon: CalendarClock,     matchExact: false, section: "team" },
  { label: "Leave Balances",      href: "/(admin)/leave-balances",    icon: CalendarHeart,     matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "team" },
  { label: "Meetings",            href: "/(admin)/team-meetings",     icon: Presentation,      matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "team" },
  { label: "Salary",              href: "/(admin)/team-salary",       icon: Wallet,            matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "team" },
  { label: "Work Scheduling",     href: "/(admin)/team-work",         icon: BriefcaseBusiness, matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "team" },

  { label: "Daily Check",         href: "/(admin)/daily-check",       icon: ClipboardCheck,    matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "scoring" },
  { label: "Testimonials",        href: "/(admin)/team-testimonials", icon: MessageSquareQuote, matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "scoring" },
  { label: "Extra Performance",   href: "/(admin)/team-extra-performance", icon: Award,        matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "scoring" },
  { label: "Customer Feedback",   href: "/(admin)/team-feedback-replies", icon: Star, matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "scoring" },
  { label: "Scores",              href: "/(admin)/scores",            icon: Trophy,            matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "scoring" },
  { label: "Scoring Rules",       href: "/(admin)/scoring-config/departments", icon: Settings2, matchExact: false, roles: ["superAdmin"], section: "scoring" },

  { label: "Notifications",       href: "/notifications",             icon: Bell,              matchExact: false, roles: ["superAdmin", "manager"], section: "admin" },
  { label: "Staff",               href: "/(admin)/staff",             icon: IdCard,            matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "admin" },
  { label: "Todo",                href: "/(admin)/team-todo",         icon: ListChecks,        matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "admin" },
  { label: "Mappings",            href: "/(admin)/mappings",          icon: Users,             matchExact: false, roles: ["superAdmin", "manager"], section: "admin" },
  { label: "Feedback Questions",  href: "/(admin)/team-feedback-questions", icon: ThumbsUp,    matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "admin" },
  { label: "Holidays",            href: "/(admin)/holidays",          icon: CalendarOff,       matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "admin" },
  { label: "Scanning Devices",    href: "/(admin)/scanning-devices",  icon: Radar,             matchExact: false, roles: ["superAdmin"], section: "admin" },
  { label: "Settings",            href: "/(admin)/team-settings",     icon: Settings,          matchExact: false, roles: ["superAdmin", "manager", "hr"], section: "admin" },
]

const SECTION_LABELS: Record<NavItem["section"], string> = {
  overview: "Overview",
  team: "Team",
  scoring: "Scoring",
  admin: "Admin",
}

function Sidebar() {
  const { colors } = useTheme()
  const router = useRouter()
  const pathname = usePathname()
  const { logout, user } = useAuthStore()
  const { role } = useRole()
  const [collapsed, setCollapsed] = useState(false)

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["unread-count", user?.user_id],
    queryFn: () => notificationService.getUnreadCount(user!.user_id!),
    enabled: user?.user_id != null,
    refetchInterval: 60_000,
  })

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (role && item.roles.includes(role))
  )

  function isActive(item: NavItem) {
    if (item.matchExact) return pathname === "/" || pathname === "/index"
    // Compare the last path segment exactly rather than by substring:
    // "attendance-monthly" contains "attendance", so a substring match lights
    // up both nav rows at once (same overlap exists for leaves/team-leaves).
    const target = item.href.split("/").pop() ?? ""
    return pathname.split("/").filter(Boolean).includes(target)
  }

  async function handleLogout() {
    await logout()
    router.replace("/(auth)/login")
  }

  const w = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH

  return (
    <View style={[styles.sidebar, { width: w, backgroundColor: colors.background.secondary, borderRightColor: colors.border }]}>
      {/* Brand + toggle */}
      <View style={[styles.brand, { borderBottomColor: colors.border, justifyContent: collapsed ? "center" : "space-between" }]}>
        {!collapsed && (
          <View style={{ flex: 1 }}>
            <AppText variant="heading3" style={{ color: colors.accent }}>RoyalPulse</AppText>
            <AppText variant="caption" color="tertiary">{user?.name ?? "Admin"}</AppText>
          </View>
        )}
        <Pressable onPress={() => setCollapsed(!collapsed)} hitSlop={8}>
          {collapsed
            ? <ChevronRight size={18} color={colors.text.tertiary} strokeWidth={1.75} />
            : <ChevronLeft size={18} color={colors.text.tertiary} strokeWidth={1.75} />
          }
        </Pressable>
      </View>

      {/* Nav */}
      <ScrollView style={styles.navScroll} contentContainerStyle={styles.nav} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        {visibleItems.map((item, index) => {
          const active = isActive(item)
          const Icon = item.icon
          const showSectionHeader = !collapsed && (index === 0 || visibleItems[index - 1].section !== item.section)
          return (
            <View key={item.href}>
              {showSectionHeader && (
                <AppText variant="caption" color="tertiary" style={styles.sectionLabel}>
                  {SECTION_LABELS[item.section].toUpperCase()}
                </AppText>
              )}
              <Pressable
                onPress={() => router.push(item.href as any)}
                style={({ pressed }) => [
                  styles.navItem,
                  active && { backgroundColor: colors.accent + "18" },
                  pressed && { opacity: 0.7 },
                ]}
              >
                {() => (
                  <View style={[styles.navItemInner, { justifyContent: collapsed ? "center" : "flex-start" }]}>
                    <View style={{ position: "relative" }}>
                      <Icon size={20} strokeWidth={active ? 2 : 1.6} color={active ? colors.accent : colors.text.secondary} />
                      {item.label === "Notifications" && unreadCount > 0 && (
                        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                          <AppText variant="caption" style={{ color: "#fff", fontSize: 9, lineHeight: 13 }}>
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </AppText>
                        </View>
                      )}
                    </View>
                    {!collapsed && (
                      <AppText variant={active ? "bodyMedium" : "body"} style={{ color: active ? colors.accent : colors.text.secondary }} numberOfLines={1}>
                        {item.label}
                      </AppText>
                    )}
                  </View>
                )}
              </Pressable>
            </View>
          )
        })}
      </ScrollView>

      {/* Logout */}
      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [styles.logoutBtn, { borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 }]}
      >
        {() => (
          <View style={[styles.navItemInner, { justifyContent: collapsed ? "center" : "flex-start" }]}>
            <LogOut size={18} color={colors.text.tertiary} strokeWidth={1.6} />
            {!collapsed && <AppText variant="body" color="tertiary">Logout</AppText>}
          </View>
        )}
      </Pressable>
    </View>
  )
}

// ─── MobileDrawer ─────────────────────────────────────────────────────────────

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { colors } = useTheme()
  const router = useRouter()
  const pathname = usePathname()
  const { logout, user } = useAuthStore()
  const { role } = useRole()
  const translateX = useRef(new Animated.Value(-EXPANDED_WIDTH)).current

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["unread-count", user?.user_id],
    queryFn: () => notificationService.getUnreadCount(user!.user_id!),
    enabled: user?.user_id != null,
    refetchInterval: 60_000,
  })

  useState(() => {
    Animated.timing(translateX, {
      toValue: open ? 0 : -EXPANDED_WIDTH,
      duration: 260,
      useNativeDriver: true,
    }).start()
  })

  // Re-animate whenever open changes
  if (open) {
    Animated.timing(translateX, { toValue: 0, duration: 260, useNativeDriver: true }).start()
  } else {
    Animated.timing(translateX, { toValue: -EXPANDED_WIDTH, duration: 220, useNativeDriver: true }).start()
  }

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (role && item.roles.includes(role))
  )

  function isActive(item: NavItem) {
    if (item.matchExact) return pathname === "/" || pathname === "/index"
    // Compare the last path segment exactly rather than by substring:
    // "attendance-monthly" contains "attendance", so a substring match lights
    // up both nav rows at once (same overlap exists for leaves/team-leaves).
    const target = item.href.split("/").pop() ?? ""
    return pathname.split("/").filter(Boolean).includes(target)
  }

  function navigate(href: string) {
    onClose()
    router.push(href as any)
  }

  async function handleLogout() {
    onClose()
    await logout()
    router.replace("/(auth)/login")
  }

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose}>
      {/* Scrim */}
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.scrim} />
      </TouchableWithoutFeedback>

      {/* Drawer panel */}
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [{ translateX }],
            backgroundColor: colors.background.secondary as string,
            borderRightColor: colors.border as string,
          },
        ]}
      >
        {/* Brand */}
        <View style={[styles.brand, { borderBottomColor: colors.border, justifyContent: "space-between" }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="heading3" style={{ color: colors.accent }}>RoyalPulse</AppText>
            <AppText variant="caption" color="tertiary">{user?.name ?? "Admin"}</AppText>
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <ChevronLeft size={18} color={colors.text.tertiary} strokeWidth={1.75} />
          </Pressable>
        </View>

        {/* Nav */}
        <ScrollView style={styles.navScroll} contentContainerStyle={styles.nav} showsVerticalScrollIndicator={false}>
          {visibleItems.map((item, index) => {
            const active = isActive(item)
            const Icon = item.icon
            const showSectionHeader = index === 0 || visibleItems[index - 1].section !== item.section
            return (
              <View key={item.href}>
                {showSectionHeader && (
                  <AppText variant="caption" color="tertiary" style={styles.sectionLabel}>
                    {SECTION_LABELS[item.section].toUpperCase()}
                  </AppText>
                )}
                <Pressable
                  onPress={() => navigate(item.href)}
                  style={({ pressed }) => [
                    styles.navItem,
                    active && { backgroundColor: colors.accent + "18" },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  {() => (
                    <View style={styles.navItemInner}>
                      <View style={{ position: "relative" }}>
                        <Icon size={20} strokeWidth={active ? 2 : 1.6} color={active ? colors.accent : colors.text.secondary} />
                        {item.label === "Notifications" && unreadCount > 0 && (
                          <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                            <AppText variant="caption" style={{ color: "#fff", fontSize: 9, lineHeight: 13 }}>
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </AppText>
                          </View>
                        )}
                      </View>
                      <AppText
                        variant={active ? "bodyMedium" : "body"}
                        style={{ color: active ? colors.accent : colors.text.secondary }}
                        numberOfLines={1}
                      >
                        {item.label}
                      </AppText>
                    </View>
                  )}
                </Pressable>
              </View>
            )
          })}
        </ScrollView>

        {/* Logout */}
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [styles.logoutBtn, { borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 }]}
        >
          {() => (
            <View style={styles.navItemInner}>
              <LogOut size={18} color={colors.text.tertiary} strokeWidth={1.6} />
              <AppText variant="body" color="tertiary">Logout</AppText>
            </View>
          )}
        </Pressable>
      </Animated.View>
    </Modal>
  )
}

// ─── AdminLayout ──────────────────────────────────────────────────────────────

export default function AdminLayout() {
  const { isTablet } = useTablet()
  const { colors } = useTheme()
  const { role } = useRole()
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const canAccessAdmin = role === "superAdmin" || role === "manager" || role === "hr"

  useEffect(() => {
    if (role && !canAccessAdmin) router.replace("/")
  }, [role, canAccessAdmin])

  if (!canAccessAdmin) return null

  return (
    <AdminDrawerContext.Provider value={{ openDrawer: () => setDrawerOpen(true) }}>
      <View style={[styles.row, { backgroundColor: colors.background.primary }]}>
        {isTablet
          ? <Sidebar />
          : <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        }
        <View style={styles.main}>
          <Stack screenOptions={{ headerShown: false, animation: "none" }} />
        </View>
      </View>
    </AdminDrawerContext.Provider>
  )
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: "row" },
  sidebar: {
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) + spacing[4] : spacing[12],
    flexDirection: "column",
    overflow: "hidden",
  },
  main: { flex: 1 },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  navScroll: { flex: 1 },
  nav: { flexDirection: "column", gap: spacing[1], paddingHorizontal: spacing[2], paddingBottom: spacing[4] },
  navItem: { borderRadius: radii.md, width: "100%" },
  sectionLabel: {
    paddingHorizontal: spacing[3],
    paddingTop: spacing[3],
    paddingBottom: spacing[1],
    letterSpacing: 0.5,
  },
  navItemInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -6,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  logoutBtn: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: EXPANDED_WIDTH,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) + spacing[4] : spacing[12],
    flexDirection: "column",
    overflow: "hidden",
  },
})
