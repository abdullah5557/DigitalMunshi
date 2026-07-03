import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  MessageSquare, FileText, BookOpen, Calendar,
  User, CreditCard, Clock, TrendingUp, Zap,
  ChevronRight, AlertCircle, CheckCircle
} from 'lucide-react'
import { userAPI } from '@/lib/api'
import { useAuthStore } from '@/store/useStore'
import { containerVariants, cardVariants, fadeInUp } from '@/lib/animations'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const FEATURE_CARDS = [
  { to: '/chat',         icon: MessageSquare, label: 'AI Legal Chat',    desc: 'Ask any legal question',        color: 'from-brand-500 to-brand-700',   id: 'card-chat'    },
  { to: '/documents',    icon: FileText,      label: 'Documents',        desc: 'Upload & analyze documents',    color: 'from-violet-500 to-purple-700', id: 'card-docs'    },
  { to: '/drafts',       icon: BookOpen,      label: 'Legal Drafts',     desc: 'Generate FIRs, notices',        color: 'from-gold-500 to-amber-700',    id: 'card-drafts'  },
  { to: '/history',      icon: Clock,         label: 'Case History',     desc: 'View past interactions',        color: 'from-sky-500 to-blue-700',      id: 'card-history' },
  { to: '/appointments', icon: Calendar,      label: 'Appointments',     desc: 'Book a verified lawyer',        color: 'from-emerald-500 to-teal-700',  id: 'card-appts'   },
  { to: '/profile',      icon: User,          label: 'Profile',          desc: 'Manage your account',           color: 'from-rose-500 to-red-700',      id: 'card-profile' },
]

function UsageBar({ used, max }) {
  if (!max) return null
  const pct = Math.min((used / max) * 100, 100)
  const color = pct > 80 ? 'bg-red-500' : pct > 50 ? 'bg-gold-500' : 'bg-brand-500'

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-400">Monthly Queries</span>
        <span className={pct > 80 ? 'text-red-400 font-semibold' : 'text-slate-300'}>
          {used} / {max}
        </span>
      </div>
      <div className="h-2 bg-surface-600 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
      {pct > 80 && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle size={12} /> Running low — <Link to="/subscription" className="underline">upgrade to Premium</Link>
        </p>
      )}
    </div>
  )
}

function SkeletonCard() {
  return <div className="skeleton h-32 rounded-2xl" />
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn:  () => userAPI.getDashboard().then((r) => r.data),
  })

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const isPremium = user?.subscription_tier === 'premium'

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-8">

      {/* ── Greeting Header ──────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <motion.p
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-slate-400 text-sm mb-1"
          >
            {greeting()},
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="text-3xl font-black text-white"
          >
            {user?.full_name?.split(' ')[0] ?? 'User'} 👋
          </motion.h2>
        </div>
        <div className="flex items-center gap-3">
          <span className={isPremium ? 'badge-premium' : 'badge-free'}>
            {isPremium ? '⭐ Premium' : '🆓 Free Plan'}
          </span>
          {!isPremium && (
            <Link to="/subscription" className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
              <Zap size={14} /> Upgrade
            </Link>
          )}
        </div>
      </div>

      {/* ── Usage Bar (free tier only) ───────── */}
      {!isPremium && user && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-5"
        >
          <UsageBar used={user.monthly_queries_used} max={10} />
        </motion.div>
      )}

      {/* ── Upcoming Appointment Banner ──────── */}
      {data?.next_appointment && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.12 }}
          className="glass rounded-2xl p-5 border border-emerald-500/30 bg-emerald-500/5 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
            <Calendar size={20} className="text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">Upcoming Appointment</p>
            <p className="text-xs text-slate-400 mt-0.5">
              With {data.next_appointment.lawyer_name} ·{' '}
              {formatDistanceToNow(new Date(data.next_appointment.appointment_date), { addSuffix: true })}
            </p>
          </div>
          <Link to={`/appointments/${data.next_appointment.appointment_id}`} className="btn-ghost text-xs py-1.5 px-3 shrink-0">
            View
          </Link>
        </motion.div>
      )}

      {/* ── Feature Cards Grid ───────────────── */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider">Quick Access</h3>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 md:grid-cols-3 gap-4"
        >
          {FEATURE_CARDS.map(({ to, icon: Icon, label, desc, color, id }) => (
            <motion.div key={to} variants={cardVariants}>
              <Link
                to={to}
                id={id}
                className="glass-hover p-5 rounded-2xl flex flex-col gap-3 h-full group block"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                  <Icon size={20} className="text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">{label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                </div>
                <ChevronRight size={14} className="text-slate-600 group-hover:text-brand-400 transition-colors mt-auto" />
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* ── Stats Row ────────────────────────── */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {[
          { label: 'Total Sessions',    value: data?.total_sessions    ?? 0, icon: MessageSquare, color: 'text-brand-400' },
          { label: 'Drafts Created',    value: data?.total_drafts      ?? 0, icon: BookOpen,      color: 'text-gold-400'  },
          { label: 'Appointments',      value: data?.total_appointments ?? 0, icon: Calendar,     color: 'text-emerald-400'},
          { label: 'Queries Used',      value: user?.total_queries_used ?? 0, icon: TrendingUp,  color: 'text-violet-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <motion.div key={label} variants={cardVariants} className="glass rounded-2xl p-5">
            <Icon size={18} className={`${color} mb-3`} />
            <p className="text-2xl font-black text-white">{isLoading ? '—' : value}</p>
            <p className="text-xs text-slate-400 mt-1">{label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Recent Activity ──────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Recent Activity</h3>
          <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
            View all <ChevronRight size={12} />
          </Link>
        </div>

        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)
          ) : data?.recent_sessions?.length ? (
            data.recent_sessions.slice(0, 5).map((s, i) => (
              <motion.div
                key={s.session_id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Link
                  to={`/chat/${s.session_id}`}
                  className="flex items-center gap-4 p-4 glass rounded-xl hover:border-brand-500/30 transition-all duration-200 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-brand-500/20 flex items-center justify-center shrink-0">
                    <MessageSquare size={16} className="text-brand-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {s.session_title || 'Legal Consultation'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDistanceToNow(new Date(s.last_activity_at), { addSuffix: true })}
                    </p>
                  </div>
                  {s.category && (
                    <span className="badge badge-review text-[10px] shrink-0">{s.category}</span>
                  )}
                  <ChevronRight size={14} className="text-slate-600 group-hover:text-brand-400 transition-colors shrink-0" />
                </Link>
              </motion.div>
            ))
          ) : (
            <div className="glass rounded-2xl p-10 text-center">
              <MessageSquare size={32} className="text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">No activity yet</p>
              <Link to="/chat" className="btn-primary text-sm py-2 px-5 mt-4 inline-block">
                Start Your First Chat
              </Link>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
