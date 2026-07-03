import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Scale, Eye, EyeOff, Mail, Lock, User, Phone, Chrome } from 'lucide-react'
import { authAPI } from '@/lib/api'
import { useAuthStore } from '@/store/useStore'
import { pageVariants } from '@/lib/animations'
import toast from 'react-hot-toast'

const schema = z.object({
  full_name:   z.string().min(3, 'Full name must be at least 3 characters'),
  email:       z.string().email('Invalid email address'),
  phone_number:z.string().regex(/^\+92\d{10}$/, 'Enter a valid Pakistani number (+92XXXXXXXXXX)').or(z.literal('')).optional(),
  password:    z.string().min(8, 'Password must be at least 8 characters'),
  confirm:     z.string(),
  language:    z.enum(['en', 'ur']),
}).refine((d) => d.password === d.confirm, {
  message: 'Passwords do not match',
  path:    ['confirm'],
})

export default function RegisterPage() {
  const [showPass,  setShowPass]  = useState(false)
  const [showConf,  setShowConf]  = useState(false)
  const [loading,   setLoading]   = useState(false)
  const { setUser, setToken }      = useAuthStore()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors }, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { language: 'en' },
  })

  const onSubmit = async (data) => {
    try {
      setLoading(true)
      const { confirm, ...payload } = data
      const res = await authAPI.registerCitizen(payload)
      setUser(res.data.user)
      setToken(res.data.access_token || res.data.token)
      toast.success('Account created! Welcome to Digital Munshi AI.')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.userMessage || err.response?.data?.message || err.response?.data?.error || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen flex items-center justify-center bg-surface-900 px-4 py-12"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-brand-500 blur-3xl opacity-10" />
      </div>

      <div className="w-full max-w-md relative">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <Scale size={20} className="text-white" />
            </div>
            <span className="font-bold text-lg text-white">Digital Munshi <span className="gradient-text">AI</span></span>
          </Link>
          <h2 className="text-2xl font-bold text-white">Create your account</h2>
          <p className="text-slate-400 text-sm mt-1">Start your free legal journey today</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass rounded-2xl p-8">
          <button id="google-register-btn" className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-white/10 text-slate-300 hover:bg-surface-700 hover:text-white transition-all duration-200 text-sm font-medium mb-6">
            <Chrome size={18} />
            Continue with Google
          </button>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-white/[0.07]" />
            <span className="text-xs text-slate-500">or register with email</span>
            <div className="flex-1 h-px bg-white/[0.07]" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="reg-name" type="text" placeholder="Muhammad Ali" {...register('full_name')} className="input-field pl-10" />
              </div>
              {errors.full_name && <p className="text-xs text-red-400 mt-1">{errors.full_name.message}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="reg-email" type="email" placeholder="you@example.com" {...register('email')} className="input-field pl-10" />
              </div>
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Phone Number <span className="text-slate-500">(optional)</span></label>
              <div className="relative">
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="reg-phone" type="tel" placeholder="+923001234567" {...register('phone_number')} className="input-field pl-10" />
              </div>
              {errors.phone_number && <p className="text-xs text-red-400 mt-1">{errors.phone_number.message}</p>}
            </div>

            {/* Language Preference */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Preferred Language</label>
              <select id="reg-language" {...register('language')} className="input-field">
                <option value="en">English</option>
                <option value="ur">اردو (Urdu)</option>
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="reg-password" type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" {...register('password')} className="input-field pl-10 pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="reg-confirm" type={showConf ? 'text' : 'password'} placeholder="Re-enter password" {...register('confirm')} className="input-field pl-10 pr-10" />
                <button type="button" onClick={() => setShowConf(!showConf)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showConf ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirm && <p className="text-xs text-red-400 mt-1">{errors.confirm.message}</p>}
            </div>

            <button id="register-submit-btn" type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 mt-2">
              {loading ? (
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
              ) : 'Create Free Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">Sign in</Link>
          </p>
        </motion.div>
      </div>
    </motion.div>
  )
}
