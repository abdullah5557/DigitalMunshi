import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '@/store/useStore'
import { useQuery, useMutation } from '@tanstack/react-query'
import { userAPI } from '@/lib/api'
import { User, Mail, Phone, Globe, CreditCard, Shield, Camera, Loader } from 'lucide-react'
import { fadeInUp, containerVariants, cardVariants } from '@/lib/animations'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'

const schema = z.object({
  full_name: z.string().min(3),
  phone_number: z.string().optional(),
  preferred_language: z.enum(['en', 'ur']),
})

export default function UserProfile() {
  const { user, setUser } = useAuthStore()
  const [isEditing, setIsEditing] = useState(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: user?.full_name || '',
      phone_number: user?.phone_number || '',
      preferred_language: user?.preferred_language || 'en',
    }
  })

  const { data: profile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: () => userAPI.getProfile().then((r) => r.data),
  })

  useEffect(() => {
    if (!profile) return
    setUser(profile)
    reset({
      full_name: profile.full_name || '',
      phone_number: profile.phone_number || '',
      preferred_language: profile.preferred_language || 'en',
    })
  }, [profile, reset, setUser])

  const updateMutation = useMutation({
    mutationFn: ({ full_name, phone_number }) => userAPI.updateProfile({ full_name, phone_number }),
    onSuccess: (res) => {
      setUser(res.data)
      setIsEditing(false)
      toast.success('Profile updated successfully')
    },
    onError: (err) => toast.error(err.userMessage || err.response?.data?.error || 'Failed to update profile')
  })

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-white mb-6">Account Profile</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Col - Avatar & Summary */}
        <div className="md:col-span-1 space-y-6">
          <div className="glass rounded-3xl p-6 flex flex-col items-center text-center">
            <div className="relative group cursor-pointer mb-4">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center text-3xl font-bold text-white overflow-hidden border-4 border-surface-800">
                {user?.profile_image_url ? (
                  <img src={user.profile_image_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user?.full_name?.[0]?.toUpperCase() || 'U'
                )}
              </div>
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                <Camera size={20} className="text-white" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-white">{user?.full_name}</h3>
            <p className="text-sm text-slate-400 mb-4">{user?.email}</p>
            <span className={`badge ${user?.subscription_tier === 'premium' ? 'badge-premium' : 'badge-free'} w-full justify-center py-2`}>
              {user?.subscription_tier === 'premium' ? '⭐ Premium Member' : '🆓 Free Plan'}
            </span>
          </div>

          <div className="glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <Shield size={16} className="text-emerald-400" />
              Account active and secure
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <CreditCard size={16} className="text-slate-400" />
              {user?.total_queries_used} total queries used
            </div>
          </div>
        </div>

        {/* Right Col - Details Form */}
        <div className="md:col-span-2">
          <div className="glass rounded-3xl p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white">Personal Information</h3>
              {!isEditing && (
                <button onClick={() => setIsEditing(true)} className="text-sm text-brand-400 hover:text-brand-300 font-medium">
                  Edit Profile
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Full Name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input type="text" {...register('full_name')} disabled={!isEditing} className="input-field pl-10 disabled:opacity-50" />
                  </div>
                  {errors.full_name && <p className="text-xs text-red-400 mt-1">{errors.full_name.message}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Email Address (Read-only)</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input type="email" value={user?.email || ''} disabled className="input-field pl-10 opacity-50 cursor-not-allowed" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Phone Number</label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input type="tel" {...register('phone_number')} disabled={!isEditing} placeholder="+923001234567" className="input-field pl-10 disabled:opacity-50" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1.5 block">Interface Language</label>
                  <div className="relative">
                    <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <select {...register('preferred_language')} disabled={!isEditing} className="input-field pl-10 disabled:opacity-50">
                      <option value="en">English</option>
                      <option value="ur">اردو (Urdu)</option>
                    </select>
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="flex justify-end gap-3 pt-6 border-t border-white/5 mt-6">
                  <button type="button" onClick={() => setIsEditing(false)} className="btn-ghost py-2">Cancel</button>
                  <button type="submit" disabled={updateMutation.isPending} className="btn-primary py-2 px-6 flex items-center justify-center min-w-[120px]">
                    {updateMutation.isPending ? <Loader size={16} className="animate-spin" /> : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
