import AsyncStorage from "@react-native-async-storage/async-storage"
import api, { setAuthToken } from "./apiClient"
import type { UserResponse } from "./generated/Api"
import { disableWebPush } from "./webPush"

// The Expo push token this phone last registered, kept so logout can remove it.
const PUSH_TOKEN_KEY = "expo-push-token"

async function login(
  email: string,
  password: string
): Promise<{ user: UserResponse; token: string }> {
  const { data } = await api.authentication.loginCreate({ email, password })

  if (!data.token || !data.data) {
    throw new Error(data.message ?? "Login failed")
  }

  setAuthToken(data.token)
  return { user: data.data, token: data.token }
}

async function register(
  email: string,
  password: string,
  name: string
): Promise<{ user: UserResponse; token: string }> {
  await api.authentication.registerCreate({ email, password, name })
  return login(email, password)
}

async function logout(): Promise<void> {
  // Needs the auth token, so it has to run before it's cleared.
  await disableWebPush()
  await removePushToken()
  setAuthToken(null)
}

async function getMe(): Promise<UserResponse | null> {
  try {
    const { data } = await api.authentication.getAuthentication()
    return data.data ?? null
  } catch {
    return null
  }
}

async function savePushToken(expoPushToken: string): Promise<void> {
  await api.http.request({
    path: "/auth/push-token",
    method: "PUT",
    secure: true,
    format: "json",
    body: { expoPushToken },
  })
  await AsyncStorage.setItem(PUSH_TOKEN_KEY, expoPushToken)
}

/**
 * On logout: detach this phone from the account so it stops getting that
 * user's pushes. Best-effort - logout must never fail or hang on this.
 */
async function removePushToken(): Promise<void> {
  try {
    const expoPushToken = await AsyncStorage.getItem(PUSH_TOKEN_KEY)
    if (!expoPushToken) return
    await api.http.request({
      path: "/auth/push-token",
      method: "DELETE",
      secure: true,
      format: "json",
      body: { expoPushToken },
      timeout: 5_000,
    })
    await AsyncStorage.removeItem(PUSH_TOKEN_KEY)
  } catch {
    // ignore - the next login on this phone takes the token over anyway
  }
}

async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const { data } = await api.authentication.changePasswordUpdate({ currentPassword, newPassword })
  if (!data.success) {
    throw new Error(data.message ?? "Failed to change password")
  }
}

export const authService = { login, register, logout, getMe, savePushToken, changePassword }
