import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, MessageSquare, FileText, BookOpen,
  Calendar, User, CreditCard, Scale, LogOut,
  ShieldCheck, ClipboardList, ChevronLeft, ChevronRight,
  Briefcase, Star
} from 'lucide-react'
import { useAuthStore, useUIStore } from '@/store/useStore'
import { sidebarVariants } from '@/lib/animations'
import clsx from 'clsx'

const CITIZEN_NAV = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard'     },
  { to: '/chat',         icon: MessageSquare,   label: 'AI Legal Chat' },
  { to: '/documents',    icon: FileText,        label: 'Documents'     },
  { to: '/drafts',       icon: BookOpen,        label: 'Drafts'        },
  { to: '/history',      icon: ClipboardList,   label: 'Case History'  },
  { to: '/appointments', icon: Calendar,        label: 'Appointments'  },
  { to: '/subscription', icon: CreditCard,      label: 'Subscription'  },
  { to: '/profile',      icon: User,            label: 'Profile'       },
]

const LAWYER_NAV = [
  { to: '/lawyer/dashboard', icon: LayoutDashboard, label: 'Dashboard'    },
  { to: '/appointments',     icon: Calendar,        label: 'Appointments' },
  { to: '/profile',          icon: User,            label: 'Profile'      },
]

const ADMIN_NAV = [
  { to: '/admin/dashboard',     icon: LayoutDashboard, label: 'Overview'      },
  { to: '/admin/verifications', icon: ShieldCheck,     label: 'Verifications' },
]

const NAV_MAP = { citizen: CITIZEN_NAV, lawyer: LAWYER_NAV, admin: ADMIN_NAV }

export default function Sidebar({ variant = 'citizen' }) {
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const { logout, user, lawyer, admin } = useAuthStore()
  const navigate = useNavigate()

  const navItems = NAV_MAP[variant] || CITIZEN_NAV
  const profile  = user || lawyer || admin

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <AnimatePresence>
      <motion.aside
        variants={sidebarVariants}
        initial="hidden"
        animate="visible"
        className={clsx(
          'flex flex-col h-full bg-surface-800 border-r border-white/[0.06] z-30 transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-20'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/[0.06]">
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
                <Scale size={16} className="text-white" />
              </div>
              <div>
                <p className="font-bold text-sm text-white leading-tight">Digital Munshi</p>
                <p className="text-[10px] text-brand-400 font-medium">AI Legal Assistant</p>
              </div>
            </motion.div>
          )}
          {!sidebarOpen && (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto">
              <Scale size={16} className="text-white" />
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-surface-700 transition-colors ml-auto"
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}>
              {({ isActive }) => (
                <div
                  className={clsx(
                    'nav-item',
                    isActive && 'active',
                    !sidebarOpen && 'justify-center px-0'
                  )}
                  title={!sidebarOpen ? label : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  {sidebarOpen && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm"
                    >
                      {label}
                    </motion.span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="px-3 py-4 border-t border-white/[0.06] space-y-1">
          {sidebarOpen && profile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 px-3 py-2 mb-2"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {(profile.full_name || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{profile.full_name}</p>
                <p className="text-xs text-slate-500 truncate">{profile.email}</p>
              </div>
            </motion.div>
          )}
          <button
            onClick={handleLogout}
            className={clsx(
              'nav-item w-full text-red-400 hover:bg-red-500/10 hover:text-red-300',
              !sidebarOpen && 'justify-center px-0'
            )}
          >
            <LogOut size={18} className="shrink-0" />
            {sidebarOpen && <span className="text-sm">Sign Out</span>}
          </button>
        </div>
      </motion.aside>
    </AnimatePresence>
  )
}
