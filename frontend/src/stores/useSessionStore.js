import { create } from 'zustand'

export const SESSION_STORAGE_KEY = 'portal-devotion-session'

export const useSessionStore = create((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  profile: null,
  hasHydrated: false,
  setHydrated: (hasHydrated) => set({ hasHydrated }),
  setSession: ({ access, refresh, user }) =>
    set({
      accessToken: access,
      refreshToken: refresh,
      user,
    }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setProfile: (profile) => set({ profile }),
  clearSession: () =>
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      profile: null,
    }),
}))
