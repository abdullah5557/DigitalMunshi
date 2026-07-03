import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Menu, Globe, Search, X } from 'lucide-react'
import { useUIStore, useAuthStore, useNotifStore } from '@/store/useStore'
import { formatDistanceToNow } from 'date-fns'
import { modalVariants, modalBackdrop } from '@/lib/animations'
import clsx from 'clsx'

const LANG_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'اردو'    },
]

export default function Navbar({ variant = 'citizen' }) {
  const { toggleSidebar, language, setLanguage, notifPanelOpen, setNotifPanel } = useUIStore()
  const { user, lawyer, admin }  = useAuthStore()
  const { notifications, unreadCount, markAllRead } = useNotifStore()

  const [langOpen, setLangOpen] = useState(false)

  const profile = user || lawyer || admin

  const VARIANT_TITLES = {
    citizen: 'Citizen Portal',
    lawyer:  'Lawyer Portal',
    admin:   'Admin Panel',
  }

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-white/[0.06] bg-surface-800/60 backdrop-blur-sm shrink-0">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          id="sidebar-toggle-btn"
          onClick={toggleSidebar}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-surface-700 transition-colors lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-sm font-semibold text-white">{VARIANT_TITLES[variant]}</h1>
          <p className="text-xs text-slate-500">Digital Munshi AI</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">

        {/* Language Toggle */}
        <div className="relative">
          <button
            id="lang-toggle-btn"
            onClick={() => setLangOpen(!langOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-surface-700 transition-colors text-sm"
          >
            <Globe size={16} />
            <span>{language === 'en' ? 'EN' : 'اردو'}</span>
          </button>
          <AnimatePresence>
            {langOpen && (
              <motion.div
                variants={modalVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute right-0 top-12 w-36 glass rounded-xl overflow-hidden z-50 shadow-xl"
              >
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    onClick={() => { setLanguage(opt.code); setLangOpen(false) }}
                    className={clsx(
                      'w-full flex items-center gap-2 px-4 py-3 text-sm transition-colors',
                      language === opt.code
                        ? 'text-brand-400 bg-brand-500/10'
                        : 'text-slate-300 hover:bg-surface-700'
                    )}
                  >
                    {language === opt.code && <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />}
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            id="notifications-btn"
            onClick={() => { setNotifPanel(!notifPanelOpen); if (!notifPanelOpen) markAllRead() }}
            className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-surface-700 transition-colors"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </button>

          <AnimatePresence>
            {notifPanelOpen && (
              <motion.div
                variants={modalVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute right-0 top-12 w-80 glass rounded-xl overflow-hidden z-50 shadow-2xl"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                  <h3 className="text-sm font-semibold text-white">Notifications</h3>
                  <button onClick={() => setNotifPanel(false)} className="text-slate-400 hover:text-white">
                    <X size={16} />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto no-scrollbar">
                  {notifications.length === 0 ? (
                    <p className="text-center text-slate-500 text-sm py-8">No notifications yet</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.notification_id}
                        className={clsx(
                          'px-4 py-3 border-b border-white/[0.04] hover:bg-surface-700/50 transition-colors',
                          !n.is_read && 'border-l-2 border-l-brand-500'
                        )}
                      >
                        <p className="text-sm font-medium text-white">{n.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-slate-600 mt-1">
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Avatar */}
        {profile && (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center text-xs font-bold text-white ml-2">
            {(profile.full_name || 'U')[0].toUpperCase()}
          </div>
        )}
      </div>
    </header>
  )
}
