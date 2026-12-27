import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import AsyncStorage from "@react-native-async-storage/async-storage"

interface LastVisitedStaffState {
  /** Staff.id last viewed on Monthly Attendance, keyed by the logged-in user_id (devices can be shared). */
  byUser: Record<number, number>
  setLastVisited: (userId: number, staffId: number) => void
}

const useLastVisitedStaffStore = create<LastVisitedStaffState>()(
  persist(
    (set) => ({
      byUser: {},
      setLastVisited: (userId, staffId) =>
        set((s) => ({ byUser: { ...s.byUser, [userId]: staffId } })),
    }),
    {
      name: "last-visited-staff-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)

export default useLastVisitedStaffStore
