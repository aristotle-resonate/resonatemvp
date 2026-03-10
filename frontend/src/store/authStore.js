import { create } from 'zustand'

const stored = () => {
  try {
    const user = localStorage.getItem('resonate_user')
    return user ? JSON.parse(user) : null
  } catch {
    return null
  }
}

const useAuthStore = create((set) => ({
  user: stored(),
  token: localStorage.getItem('resonate_token') || null,

  setAuth: (user, token) => {
    localStorage.setItem('resonate_token', token)
    localStorage.setItem('resonate_user', JSON.stringify(user))
    set({ user, token })
  },

  updateUser: (updates) =>
    set((state) => {
      const updated = { ...state.user, ...updates }
      localStorage.setItem('resonate_user', JSON.stringify(updated))
      return { user: updated }
    }),

  logout: () => {
    localStorage.removeItem('resonate_token')
    localStorage.removeItem('resonate_user')
    set({ user: null, token: null })
  },
}))

export default useAuthStore
