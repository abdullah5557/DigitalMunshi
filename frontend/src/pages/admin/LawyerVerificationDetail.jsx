import { useParams, useNavigate, Link } from 'react-router-dom'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminAPI } from '@/lib/api'
import { ArrowLeft, CheckCircle, XCircle, AlertCircle, FileText, Download, ExternalLink, MessageSquare, Loader } from 'lucide-react'
import { fadeInUp, modalVariants, modalBackdrop } from '@/lib/animations'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

// Mock Data structure based on schema for development if API is not ready
const MOCK_LAWYER = {
  lawyer_id: '1',
  full_name: 'Ahmad Khan',
  email: 'ahmad@example.com',
  phone_number: '+923001234567',
  cnic_number: '35202-1234567-1',
  bar_council_name: 'Punjab Bar Council',
  bar_council_license: 'PBC-45678',
  high_court_name: 'Lahore High Court',
  enrollment_number: 'LHC-1234',
  years_of_experience: 8,
  specialization_areas: ['Criminal', 'Family', 'Corporate'],
  city: 'Lahore',
  province: 'Punjab',
  office_address: '123 Legal Complex, Mall Road, Lahore',
  verification_status: 'pending',
  created_at: new Date().toISOString(),
  documents: [
    { document_id: 'd1', document_type: 'cnic_front', file_name: 'cnic_front.jpg', file_url: 'https://via.placeholder.com/600x400.png?text=CNIC+Front', is_verified: false },
    { document_id: 'd2', document_type: 'cnic_back', file_name: 'cnic_back.jpg', file_url: 'https://via.placeholder.com/600x400.png?text=CNIC+Back', is_verified: false },
    { document_id: 'd3', document_type: 'bar_council_certificate', file_name: 'pbc_cert.pdf', file_url: 'https://via.placeholder.com/600x800.png?text=Bar+Certificate', is_verified: false },
  ]
}

