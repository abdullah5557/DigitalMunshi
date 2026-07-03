import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Scale, Lock, Eye, EyeOff, Mail, Loader } from 'lucide-react'
import { authAPI } from '@/lib/api'
import { useAuthStore } from '@/store/useStore'
import { pageVariants } from '@/lib/animations'
import toast from 'react-hot-toast'

const schema = z.object({
  email: z.string().email('Invalid admin email'),
  password: z.string().min(6, 'Password is required'),
})

export default function AdminLogin() {
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { setAdmin, setToken } = useAuthStore()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data) => {
    try {
      setLoading(true)
      const res = await authAPI.loginAdmin(data)
      setAdmin(res.data.admin)
      setToken(res.data.access_token || res.data.token)
      toast.success(`Admin access granted: ${res.data.admin.full_name}`)
      navigate('/admin/dashboard')
    } catch (err) {
      toast.error(err.userMessage || err.response?.data?.message || err.response?.data?.error || 'Unauthorized admin access attempt')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen flex items-center justify-center bg-surface-900 px-4 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-red-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-700 mb-4 shadow-lg shadow-red-500/20">
            <Lock size={24} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Admin Secure Portal</h2>
          <p className="text-slate-400 text-sm mt-1">Authorized personnel only</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-3xl p-8 border border-red-500/20">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Admin Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" placeholder="admin@digitalmunshi.com" {...register('email')} className="input-field pl-10 border-red-500/20 focus:border-red-500 focus:ring-red-500/20" />
              </div>
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Admin Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type={showPass ? 'text' : 'password'} placeholder="••••••••" {...register('password')} className="input-field pl-10 pr-10 border-red-500/20 focus:border-red-500 focus:ring-red-500/20" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-danger w-full mt-6 flex items-center justify-center gap-2">
              {loading ? <Loader size={16} className="animate-spin" /> : 'Authenticate'}
            </button>
          </form>
        </motion.div>
        
        <div className="text-center mt-6">
          <Link to="/" className="text-xs text-slate-500 hover:text-white transition-colors flex items-center justify-center gap-1">
            <Scale size={12} /> Return to Public Portal
          </Link>
        </div>
      </div>
    </motion.div>
  )
}
