import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminAPI } from '@/lib/api'
import { ShieldCheck, Search, Filter, Calendar, MapPin, ChevronRight, FileText, CheckCircle, XCircle } from 'lucide-react'
import { containerVariants, cardVariants, fadeInUp } from '@/lib/animations'
import { formatDistanceToNow, format } from 'date-fns'
import clsx from 'clsx'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

// Mock data to use while backend isn't ready
const MOCK_QUEUE = [
  { lawyer_id: '1', full_name: 'Ahmad Khan', city: 'Lahore', bar_council_name: 'Punjab Bar Council', submission_date: new Date().toISOString(), status: 'pending' },
  { lawyer_id: '2', full_name: 'Sara Ali', city: 'Karachi', bar_council_name: 'Sindh Bar Council', submission_date: new Date(Date.now() - 86400000).toISOString(), status: 'under_review' },
  { lawyer_id: '3', full_name: 'Usman Tariq', city: 'Islamabad', bar_council_name: 'Islamabad Bar Council', submission_date: new Date(Date.now() - 172800000).toISOString(), status: 'pending' },
]

const COLUMNS = [
  { id: 'pending', label: 'Pending Review', color: 'amber' },
  { id: 'under_review', label: 'Under Review', color: 'blue' },
  { id: 'approved', label: 'Approved', color: 'emerald' },
  { id: 'rejected', label: 'Rejected', color: 'red' }
]

export default function VerificationQueue() {
  const [search, setSearch] = useState('')
  const queryClient = useQueryClient()

  // Use mock data if API fails or returns undefined
  const { data: queue = MOCK_QUEUE, isLoading } = useQuery({
    queryKey: ['verification-queue'],
    queryFn: () => adminAPI.getVerifQueue().then(r => r.data).catch(() => MOCK_QUEUE)
  })

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminAPI.updateVerifStatus(id, { status }),
    onSuccess: () => {
      toast.success('Status updated successfully')
      queryClient.invalidateQueries(['verification-queue'])
    },
    onError: () => toast.error('Failed to update status')
  })

  const handleDragStart = (e, lawyerId) => {
    e.dataTransfer.setData('lawyerId', lawyerId)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = (e, columnId) => {
    const lawyerId = e.dataTransfer.getData('lawyerId')
    if (lawyerId) {
      // In a real app, you might want to open a modal for notes before approving/rejecting via drag
      updateStatusMutation.mutate({ id: lawyerId, status: columnId })
    }
  }

  if (isLoading) {
    return <div className="skeleton h-96 w-full rounded-3xl" />
  }

  const filteredQueue = queue.filter(l => l.full_name.toLowerCase().includes(search.toLowerCase()) || l.city.toLowerCase().includes(search.toLowerCase()))

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldCheck className="text-brand-400"/> Verification Queue
          </h2>
          <p className="text-slate-400 text-sm mt-1">Manage lawyer onboarding and document verification</p>
        </div>
        
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input 
            placeholder="Search applicants..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            className="input-field pl-10" 
          />
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 min-h-[500px] overflow-x-auto pb-4">
        {COLUMNS.map(col => {
          const colItems = filteredQueue.filter(item => item.status === col.id)
          
          return (
            <div 
              key={col.id} 
              className="bg-surface-800/50 rounded-3xl border border-white/5 flex flex-col min-w-[300px]"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              {/* Column Header */}
              <div className={`p-4 border-b border-white/5 flex items-center justify-between`}>
                <h3 className={`text-sm font-bold text-${col.color}-400 uppercase tracking-wider`}>{col.label}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold bg-${col.color}-500/20 text-${col.color}-400`}>
                  {colItems.length}
                </span>
              </div>

              {/* Column Cards */}
              <div className="p-4 flex-1 overflow-y-auto no-scrollbar space-y-3">
                <AnimatePresence>
                  {colItems.map(item => (
                    <motion.div
                      key={item.lawyer_id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      draggable
                      onDragStart={(e) => handleDragStart(e, item.lawyer_id)}
                      className="kanban-card group"
                    >
                      <Link to={`/admin/lawyers/${item.lawyer_id}`} className="block">
                        <div className="flex justify-between items-start mb-3">
                          <p className="font-bold text-white text-sm group-hover:text-brand-400 transition-colors">{item.full_name}</p>
                          <span className="text-xs text-slate-500">{formatDistanceToNow(new Date(item.submission_date), { addSuffix: true })}</span>
                        </div>
                        
                        <div className="space-y-1.5 mb-3">
                          <p className="text-xs text-slate-400 flex items-center gap-1.5"><MapPin size={12}/> {item.city}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1.5"><FileText size={12}/> {item.bar_council_name}</p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/5">
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider">ID: {item.lawyer_id.slice(0,8)}</span>
                          <ChevronRight size={14} className="text-slate-600 group-hover:text-brand-400 transition-transform group-hover:translate-x-1" />
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {colItems.length === 0 && (
                  <div className="h-24 flex items-center justify-center border-2 border-dashed border-white/5 rounded-xl">
                    <p className="text-xs text-slate-500">Drop here</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
