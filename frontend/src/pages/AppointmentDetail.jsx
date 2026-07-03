import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Calendar, Clock, MapPin, Video, CheckCircle, AlertCircle, FileText } from 'lucide-react'
import { appointmentAPI } from '@/lib/api'
import { fadeInUp } from '@/lib/animations'
import { format, formatDistanceToNow } from 'date-fns'

export default function AppointmentDetail() {
  const { id } = useParams()

  const { data: appointment, isLoading } = useQuery({
    queryKey: ['appointment', id],
    queryFn: () => appointmentAPI.getOne(id).then(r => r.data),
  })

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="skeleton h-32 rounded-3xl" />
        <div className="skeleton h-64 rounded-3xl" />
      </div>
    )
  }

  if (!appointment) return <div>Appointment not found.</div>

  const statusColors = {
    pending: 'badge-pending',
    confirmed: 'badge-approved',
    completed: 'badge-free',
    cancelled: 'badge-rejected',
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Appointment Details</h2>
          <p className="text-sm text-slate-400 mt-1">ID: {appointment.appointment_id}</p>
        </div>
        <span className={statusColors[appointment.status] || 'badge-pending'}>
          {appointment.status.toUpperCase()}
        </span>
      </div>

      <div className="glass rounded-3xl p-8 relative overflow-hidden">
        {appointment.status === 'confirmed' && (
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
          <div className="space-y-6">
            <div>
              <p className="text-sm text-slate-500 mb-1">Lawyer</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-500 flex items-center justify-center font-bold text-white shrink-0">
                  {appointment.lawyer?.full_name?.[0] || 'L'}
                </div>
                <div>
                  <p className="font-bold text-white text-lg">{appointment.lawyer?.full_name}</p>
                  <Link to={`/lawyers/${appointment.lawyer_id}`} className="text-xs text-brand-400 hover:text-brand-300">View Profile</Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 mb-1 flex items-center gap-1"><Calendar size={14}/> Date</p>
                <p className="font-medium text-white">{format(new Date(appointment.appointment_date), 'MMMM d, yyyy')}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-1 flex items-center gap-1"><Clock size={14}/> Time (PKT)</p>
                <p className="font-medium text-white">{format(new Date(`2000-01-01T${appointment.appointment_time}`), 'h:mm a')}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 mb-1 flex items-center gap-1">
                {appointment.appointment_type === 'online' ? <Video size={14}/> : <MapPin size={14}/>} Type
              </p>
              <p className="font-medium text-white capitalize">{appointment.appointment_type.replace('_', ' ')}</p>
              {appointment.appointment_type === 'online' && appointment.meeting_link && (
                <a href={appointment.meeting_link} target="_blank" rel="noreferrer" className="btn-primary mt-3 inline-flex items-center gap-2 text-sm py-2 px-4">
                  <Video size={16} /> Join Meeting
                </a>
              )}
            </div>
          </div>

          <div className="space-y-6 md:border-l md:border-white/[0.06] md:pl-8">
            <div>
              <p className="text-sm text-slate-500 mb-2 flex items-center gap-1"><FileText size={14}/> Case Description</p>
              <div className="bg-surface-800 rounded-xl p-4 border border-white/5 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                {appointment.case_description}
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 mb-1">Payment Status</p>
              <div className="flex items-center gap-2">
                {appointment.is_paid ? (
                  <span className="text-emerald-400 flex items-center gap-1 font-medium"><CheckCircle size={16}/> Paid</span>
                ) : (
                  <span className="text-amber-400 flex items-center gap-1 font-medium"><AlertCircle size={16}/> Pending Payment</span>
                )}
                <span className="text-slate-400 mx-2">•</span>
                <span className="font-bold text-white">PKR {appointment.fee_pkr.toLocaleString()}</span>
              </div>
              {appointment.status === 'pending' && !appointment.is_paid && (
                 <button className="btn-gold w-full mt-4 text-sm py-2.5">Proceed to Payment</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