function ActionModal({ isOpen, onClose, actionType, onConfirm, isPending }) {
  const [notes, setNotes] = useState('')

  const config = {
    approve: { title: 'Approve Application', color: 'emerald', icon: CheckCircle, btn: 'Approve & Activate' },
    reject: { title: 'Reject Application', color: 'red', icon: XCircle, btn: 'Reject Application' },
    request_docs: { title: 'Request More Documents', color: 'amber', icon: AlertCircle, btn: 'Send Request' }
  }[actionType] || {}

  if (!isOpen) return null

  return (
    <motion.div variants={modalBackdrop} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div variants={modalVariants} className={`glass rounded-2xl w-full max-w-md overflow-hidden border border-${config.color}-500/30`}>
        <div className={`p-5 bg-${config.color}-500/10 border-b border-${config.color}-500/20 flex items-center gap-3`}>
          {config.icon && <config.icon size={20} className={`text-${config.color}-400`} />}
          <h3 className={`text-lg font-bold text-${config.color}-400`}>{config.title}</h3>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-300">
            {actionType === 'approve' ? "You are about to approve this lawyer. They will be notified and their profile will become public." : 
             actionType === 'reject' ? "Please provide a reason for rejection. This will be emailed to the applicant." :
             "Specify which documents are missing or unclear. The applicant will be notified to re-upload."}
          </p>
          <div>
            <label className="text-sm font-medium text-slate-300 mb-1.5 block">Admin Notes (Required)</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter detailed notes here..."
              className="input-field resize-none"
            />
          </div>
          <div className="flex gap-3 pt-4 border-t border-white/10 mt-4">
            <button onClick={onClose} className="btn-ghost flex-1 py-2">Cancel</button>
            <button 
              onClick={() => onConfirm(notes)} 
              disabled={notes.length < 10 || isPending}
              className={`flex-1 py-2 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50
                ${actionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 
                  actionType === 'reject' ? 'bg-red-600 hover:bg-red-500' : 'bg-amber-600 hover:bg-amber-500'}`}
            >
              {isPending ? <Loader size={16} className="animate-spin" /> : config.btn}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function LawyerVerificationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeDoc, setActiveDoc] = useState(null)
  const [modalState, setModalState] = useState({ isOpen: false, type: null })

  // Use mock data if API not ready
  const { data: lawyer = MOCK_LAWYER, isLoading } = useQuery({
    queryKey: ['admin-lawyer', id],
    queryFn: () => adminAPI.getLawyerDetail(id).then(r => r.data).catch(() => MOCK_LAWYER)
  })

  // Set initial active doc once data is loaded
  if (lawyer?.documents?.length > 0 && !activeDoc && !isLoading) {
    setActiveDoc(lawyer.documents[0])
  }

  const statusMutation = useMutation({
    mutationFn: ({ status, notes }) => adminAPI.updateVerifStatus(id, { status, notes }),
    onSuccess: (_, variables) => {
      toast.success(`Application marked as ${variables.status.replace('_', ' ')}`)
      queryClient.invalidateQueries(['admin-lawyer', id])
      setModalState({ isOpen: false, type: null })
      if (variables.status === 'approved' || variables.status === 'rejected') {
        setTimeout(() => navigate('/admin/verifications'), 1500)
      }
    },
    onError: () => toast.error('Failed to update status')
  })

  const docVerifyMutation = useMutation({
    mutationFn: ({ docId, is_verified }) => adminAPI.markDocVerified(id, docId, { is_verified }),
    onSuccess: () => {
      toast.success('Document status updated')
      queryClient.invalidateQueries(['admin-lawyer', id])
    }
  })

  const handleAction = (type) => setModalState({ isOpen: true, type })
  
  const confirmAction = (notes) => {
    let status = ''
    if (modalState.type === 'approve') status = 'approved'
    if (modalState.type === 'reject') status = 'rejected'
    if (modalState.type === 'request_docs') status = 'under_review' // keeps it under review but logs notes
    
    statusMutation.mutate({ status, notes })
  }

  if (isLoading) return <div className="skeleton h-[80vh] w-full rounded-3xl" />

  const isCompleted = lawyer.verification_status === 'approved' || lawyer.verification_status === 'rejected'

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between glass rounded-2xl p-4 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/admin/verifications')} className="p-2 glass rounded-lg text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              {lawyer.full_name} 
              <span className={clsx('badge text-[10px]', 
                lawyer.verification_status === 'approved' ? 'badge-approved' : 
                lawyer.verification_status === 'rejected' ? 'badge-rejected' : 'badge-pending')}
              >
                {lawyer.verification_status.toUpperCase()}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Submitted {format(new Date(lawyer.created_at), 'MMM d, yyyy HH:mm')}</p>
          </div>
        </div>
        
        {!isCompleted && (
          <div className="flex items-center gap-2">
            <button onClick={() => handleAction('request_docs')} className="btn-ghost text-xs py-1.5 px-3">Request Docs</button>
            <button onClick={() => handleAction('reject')} className="bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-xs font-bold py-1.5 px-4 transition-colors">Reject</button>
            <button onClick={() => handleAction('approve')} className="bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg text-xs font-bold py-1.5 px-4 transition-colors">Approve</button>
          </div>
        )}
      </div>

      {/* Main Content Split */}
      <div className="flex-1 flex gap-4 min-h-0">
        
        {/* Left Panel: Data Details */}
        <div className="w-1/3 glass rounded-3xl overflow-y-auto no-scrollbar p-6 space-y-8 border border-white/5">
          
          <section>
            <h3 className="text-sm font-bold text-brand-400 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Personal Details</h3>
            <div className="space-y-3 text-sm">
              <div><p className="text-slate-500 text-xs mb-0.5">Full Name</p><p className="text-white font-medium">{lawyer.full_name}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">CNIC</p><p className="text-white font-medium font-mono">{lawyer.cnic_number}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">Email</p><p className="text-white">{lawyer.email}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">Phone</p><p className="text-white">{lawyer.phone_number}</p></div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-brand-400 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Professional Credentials</h3>
            <div className="space-y-3 text-sm">
              <div><p className="text-slate-500 text-xs mb-0.5">Bar Council</p><p className="text-white font-medium">{lawyer.bar_council_name}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">License Number</p><p className="text-white font-mono bg-surface-700/50 inline-block px-2 py-0.5 rounded">{lawyer.bar_council_license}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">High Court Enrollment</p><p className="text-white">{lawyer.high_court_name} <br/><span className="text-xs text-slate-400 font-mono">{lawyer.enrollment_number}</span></p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">Experience</p><p className="text-white">{lawyer.years_of_experience} Years</p></div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-brand-400 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Practice Details</h3>
            <div className="space-y-3 text-sm">
              <div><p className="text-slate-500 text-xs mb-0.5">Location</p><p className="text-white">{lawyer.city}, {lawyer.province}</p></div>
              <div><p className="text-slate-500 text-xs mb-0.5">Office Address</p><p className="text-white leading-snug">{lawyer.office_address}</p></div>
              <div>
                <p className="text-slate-500 text-xs mb-1">Specializations</p>
                <div className="flex flex-wrap gap-1">
                  {lawyer.specialization_areas?.map(s => <span key={s} className="px-2 py-0.5 bg-surface-700 text-slate-300 rounded text-[10px]">{s}</span>)}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Panel: Document Viewer */}
        <div className="flex-1 glass rounded-3xl overflow-hidden border border-white/5 flex flex-col">
          {/* Doc Tabs */}
          <div className="flex overflow-x-auto no-scrollbar border-b border-white/5 bg-surface-800/50 p-2 gap-2">
            {lawyer.documents?.map(doc => (
              <button
                key={doc.document_id}
                onClick={() => setActiveDoc(doc)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                  activeDoc?.document_id === doc.document_id ? 'bg-surface-700 text-brand-400 shadow-inner' : 'text-slate-400 hover:text-white hover:bg-surface-700/50'
                )}
              >
                <FileText size={14} />
                {doc.document_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                {doc.is_verified && <CheckCircle size={12} className="text-emerald-500 ml-1" />}
              </button>
            ))}
          </div>

          {/* Viewer Area */}
          <div className="flex-1 bg-surface-900 p-4 relative overflow-hidden flex flex-col items-center justify-center">
            {activeDoc ? (
              <>
                {/* Simulated Viewer for Images/PDFs */}
                <div className="w-full h-full max-w-3xl border border-white/10 rounded-xl overflow-hidden bg-surface-800 flex items-center justify-center relative group">
                  <img src={activeDoc.file_url} alt={activeDoc.document_type} className="max-w-full max-h-full object-contain" />
                  
                  {/* Action overlay */}
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a href={activeDoc.file_url} target="_blank" rel="noreferrer" className="p-2 glass rounded-lg text-white hover:bg-brand-500/50 transition-colors" title="Open in new tab">
                      <ExternalLink size={16} />
                    </a>
                  </div>
                </div>

                {/* Verification Control Bar */}
                {!isCompleted && (
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 glass rounded-2xl p-2 border border-white/10 shadow-2xl flex items-center gap-2">
                    <button 
                      onClick={() => docVerifyMutation.mutate({ docId: activeDoc.document_id, is_verified: true })}
                      className={clsx("px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors", activeDoc.is_verified ? "bg-emerald-500 text-white" : "text-emerald-400 hover:bg-emerald-500/20")}
                    >
                      <CheckCircle size={16}/> {activeDoc.is_verified ? 'Verified' : 'Mark Verified'}
                    </button>
                    <div className="w-px h-6 bg-white/10 mx-1" />
                    <button 
                      onClick={() => docVerifyMutation.mutate({ docId: activeDoc.document_id, is_verified: false })}
                      className={clsx("px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors", !activeDoc.is_verified ? "bg-amber-500/20 text-amber-400" : "text-slate-400 hover:text-amber-400 hover:bg-amber-500/10")}
                    >
                      <AlertCircle size={16}/> Unverified
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-slate-500 flex flex-col items-center">
                <FileText size={48} className="mb-4 opacity-50"/>
                <p>No documents uploaded or selected</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        <ActionModal 
          isOpen={modalState.isOpen} 
          onClose={() => setModalState({ isOpen: false, type: null })}
          actionType={modalState.type}
          onConfirm={confirmAction}
          isPending={statusMutation.isPending}
        />
      </AnimatePresence>
    </motion.div>
  )
}
