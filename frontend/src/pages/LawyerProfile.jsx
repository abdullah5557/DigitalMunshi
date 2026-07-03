import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation } from '@tanstack/react-query'
import { MapPin, Star, Calendar, Clock, CheckCircle, ArrowLeft, Loader, CreditCard, Info } from 'lucide-react'
import { lawyerAPI, appointmentAPI } from '@/lib/api'
import { fadeInUp, modalVariants, modalBackdrop } from '@/lib/animations'
import { format, addDays } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  case_description: z.string().min(50, 'Case description must be at least 50 characters to help the lawyer understand your issue.'),
  appointment_type: z.enum(['online', 'in_person']),
  payment_method:   z.enum(['jazzcash', 'easypaisa', 'card']),
})

export default function LawyerProfile() {
  const { lawyerId } = useParams()
  const navigate = useNavigate()
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)
  const [showBooking, setShowBooking] = useState(false)

  const { data: lawyer, isLoading } = useQuery({
    queryKey: ['lawyer', lawyerId],
    queryFn: () => lawyerAPI.getProfile(lawyerId).then(r => r.data),
  })

  const { register, handleSubmit, formState: { errors }, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { appointment_type: 'online', payment_method: 'jazzcash' }
  })
  const desc = watch('case_description', '')

  const bookMutation = useMutation({
    mutationFn: (data) => appointmentAPI.book({
      lawyer_id: lawyerId,
      appointment_date: format(selectedDate, 'yyyy-MM-dd'),
      appointment_time: selectedTime,
      ...data
    }),
    onSuccess: (res) => {
      toast.success('Appointment booked successfully! Proceed to payment.')
      navigate(`/appointments/${res.data.appointment_id}`)
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to book appointment')
    }
  })

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="skeleton h-64 rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-80 rounded-2xl" />
          </div>
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (!lawyer) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-white">Lawyer not found</h2>
        <button onClick={() => navigate(-1)} className="btn-ghost mt-4 inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Go Back
        </button>
      </div>
    )
  }

  // Generate next 7 days for schedule
  const dates = Array.from({ length: 7 }).map((_, i) => addDays(new Date(), i))
  const availableSlots = ['10:00:00', '11:00:00', '14:00:00', '15:30:00', '17:00:00'] // Mock slots, normally from lawyer.availability_schedule

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="max-w-5xl mx-auto space-y-6">
      <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white flex items-center gap-2 text-sm transition-colors mb-2">
        <ArrowLeft size={16} /> Back to Search
      </button>

      {/* Profile Header */}
      <div className="glass rounded-3xl p-8 md:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl overflow-hidden bg-gradient-to-br from-brand-500 to-gold-500 shrink-0 border-4 border-surface-800 shadow-2xl">
            {lawyer.profile_image_url ? (
               <img src={lawyer.profile_image_url} alt={lawyer.full_name} className="w-full h-full object-cover" />
            ) : (
               <span className="w-full h-full flex items-center justify-center text-4xl font-bold text-white">{lawyer.full_name[0]}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white">{lawyer.full_name}</h1>
                <p className="text-brand-400 font-medium mt-1 text-lg flex items-center gap-2">
                  Advocate High Court
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle size={10} /> Verified
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-slate-300">
                  <div className="flex items-center gap-1.5"><MapPin size={16} className="text-slate-500" /> {lawyer.city}, {lawyer.province}</div>
                  <div className="flex items-center gap-1.5"><Clock size={16} className="text-slate-500" /> {lawyer.years_of_experience} Years Exp.</div>
                  <div className="flex items-center gap-1.5 font-semibold text-gold-400">
                    <Star size={16} className="fill-gold-400" /> {Number(lawyer.average_rating).toFixed(1)} <span className="text-slate-500 font-normal">({lawyer.total_reviews} reviews)</span>
                  </div>
                </div>
              </div>
              <div className="text-left md:text-right">
                <p className="text-sm text-slate-500 mb-1">Consultation Fee</p>
                <p className="text-3xl font-black text-white">PKR {lawyer.consultation_fee_pkr.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass rounded-3xl p-8">
            <h3 className="text-lg font-bold text-white mb-4">About the Lawyer</h3>
            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{lawyer.profile_bio || 'No biography provided.'}</p>

            <h3 className="text-lg font-bold text-white mt-8 mb-4">Specializations</h3>
            <div className="flex flex-wrap gap-2">
              {lawyer.specialization_areas.map(s => (
                <span key={s} className="px-4 py-2 rounded-xl bg-surface-700 text-sm font-medium text-slate-200 border border-white/5">{s}</span>
              ))}
            </div>

            <h3 className="text-lg font-bold text-white mt-8 mb-4">Credentials</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-surface-800 border border-white/5">
                <p className="text-xs text-slate-500 mb-1">Bar Council</p>
                <p className="text-sm font-medium text-white">{lawyer.bar_council_name}</p>
                <p className="text-xs text-slate-400 mt-1">{lawyer.bar_council_license}</p>
              </div>
              <div className="p-4 rounded-xl bg-surface-800 border border-white/5">
                <p className="text-xs text-slate-500 mb-1">High Court</p>
                <p className="text-sm font-medium text-white">{lawyer.high_court_name}</p>
                <p className="text-xs text-slate-400 mt-1">{lawyer.enrollment_number}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Booking */}
        <div className="lg:col-span-1">
          <div className="glass rounded-3xl p-6 sticky top-24">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Calendar size={20} className="text-brand-400"/> Book Appointment</h3>

            {/* Date Selection */}
            <p className="text-sm font-medium text-slate-300 mb-2">Select Date</p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-4 mb-2">
              {dates.map((d, i) => {
                const isSelected = selectedDate && d.toDateString() === selectedDate.toDateString()
                return (
                  <button
                    key={i}
                    onClick={() => { setSelectedDate(d); setSelectedTime(null) }}
                    className={clsx(
                      'shrink-0 w-16 p-3 rounded-xl flex flex-col items-center gap-1 transition-all duration-200',
                      isSelected ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30' : 'bg-surface-700 text-slate-400 hover:bg-surface-600'
                    )}
                  >
                    <span className="text-xs uppercase font-medium">{format(d, 'EEE')}</span>
                    <span className="text-xl font-bold">{format(d, 'd')}</span>
                  </button>
                )
              })}
            </div>

            {/* Time Selection */}
            {selectedDate && (
              <>
                <p className="text-sm font-medium text-slate-300 mb-2">Select Time (PKT)</p>
                <div className="grid grid-cols-2 gap-2 mb-6">
                  {availableSlots.map(time => {
                    const timeStr = time.substring(0, 5) // "10:00"
                    const isSelected = selectedTime === time
                    return (
                      <button
                        key={time}
                        onClick={() => setSelectedTime(time)}
                        className={clsx(
                          'p-2.5 rounded-xl text-sm font-medium transition-all duration-200 text-center border',
                          isSelected ? 'bg-brand-500/20 text-brand-400 border-brand-500/50' : 'bg-surface-800 border-white/5 text-slate-300 hover:bg-surface-700'
                        )}
                      >
                        {format(new Date(`2000-01-01T${time}`), 'h:mm a')}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            <button
              onClick={() => setShowBooking(true)}
              disabled={!selectedDate || !selectedTime}
              className="btn-primary w-full py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue to Details
            </button>
            <div className="mt-4 p-3 rounded-xl bg-surface-800/50 border border-white/5 flex gap-3 items-start">
              <Info size={16} className="text-slate-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-400 leading-relaxed">Appointments are 30 minutes long. Payment is required to confirm the booking. Full refund if lawyer cancels.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {showBooking && (
          <motion.div variants={modalBackdrop} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div variants={modalVariants} className="glass rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto no-scrollbar relative">
              <div className="sticky top-0 bg-surface-800/90 backdrop-blur border-b border-white/[0.06] p-6 z-10 flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Appointment Details</h3>
                <button onClick={() => setShowBooking(false)} className="text-slate-400 hover:text-white"><ArrowLeft size={20} className="rotate-180"/></button>
              </div>

              <form onSubmit={handleSubmit((d) => bookMutation.mutate(d))} className="p-6 space-y-6">
                <div className="bg-surface-800 rounded-xl p-4 flex justify-between items-center border border-white/5">
                  <div>
                    <p className="text-sm font-medium text-white">{selectedDate && format(selectedDate, 'MMMM d, yyyy')}</p>
                    <p className="text-xs text-slate-400 mt-1">{selectedTime && format(new Date(`2000-01-01T${selectedTime}`), 'h:mm a')} · 30 minutes</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 mb-1">Fee</p>
                    <p className="font-bold text-gold-400">PKR {lawyer.consultation_fee_pkr.toLocaleString()}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Appointment Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['online', 'in_person'].map(t => (
                      <label key={t} className={clsx(
                        'cursor-pointer border rounded-xl p-4 flex items-center gap-3 transition-colors',
                        watch('appointment_type') === t ? 'bg-brand-500/10 border-brand-500/50' : 'bg-surface-800 border-white/10 hover:border-white/20'
                      )}>
                        <input type="radio" value={t} {...register('appointment_type')} className="sr-only" />
                        <div className={clsx('w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0', watch('appointment_type') === t ? 'border-brand-400' : 'border-slate-500')}>
                          {watch('appointment_type') === t && <div className="w-2 h-2 rounded-full bg-brand-400" />}
                        </div>
                        <span className="text-sm font-medium text-white capitalize">{t.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Case Description</label>
                  <textarea
                    rows={4}
                    placeholder="Describe your legal issue in detail (minimum 50 characters)..."
                    {...register('case_description')}
                    className="input-field resize-none"
                  />
                  <div className="flex justify-between mt-1">
                    {errors.case_description && <p className="text-xs text-red-400">{errors.case_description.message}</p>}
                    <p className={clsx('text-xs ml-auto', desc.length < 50 ? 'text-red-400' : 'text-slate-500')}>{desc.length}/50 min</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Payment Method</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'jazzcash', label: 'JazzCash', color: 'text-red-500' },
                      { id: 'easypaisa', label: 'EasyPaisa', color: 'text-emerald-500' },
                      { id: 'card', label: 'Card', color: 'text-blue-500' }
                    ].map(pm => (
                      <label key={pm.id} className={clsx(
                        'cursor-pointer border rounded-xl p-3 flex flex-col items-center justify-center gap-2 transition-colors text-center',
                        watch('payment_method') === pm.id ? 'bg-surface-700 border-white/30' : 'bg-surface-800 border-white/5 hover:bg-surface-700'
                      )}>
                        <input type="radio" value={pm.id} {...register('payment_method')} className="sr-only" />
                        <CreditCard size={20} className={pm.color} />
                        <span className="text-xs font-medium text-white">{pm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex gap-3">
                  <button type="button" onClick={() => setShowBooking(false)} className="btn-ghost flex-1">Cancel</button>
                  <button type="submit" disabled={bookMutation.isPending || desc.length < 50} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {bookMutation.isPending ? <Loader size={16} className="animate-spin"/> : 'Confirm & Pay'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
