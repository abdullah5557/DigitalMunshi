import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { Scale, CheckCircle, ChevronRight, Upload, Loader } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { lawyerAPI } from '@/lib/api'
import { fadeInUp, stepVariants } from '@/lib/animations'
import clsx from 'clsx'
import toast from 'react-hot-toast'

const PROVINCES = ['Punjab', 'Sindh', 'KPK', 'Balochistan', 'Islamabad', 'AJK', 'GB']
const SPECIALIZATIONS = ['Criminal', 'Family', 'Property', 'Labor', 'Civil', 'Corporate', 'Constitutional', 'Tax', 'Immigration']

const schemaStep1 = z.object({
  full_name: z.string().min(3, 'Full name is required'),
  email: z.string().email('Invalid email'),
  phone_number: z.string().regex(/^\+92\d{10}$/, 'Format: +923001234567'),
  cnic_number: z.string().regex(/^\d{5}-\d{7}-\d{1}$/, 'Format: 12345-1234567-1'),
  password: z.string().min(8, 'Min 8 characters')
})

const schemaStep2 = z.object({
  bar_council_license: z.string().min(5, 'License number is required'),
  enrollment_number: z.string().min(5, 'Enrollment number is required'),
  bar_council_name: z.string().min(3, 'Bar Council name is required'),
  high_court_name: z.string().min(3, 'High Court name is required'),
  years_of_experience: z.number().min(0, 'Must be 0 or more')
})

const schemaStep3 = z.object({
  specialization_areas: z.array(z.string()).min(1, 'Select at least one specialization'),
  city: z.string().min(2, 'City is required'),
  province: z.enum(PROVINCES),
  office_address: z.string().min(10, 'Full office address required'),
  consultation_fee_pkr: z.number().min(0, 'Fee cannot be negative'),
  is_available_online: z.boolean()
})

const schemaStep4 = z.object({
  documents: z.any()
})

