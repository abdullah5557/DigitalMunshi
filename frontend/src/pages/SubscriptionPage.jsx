import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation } from '@tanstack/react-query'
import { subscriptionAPI } from '@/lib/api'
import { CheckCircle, Zap, CreditCard, Loader, Shield } from 'lucide-react'
import { fadeInUp, containerVariants, cardVariants, modalVariants, modalBackdrop } from '@/lib/animations'
import { useAuthStore } from '@/store/useStore'
import clsx from 'clsx'
import toast from 'react-hot-toast'

export default function SubscriptionPage() {
  const { user, setUser } = useAuthStore()
  const [showPayment, setShowPayment] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('jazzcash')

  const { data: plans, isLoading } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => subscriptionAPI.getPlans().then(r => r.data),
  })

  const subscribeMutation = useMutation({
    mutationFn: (data) => subscriptionAPI.subscribe(data),
    onSuccess: (res) => {
      setUser({ ...user, subscription_tier: 'premium' })
      toast.success('Subscription activated successfully!')
      setShowPayment(false)
    },
    onError: () => toast.error('Payment failed. Please try again.')
  })

  const isCurrentPlan = (planName) => {
    if (user?.subscription_tier === 'free' && planName === 'free') return true
    if (user?.subscription_tier === 'premium' && planName.startsWith('premium')) return true
    return false
  }

  const handleSelectPlan = (plan) => {
    if (plan.price_pkr === '0.00' || isCurrentPlan(plan.plan_name)) return
    setSelectedPlan(plan)
    setShowPayment(true)
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="skeleton h-24 w-1/2 rounded-2xl mx-auto" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-96 rounded-3xl" />)}
        </div>
      </div>
    )
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="max-w-5xl mx-auto space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-3xl font-black text-white mb-3">Upgrade Your Legal Toolkit</h2>
        <p className="text-slate-400">Unlock unlimited AI queries, document analysis, voice interactions, and legal draft generation.</p>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {plans?.map((plan) => {
          const isCurrent = isCurrentPlan(plan.plan_name)
          const isPremiumYearly = plan.plan_name === 'premium_yearly'

          return (
            <motion.div key={plan.plan_id} variants={cardVariants} className={clsx(
              'relative rounded-3xl p-8 transition-all duration-300 h-full flex flex-col',
              isPremiumYearly ? 'border-2 border-gold-500/50 bg-surface-800 shadow-2xl shadow-gold-500/10' : 'glass border border-white/5 bg-surface-800/50'
            )}>
              {isPremiumYearly && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-gold-500 to-amber-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                  Best Value — Save 22%
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold text-white">{plan.display_name}</h3>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-sm text-slate-400">PKR</span>
                  <span className={clsx('text-4xl font-black', isPremiumYearly ? 'text-gold-400' : 'text-white')}>
                    {parseFloat(plan.price_pkr).toLocaleString()}
                  </span>
                  <span className="text-sm text-slate-400">/{plan.billing_interval === 'yearly' ? 'yr' : 'mo'}</span>
                </div>
              </div>

              <div className="flex-1">
                <ul className="space-y-4 mb-8">
                  <li className="flex items-start gap-3">
                    <CheckCircle size={18} className={isPremiumYearly ? 'text-gold-400' : 'text-brand-400'} shrink-0 />
                    <span className="text-sm text-slate-300">{plan.max_queries_per_month ? `${plan.max_queries_per_month} AI Queries/month` : 'Unlimited AI Queries'}</span>
                  </li>
                  {[
                    { key: 'includes_voice', label: 'Voice Input & Output' },
                    { key: 'includes_ocr', label: 'Document OCR Analysis' },
                    { key: 'includes_drafts', label: 'Legal Draft Generation' },
                    { key: 'includes_appointments', label: 'Priority Appointment Booking' }
                  ].map(feature => (
                    <li key={feature.key} className={clsx('flex items-start gap-3', plan[feature.key] ? '' : 'opacity-40')}>
                      <CheckCircle size={18} className={plan[feature.key] ? (isPremiumYearly ? 'text-gold-400' : 'text-brand-400') : 'text-slate-600'} shrink-0 />
                      <span className="text-sm text-slate-300">{feature.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSelectPlan(plan)}
                disabled={isCurrent || plan.price_pkr === '0.00'}
                className={clsx(
                  'w-full py-3 rounded-xl font-bold text-sm transition-all duration-300',
                  isCurrent ? 'bg-surface-700 text-slate-400 cursor-not-allowed' :
                  isPremiumYearly ? 'btn-gold' : 'btn-primary'
                )}
              >
                {isCurrent ? 'Current Plan' : (plan.price_pkr === '0.00' ? 'Free Forever' : 'Upgrade Now')}
              </button>
            </motion.div>
          )
        })}
      </motion.div>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPayment && selectedPlan && (
          <motion.div variants={modalBackdrop} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div variants={modalVariants} className="glass rounded-3xl w-full max-w-md overflow-hidden relative">
              <div className="p-6 border-b border-white/5 bg-surface-800/80">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Shield size={18} className="text-emerald-400" /> Secure Checkout
                </h3>
              </div>

              <div className="p-6 space-y-6">
                <div className="bg-surface-800 rounded-xl p-4 border border-white/5">
                  <p className="text-sm text-slate-400 mb-1">Selected Plan</p>
                  <div className="flex justify-between items-end">
                    <p className="font-bold text-white">{selectedPlan.display_name}</p>
                    <p className="font-black text-xl text-brand-400">PKR {parseFloat(selectedPlan.price_pkr).toLocaleString()}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-300 mb-3">Select Payment Method</p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'jazzcash', label: 'JazzCash', color: 'text-red-500' },
                      { id: 'easypaisa', label: 'EasyPaisa', color: 'text-emerald-500' },
                      { id: 'card', label: 'Card', color: 'text-blue-500' }
                    ].map(pm => (
                      <button
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={clsx(
                          'p-4 rounded-xl flex flex-col items-center gap-2 border transition-colors',
                          paymentMethod === pm.id ? 'bg-surface-700 border-brand-500/50 shadow-inner' : 'bg-surface-800 border-white/5 hover:bg-surface-700'
                        )}
                      >
                        <CreditCard size={24} className={pm.color} />
                        <span className="text-xs font-medium text-white">{pm.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod !== 'card' && (
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-1.5 block">Mobile Number</label>
                    <input type="tel" placeholder={`Enter ${paymentMethod === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} number`} className="input-field" />
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-white/5">
                  <button onClick={() => setShowPayment(false)} className="btn-ghost flex-1">Cancel</button>
                  <button
                    onClick={() => subscribeMutation.mutate({ plan_id: selectedPlan.plan_id, payment_method: paymentMethod })}
                    disabled={subscribeMutation.isPending}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    {subscribeMutation.isPending ? <Loader size={16} className="animate-spin" /> : 'Pay & Activate'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
