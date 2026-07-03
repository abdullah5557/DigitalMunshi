import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ── Auth Store ────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set) => ({
      user:        null,   // citizen user object
      lawyer:      null,   // lawyer object
      admin:       null,   // admin object
      token:       null,   // JWT token
      role:        null,   // 'citizen' | 'lawyer' | 'admin'
      isLoading:   false,

      setUser:   (user)   => set({ user,   role: 'citizen' }),
      setLawyer: (lawyer) => set({ lawyer, role: 'lawyer'  }),
      setAdmin:  (admin)  => set({ admin,  role: 'admin'   }),
      setToken:  (token)  => {
        if (token) localStorage.setItem('access_token', token)
        set({ token })
      },
      setLoading:(v)      => set({ isLoading: v }),

      logout: () => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({ user: null, lawyer: null, admin: null, token: null, role: null })
      },
    }),
    {
      name:    'dm-auth',
      partialize: (s) => ({ user: s.user, lawyer: s.lawyer, admin: s.admin, token: s.token, role: s.role }),
    }
  )
)

// ── UI / Theme Store ──────────────────────────────────
export const useUIStore = create(
  persist(
    (set) => ({
      language:         'en',      // 'en' | 'ur'
      sidebarOpen:      true,
      notifPanelOpen:   false,
      activeChatSession: null,

      setLanguage:         (lang) => set({ language: lang }),
      toggleSidebar:       ()     => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setNotifPanel:       (v)    => set({ notifPanelOpen: v }),
      setActiveChatSession:(id)   => set({ activeChatSession: id }),
    }),
    { name: 'dm-ui', partialize: (s) => ({ language: s.language, sidebarOpen: s.sidebarOpen }) }
  )
)

// ── Chat Store ────────────────────────────────────────
export const useChatStore = create((set, get) => ({
  sessions:        [],
  activeSessionId: null,
  messages:        {},    // { [sessionId]: Message[] }
  isTyping:        false,
  isRecording:     false,

  setSessions:        (sessions)          => set({ sessions }),
  setActiveSession:   (id)                => set({ activeSessionId: id }),
  setTyping:          (v)                 => set({ isTyping: v }),
  setRecording:       (v)                 => set({ isRecording: v }),
  addMessage:         (sessionId, msg)    =>
    set((s) => ({
      messages: {
        ...s.messages,
        [sessionId]: [...(s.messages[sessionId] || []), msg],
      },
    })),
  setMessages:        (sessionId, msgs)   =>
    set((s) => ({ messages: { ...s.messages, [sessionId]: msgs } })),
  clearMessages:      (sessionId)         =>
    set((s) => ({ messages: { ...s.messages, [sessionId]: [] } })),
}))

// ── Notifications Store ───────────────────────────────
export const useNotifStore = create((set) => ({
  notifications: [],
  unreadCount:   0,

  setNotifications: (n)   => set({ notifications: n, unreadCount: n.filter((x) => !x.is_read).length }),
  addNotification:  (n)   => set((s) => ({ notifications: [n, ...s.notifications], unreadCount: s.unreadCount + 1 })),
  markAllRead:      ()    => set((s) => ({
    notifications: s.notifications.map((n) => ({ ...n, is_read: true })),
    unreadCount:   0,
  })),
}))
