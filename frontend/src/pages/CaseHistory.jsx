import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Search, MessageSquare, Clock, ChevronRight, Filter } from 'lucide-react'
import { chatAPI } from '@/lib/api'
import { containerVariants, listItemVariants } from '@/lib/animations'
import { formatDistanceToNow, format } from 'date-fns'

const CATEGORIES = ['All', 'Criminal', 'Family', 'Property', 'Labor', 'Civil', 'Constitutional']

export default function CaseHistory() {
  const [search,   setSearch]   = useState('')
  const [category, setCategory] = useState('All')

  const { data: sessions, isLoading } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn:  () => chatAPI.getSessions().then((r) => r.data),
  })

  const filtered = (sessions || []).filter((s) => {
    const matchSearch   = !search   || (s.session_title || '').toLowerCase().includes(search.toLowerCase())
    const matchCategory = category === 'All' || s.category === category
    return matchSearch && matchCategory
  })

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Case History</h2>
        <p className="text-slate-400 text-sm mt-1">All your past legal consultations and interactions</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            placeholder="Search by title or topic…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                category === cat
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-surface-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Session List */}
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
      ) : filtered.length ? (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-3">
          {filtered.map((s, i) => (
            <motion.div key={s.session_id} custom={i} variants={listItemVariants} initial="hidden" animate="visible">
              <Link to={`/chat/${s.session_id}`}
                className="flex items-center gap-4 p-4 glass rounded-2xl hover:border-brand-500/30 transition-all duration-200 group">
                <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center shrink-0">
                  <MessageSquare size={18} className="text-brand-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm truncate">{s.session_title || 'Legal Consultation'}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock size={11} />
                      {formatDistanceToNow(new Date(s.last_activity_at), { addSuffix: true })}
                    </p>
                    <p className="text-xs text-slate-600">{s.total_messages} messages</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {s.category && <span className="badge badge-review text-[10px]">{s.category}</span>}
                  {!s.is_active && <span className="badge badge-free text-[10px]">Closed</span>}
                  <ChevronRight size={16} className="text-slate-600 group-hover:text-brand-400 transition-colors" />
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="glass rounded-2xl p-10 text-center">
          <MessageSquare size={32} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">
            {search || category !== 'All' ? 'No sessions match your filters' : 'No history yet — start a chat!'}
          </p>
          {!search && category === 'All' && (
            <Link to="/chat" className="btn-primary text-sm py-2 px-5 mt-4 inline-block">Start Chat</Link>
          )}
        </div>
      )}
    </motion.div>
  )
}
