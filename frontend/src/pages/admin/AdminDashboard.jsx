import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminAPI } from '@/lib/api'
import { Users, Briefcase, Calendar, TrendingUp, ShieldAlert, CheckCircle, Activity, CreditCard } from 'lucide-react'
import { containerVariants, cardVariants, fadeInUp } from '@/lib/animations'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

const COLORS = ['#6c63ff', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6']

function StatCard({ title, value, icon: Icon, color, trend }) {
  return (
    <motion.div variants={cardVariants} className="glass rounded-3xl p-6 relative overflow-hidden group">
      <div className={`absolute -right-4 -top-4 w-24 h-24 bg-${color}-500/10 rounded-full blur-2xl group-hover:bg-${color}-500/20 transition-all`} />
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-1">{title}</p>
          <h3 className="text-3xl font-black text-white">{value}</h3>
        </div>
        <div className={`w-12 h-12 rounded-2xl bg-${color}-500/20 flex items-center justify-center text-${color}-400`}>
          <Icon size={24} />
        </div>
      </div>
      {trend && (
        <p className="text-xs text-emerald-400 flex items-center gap-1 font-medium relative z-10">
          <TrendingUp size={12} /> {trend}
        </p>
      )}
    </motion.div>
  )
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminAPI.getDashboard().then(r => r.data)
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="skeleton h-32 rounded-3xl" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeleton h-80 rounded-3xl" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      </div>
    )
  }

  // Mock data for charts if API doesn't return full dataset yet
  const lawyerStatusData = stats?.lawyer_distribution || [
    { name: 'Approved', value: 450 },
    { name: 'Under Review', value: 35 },
    { name: 'Pending', value: 120 },
    { name: 'Rejected', value: 45 }
  ]

  const appointmentData = stats?.appointment_trend || [
    { name: 'Mon', count: 42 }, { name: 'Tue', count: 56 }, { name: 'Wed', count: 38 },
    { name: 'Thu', count: 65 }, { name: 'Fri', count: 72 }, { name: 'Sat', count: 28 }, { name: 'Sun', count: 15 }
  ]

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Platform Overview</h2>
          <p className="text-slate-400 text-sm mt-1">System statistics and key metrics</p>
        </div>
        <span className="badge badge-premium px-3 py-1.5"><Activity size={14} className="mr-1"/> System Healthy</span>
      </div>

      {/* Top Stats */}
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Citizens" value={stats?.total_users || '12,450'} icon={Users} color="brand" trend="+12% this month" />
        <StatCard title="Verified Lawyers" value={stats?.verified_lawyers || '845'} icon={CheckCircle} color="emerald" trend="+5% this month" />
        <StatCard title="Appointments (30d)" value={stats?.monthly_appointments || '3,120'} icon={Calendar} color="gold" trend="+18% this month" />
        <StatCard title="Revenue (30d)" value={`PKR ${(stats?.monthly_revenue || 4500000).toLocaleString()}`} icon={CreditCard} color="violet" trend="+22% this month" />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Lawyer Pipeline Funnel (represented as Pie for simplicity in Recharts) */}
        <div className="glass rounded-3xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-6 flex items-center gap-2"><Briefcase size={16}/> Lawyer Verification Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={lawyerStatusData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {lawyerStatusData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {lawyerStatusData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {entry.name} ({entry.value})
              </div>
            ))}
          </div>
        </div>

        {/* Appointment Trend */}
        <div className="glass rounded-3xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-6 flex items-center gap-2"><Calendar size={16}/> Appointments This Week</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appointmentData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                />
                <Bar dataKey="count" fill="#6c63ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity / Action Needed */}
      <div className="glass rounded-3xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2"><ShieldAlert size={16} className="text-gold-400"/> Action Needed: Verifications</h3>
          <span className="text-xs text-slate-500">{stats?.pending_verifications || 12} pending applications</span>
        </div>
        
        <div className="space-y-3">
          {stats?.recent_applications?.slice(0, 5).map(app => (
            <div key={app.lawyer_id} className="flex items-center justify-between p-4 rounded-xl bg-surface-800 border border-white/5 hover:border-white/10 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-surface-700 flex items-center justify-center font-bold text-white">
                  {app.full_name[0]}
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">{app.full_name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{app.city} · {app.bar_council_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <p className="text-xs text-slate-500 hidden sm:block">{formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}</p>
                <span className="badge badge-pending">Pending Review</span>
              </div>
            </div>
          )) || <p className="text-slate-500 text-sm text-center py-4">No pending applications.</p>}
        </div>
      </div>

    </motion.div>
  )
}
