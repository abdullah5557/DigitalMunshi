import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, FileText, Loader, File, ListChecks, Lightbulb } from 'lucide-react'
import { documentAPI } from '@/lib/api'
import { containerVariants, cardVariants, fadeInUp } from '@/lib/animations'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const ACCEPTED = ['image/jpeg', 'image/png', 'application/pdf']
const MAX_SIZE = 10 * 1024 * 1024 // 10MB

function DropZone({ onFiles }) {
  const [dragging, setDragging] = useState(false)

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const files = Array.from(e.dataTransfer.files).filter((f) => ACCEPTED.includes(f.type))
    if (files.length) onFiles(files)
    else toast.error('Only JPEG, PNG, or PDF files are accepted.')
  }, [onFiles])

  return (
    <motion.div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      animate={{ borderColor: dragging ? 'rgba(108,99,255,0.8)' : 'rgba(255,255,255,0.1)' }}
      className={clsx(
        'border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 cursor-pointer',
        dragging ? 'bg-brand-500/10' : 'hover:border-brand-500/40 hover:bg-brand-500/5'
      )}
      onClick={() => document.getElementById('file-input').click()}
    >
      <input
        id="file-input"
        type="file"
        hidden
        accept=".jpg,.jpeg,.png,.pdf"
        multiple
        onChange={(e) => onFiles(Array.from(e.target.files))}
      />
      <motion.div
        animate={dragging ? { scale: 1.1 } : { scale: 1 }}
        className="w-16 h-16 rounded-2xl bg-brand-500/20 flex items-center justify-center mx-auto mb-4"
      >
        <Upload size={28} className="text-brand-400" />
      </motion.div>
      <p className="text-white font-semibold mb-1">Drop files here or click to browse</p>
      <p className="text-sm text-slate-500">JPEG, PNG, PDF · Max 10MB per file</p>
    </motion.div>
  )
}

function DocumentCard({ doc }) {
  const statusColor = {
    pending:    'badge-pending',
    processing: 'badge-review',
    completed:  'badge-approved',
    failed:     'badge-rejected',
  }[doc.processing_status] || 'badge-pending'

  return (
    <motion.div variants={cardVariants} className="glass-hover rounded-2xl p-5">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-gold-500/20 flex items-center justify-center shrink-0">
          <File size={20} className="text-gold-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-white truncate">{doc.original_filename}</p>
            <span className={statusColor}>{doc.processing_status}</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatDistanceToNow(new Date(doc.uploaded_at), { addSuffix: true })}
            {doc.predicted_category && ` · ${doc.predicted_category}`}
          </p>

          {doc.processing_status === 'completed' && (
            <div className="mt-3 space-y-2">
              {doc.ai_summary && (
                <div className="bg-surface-700 rounded-lg p-3">
                  <p className="text-xs text-slate-400 font-medium mb-1">Summary</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{doc.ai_summary}</p>
                </div>
              )}
              {doc.key_clauses?.length > 0 && (
                <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-3">
                  <p className="text-xs text-brand-300 font-medium mb-2 flex items-center gap-1.5">
                    <ListChecks size={12} /> Important Points
                  </p>
                  <ul className="space-y-1.5">
                    {doc.key_clauses.slice(0, 5).map((clause, index) => (
                      <li key={index} className="text-xs text-slate-300 leading-relaxed">
                        {index + 1}. {clause}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {doc.recommended_action && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                  <p className="text-xs text-emerald-400 font-medium mb-1 flex items-center gap-1.5">
                    <Lightbulb size={12} /> Recommended Action
                  </p>
                  <p className="text-xs text-slate-300">{doc.recommended_action}</p>
                </div>
              )}
            </div>
          )}
          {doc.processing_status === 'processing' && (
            <div className="flex items-center gap-2 mt-2">
              <Loader size={12} className="text-brand-400 animate-spin" />
              <p className="text-xs text-slate-400">Analyzing document…</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default function DocumentUpload() {
  const [uploading, setUploading] = useState(false)
  const queryClient = useQueryClient()

  const { data: docs, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn:  () => documentAPI.getAll().then((r) => r.data),
  })

  const uploadMutation = useMutation({
    mutationFn: (files) => {
      const fd = new FormData()
      files.forEach((f) => fd.append('files', f))
      return documentAPI.upload(fd)
    },
    onSuccess: () => {
      toast.success('Document uploaded and analyzed!')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: () => toast.error('Upload failed. Please try again.'),
  })

  const handleFiles = (files) => {
    const valid = files.filter((f) => f.size <= MAX_SIZE)
    if (valid.length < files.length) toast.error('Some files exceeded 10MB and were skipped.')
    if (valid.length) uploadMutation.mutate(valid)
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-8 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Document Analysis</h2>
        <p className="text-slate-400 text-sm mt-1">Upload legal documents for AI-powered OCR extraction and analysis</p>
      </div>

      <DropZone onFiles={handleFiles} />

      {uploadMutation.isPending && (
        <div className="flex items-center gap-3 px-4 py-3 glass rounded-xl">
          <Loader size={16} className="text-brand-400 animate-spin" />
          <p className="text-sm text-slate-300">Uploading and processing…</p>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Your Documents</h3>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
          </div>
        ) : docs?.length ? (
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-3">
            {docs.map((doc) => <DocumentCard key={doc.doc_id} doc={doc} />)}
          </motion.div>
        ) : (
          <div className="glass rounded-2xl p-10 text-center">
            <FileText size={32} className="text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No documents uploaded yet</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