export default function LawyerRegistration() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [files, setFiles] = useState({
    cnic_front: null, cnic_back: null, bar_council_certificate: null, high_court_enrollment: null
  })

  // Multiple forms for each step to handle validation before proceeding
  const form1 = useForm({ resolver: zodResolver(schemaStep1) })
  const form2 = useForm({ resolver: zodResolver(schemaStep2) })
  const form3 = useForm({ resolver: zodResolver(schemaStep3), defaultValues: { specialization_areas: [], is_available_online: true } })

  const nextStep = (currentForm) => {
    currentForm.handleSubmit((data) => {
      setDirection(1)
      setStep(s => s + 1)
    })()
  }

  const prevStep = () => {
    setDirection(-1)
    setStep(s => s - 1)
  }

  const handleFileChange = (type, e) => {
    if (e.target.files[0]) {
      setFiles(prev => ({ ...prev, [type]: e.target.files[0] }))
    }
  }

  const submitApplication = async () => {
    if (!files.cnic_front || !files.cnic_back || !files.bar_council_certificate || !files.high_court_enrollment) {
      toast.error('Please upload all required documents')
      return
    }

    setIsSubmitting(true)
    try {
      const data = {
        ...form1.getValues(),
        ...form2.getValues(),
        ...form3.getValues(),
      }

      const fd = new FormData()
      Object.keys(data).forEach(key => {
        if (key === 'specialization_areas') {
          data[key].forEach(val => fd.append('specialization_areas[]', val))
        } else {
          fd.append(key, data[key])
        }
      })
      Object.keys(files).forEach(key => fd.append(key, files[key]))

      await lawyerAPI.register(fd)
      toast.success('Application submitted successfully! Redirecting...')
      setTimeout(() => navigate('/login'), 3000)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Submission failed')
      setIsSubmitting(false)
    }
  }

  const stepTitles = ['Personal Info', 'Credentials', 'Practice Details', 'Documents', 'Review']

  return (
    <div className="min-h-screen bg-surface-900 py-12 px-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-brand-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-gold-500 mb-4 shadow-lg">
            <Scale size={24} className="text-white" />
          </Link>
          <h1 className="text-3xl font-black text-white">Lawyer Registration</h1>
          <p className="text-slate-400 mt-2">Join Pakistan's largest digital legal network.</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-10">
          <div className="flex justify-between items-center relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-surface-700 -z-10 rounded-full" />
            <motion.div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-brand-500 -z-10 rounded-full transition-all duration-300" style={{ width: `${((step - 1) / 4) * 100}%` }} />
            
            {stepTitles.map((title, i) => (
              <div key={title} className="flex flex-col items-center gap-2 bg-surface-900 px-2">
                <div className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors',
                  step > i + 1 ? 'bg-brand-500 text-white' : step === i + 1 ? 'bg-brand-500 text-white ring-4 ring-brand-500/20' : 'bg-surface-700 text-slate-400'
                )}>
                  {step > i + 1 ? <CheckCircle size={16} /> : i + 1}
                </div>
                <span className={clsx('text-xs hidden sm:block', step >= i + 1 ? 'text-white font-medium' : 'text-slate-500')}>{title}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-3xl p-6 md:p-10 overflow-hidden relative min-h-[400px]">
          <AnimatePresence mode="wait" custom={direction}>
            {step === 1 && (
              <motion.div key="step1" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-6">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Full Name (as per CNIC)</label>
                    <input type="text" {...form1.register('full_name')} className="input-field" placeholder="John Doe" />
                    {form1.formState.errors.full_name && <p className="text-xs text-red-400 mt-1">{form1.formState.errors.full_name.message}</p>}
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">CNIC Number</label>
                    <input type="text" {...form1.register('cnic_number')} className="input-field" placeholder="12345-1234567-1" />
                    {form1.formState.errors.cnic_number && <p className="text-xs text-red-400 mt-1">{form1.formState.errors.cnic_number.message}</p>}
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Email Address</label>
                    <input type="email" {...form1.register('email')} className="input-field" placeholder="lawyer@example.com" />
                    {form1.formState.errors.email && <p className="text-xs text-red-400 mt-1">{form1.formState.errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Phone Number</label>
                    <input type="text" {...form1.register('phone_number')} className="input-field" placeholder="+923001234567" />
                    {form1.formState.errors.phone_number && <p className="text-xs text-red-400 mt-1">{form1.formState.errors.phone_number.message}</p>}
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-slate-300 mb-1 block">Password</label>
                    <input type="password" {...form1.register('password')} className="input-field" placeholder="••••••••" />
                    {form1.formState.errors.password && <p className="text-xs text-red-400 mt-1">{form1.formState.errors.password.message}</p>}
                  </div>
                </div>
                <div className="flex justify-end pt-6 mt-6 border-t border-white/10">
                  <button onClick={() => nextStep(form1)} className="btn-primary">Next Step <ChevronRight size={16} className="inline ml-1" /></button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-6">Professional Credentials</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Bar Council Name</label>
                    <input type="text" {...form2.register('bar_council_name')} className="input-field" placeholder="e.g. Punjab Bar Council" />
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Bar Council License No.</label>
                    <input type="text" {...form2.register('bar_council_license')} className="input-field" placeholder="ABC-12345" />
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">High Court Name</label>
                    <input type="text" {...form2.register('high_court_name')} className="input-field" placeholder="e.g. Lahore High Court" />
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Enrollment Number</label>
                    <input type="text" {...form2.register('enrollment_number')} className="input-field" placeholder="HC-98765" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-slate-300 mb-1 block">Years of Experience</label>
                    <input type="number" {...form2.register('years_of_experience', { valueAsNumber: true })} className="input-field" placeholder="e.g. 5" />
                  </div>
                </div>
                <div className="flex justify-between pt-6 mt-6 border-t border-white/10">
                  <button onClick={prevStep} className="btn-ghost">Back</button>
                  <button onClick={() => nextStep(form2)} className="btn-primary">Next Step <ChevronRight size={16} className="inline ml-1" /></button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-6">Practice Details</h2>
                
                <div className="mb-4">
                  <label className="text-sm text-slate-300 mb-2 block">Specialization Areas (Select multiple)</label>
                  <div className="flex flex-wrap gap-2">
                    {SPECIALIZATIONS.map(spec => (
                      <label key={spec} className="cursor-pointer">
                        <input type="checkbox" value={spec} {...form3.register('specialization_areas')} className="peer sr-only" />
                        <div className="px-3 py-1.5 rounded-lg border border-white/10 bg-surface-800 text-sm text-slate-400 peer-checked:bg-brand-500/20 peer-checked:border-brand-500/50 peer-checked:text-brand-400 transition-colors">
                          {spec}
                        </div>
                      </label>
                    ))}
                  </div>
                  {form3.formState.errors.specialization_areas && <p className="text-xs text-red-400 mt-1">{form3.formState.errors.specialization_areas.message}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Province</label>
                    <select {...form3.register('province')} className="input-field">
                      <option value="">Select Province</option>
                      {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">City</label>
                    <input type="text" {...form3.register('city')} className="input-field" placeholder="e.g. Lahore" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-slate-300 mb-1 block">Office Address</label>
                    <input type="text" {...form3.register('office_address')} className="input-field" placeholder="Full physical address..." />
                  </div>
                  <div>
                    <label className="text-sm text-slate-300 mb-1 block">Consultation Fee (PKR)</label>
                    <input type="number" {...form3.register('consultation_fee_pkr', { valueAsNumber: true })} className="input-field" placeholder="e.g. 5000" />
                  </div>
                  <div className="flex items-center mt-6">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" {...form3.register('is_available_online')} className="w-5 h-5 rounded bg-surface-700 border-white/10 text-brand-500 focus:ring-brand-500 focus:ring-offset-surface-900" />
                      <span className="text-sm text-slate-300">Available for Online Appointments</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-between pt-6 mt-6 border-t border-white/10">
                  <button onClick={prevStep} className="btn-ghost">Back</button>
                  <button onClick={() => nextStep(form3)} className="btn-primary">Next Step <ChevronRight size={16} className="inline ml-1" /></button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="step4" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-6">Document Verification</h2>
                <p className="text-sm text-slate-400 mb-4">Please upload clear, legible copies (PDF/JPG/PNG) of the following documents. These will be reviewed by administrators.</p>
                
                <div className="space-y-3">
                  {[
                    { id: 'cnic_front', label: 'CNIC Front Image' },
                    { id: 'cnic_back', label: 'CNIC Back Image' },
                    { id: 'bar_council_certificate', label: 'Bar Council Certificate' },
                    { id: 'high_court_enrollment', label: 'High Court Enrollment Letter' },
                  ].map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-4 rounded-xl bg-surface-800 border border-white/5">
                      <div>
                        <p className="font-medium text-white text-sm">{doc.label} <span className="text-red-400">*</span></p>
                        <p className="text-xs text-slate-500">{files[doc.id] ? files[doc.id].name : 'Not uploaded yet'}</p>
                      </div>
                      <label className="btn-ghost text-xs px-3 py-1.5 cursor-pointer flex items-center gap-2">
                        <Upload size={14} /> Upload
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFileChange(doc.id, e)} />
                      </label>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-6 mt-6 border-t border-white/10">
                  <button onClick={prevStep} className="btn-ghost">Back</button>
                  <button onClick={() => {
                    setDirection(1)
                    setStep(5)
                  }} className="btn-primary">Review Application <ChevronRight size={16} className="inline ml-1" /></button>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="step5" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" className="space-y-6">
                <h2 className="text-xl font-bold text-white mb-2">Review & Submit</h2>
                <p className="text-sm text-slate-400 mb-6">Review your details before submitting. Once submitted, your application will be reviewed by our administration team.</p>
                
                <div className="bg-surface-800 rounded-xl p-5 border border-white/5 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-slate-500 block">Name</span><span className="text-white">{form1.getValues().full_name}</span></div>
                    <div><span className="text-slate-500 block">CNIC</span><span className="text-white">{form1.getValues().cnic_number}</span></div>
                    <div><span className="text-slate-500 block">License</span><span className="text-white">{form2.getValues().bar_council_license}</span></div>
                    <div><span className="text-slate-500 block">City</span><span className="text-white">{form3.getValues().city}</span></div>
                  </div>
                  <div className="pt-4 border-t border-white/5">
                    <p className="text-sm text-slate-500 mb-2">Documents Ready to Upload</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(files).map(([key, file]) => file && (
                         <span key={key} className="badge badge-approved text-[10px]"><CheckCircle size={10}/> {key.replace(/_/g, ' ')}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-6 mt-6 border-t border-white/10">
                  <button onClick={prevStep} disabled={isSubmitting} className="btn-ghost disabled:opacity-50">Back</button>
                  <button onClick={submitApplication} disabled={isSubmitting} className="btn-primary flex items-center gap-2">
                    {isSubmitting ? <><Loader size={16} className="animate-spin" /> Submitting...</> : 'Submit Application'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
