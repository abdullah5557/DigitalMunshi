import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Send, Mic, MicOff, Plus, Search, X, Bot, User,
  ChevronRight, BookOpen, Calendar, Volume2, Copy,
  FileText, RotateCcw, Brain, Scale
} from 'lucide-react'
import { chatAPI } from '@/lib/api'
import { useAuthStore, useChatStore, useUIStore } from '@/store/useStore'
import { messageVariants, typingVariants, containerVariants, listItemVariants } from '@/lib/animations'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

// ── Typing Dots Component ──────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
          className="w-2 h-2 rounded-full bg-brand-400"
        />
      ))}
    </div>
  )
}

// ── Message Bubble Component ───────────────────────────────
function MessageBubble({ msg }) {
  const isUser = msg.role === 'user'
  const [expanded, setExpanded] = useState(false)
  const confidence =
    msg.ai_confidence_score === 0 || msg.ai_confidence_score
      ? Number(msg.ai_confidence_score)
      : null

  const copyText = () => {
    navigator.clipboard.writeText(msg.content_text)
    toast.success('Copied to clipboard')
  }

  return (
    <motion.div
      variants={messageVariants(isUser)}
      initial="initial"
      animate="animate"
      className={`flex items-end gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
        isUser ? 'bg-brand-500' : 'bg-gradient-to-br from-gold-500 to-amber-700'
      }`}>
        {isUser ? <User size={14} className="text-white" /> : <Scale size={14} className="text-white" />}
      </div>

      <div className={`max-w-[78%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        {isUser ? (
          <div className="bubble-user">{msg.content_text}</div>
        ) : (
          <div className="bubble-ai space-y-2">
            {/* AI structured response */}
            <p className="text-slate-100 leading-relaxed whitespace-pre-wrap">{msg.content_text}</p>

            {/* Law references */}
            {msg.law_references?.length > 0 && (
              <div className="border-t border-white/[0.08] pt-2 mt-2">
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 font-medium"
                >
                  <BookOpen size={11} />
                  {msg.law_references.length} Law Reference{msg.law_references.length > 1 ? 's' : ''}
                  <ChevronRight size={11} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} />
                </button>
                <AnimatePresence>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mt-2 space-y-1"
                    >
                      {msg.law_references.map((ref, i) => (
                        <p key={i} className="text-xs text-slate-400 bg-surface-900/50 px-2 py-1.5 rounded-lg">
                          📖 {ref}
                        </p>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* AI metadata */}
            {(msg.classified_category || confidence !== null) && (
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                {msg.classified_category && (
                  <span>Category: {msg.classified_category}</span>
                )}
                {confidence !== null && (
                  <span>Confidence: {(confidence * 100).toFixed(1)}%</span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className={`flex items-center gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
          <p className="text-[10px] text-slate-600">
            {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
          </p>
          {!isUser && (
            <button onClick={copyText} className="text-slate-600 hover:text-slate-400 transition-colors">
              <Copy size={11} />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ── Session List Item ──────────────────────────────────────
function SessionItem({ session, isActive, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ x: 2 }}
      className={clsx(
        'w-full text-left p-3 rounded-xl transition-all duration-150',
        isActive ? 'bg-brand-500/20 border border-brand-500/30' : 'hover:bg-surface-700'
      )}
    >
      <p className="text-sm font-medium text-white truncate">{session.session_title || 'New Session'}</p>
      <div className="flex items-center gap-2 mt-1">
        {session.category && (
          <span className="badge badge-review text-[10px]">{session.category}</span>
        )}
        <p className="text-[10px] text-slate-500">
          {formatDistanceToNow(new Date(session.last_activity_at), { addSuffix: true })}
        </p>
      </div>
    </motion.button>
  )
}

// ── Context Panel ──────────────────────────────────────────
function ContextPanel({ session, memory }) {
  const navigate = useNavigate()
  return (
    <div className="h-full flex flex-col gap-4 overflow-y-auto no-scrollbar p-4">
      {/* Session Category */}
      {session?.category && (
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1 uppercase tracking-wider">Case Category</p>
          <span className="badge badge-review">{session.category}</span>
        </div>
      )}

      {/* Suggested Actions */}
      <div className="glass rounded-xl p-4 space-y-2">
        <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Quick Actions</p>
        <button
          onClick={() => navigate('/drafts')}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-surface-700 hover:text-white transition-colors text-left"
        >
          <FileText size={14} className="text-gold-400" /> Generate Draft
        </button>
        <button
          onClick={() => navigate('/appointments')}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-surface-700 hover:text-white transition-colors text-left"
        >
          <Calendar size={14} className="text-emerald-400" /> Book a Lawyer
        </button>
      </div>

      {/* Memory Snapshot */}
      {memory?.accumulated_summary && (
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Brain size={14} className="text-brand-400" />
            <p className="text-xs text-slate-500 uppercase tracking-wider">AI Memory</p>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed line-clamp-6">{memory.accumulated_summary}</p>
          {memory.known_legal_categories?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {memory.known_legal_categories.map((c) => (
                <span key={c} className="badge badge-review text-[10px]">{c}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main ChatInterface ─────────────────────────────────────
export default function ChatInterface() {
  const { sessionId } = useParams()
  const navigate      = useNavigate()
  const queryClient   = useQueryClient()
  const endRef        = useRef(null)
  const inputRef      = useRef(null)

  const { user }  = useAuthStore()
  const {
    sessions, setSessions, activeSessionId, setActiveSession,
    messages, addMessage, setMessages, isTyping, setTyping,
    isRecording, setRecording
  } = useChatStore()

  const [input,         setInput]         = useState('')
  const [searchQuery,   setSearchQuery]   = useState('')
  const [showNewForm,   setShowNewForm]   = useState(false)
  const [contextOpen,   setContextOpen]   = useState(true)

  const currentSessionId = sessionId || activeSessionId

  // Fetch sessions — onSuccess is gone in RQ v5, use useEffect instead
  const { data: sessionsData } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn:  () => chatAPI.getSessions().then((r) => Array.isArray(r.data) ? r.data : r.data?.data ?? []),
  })
  useEffect(() => { if (sessionsData) setSessions(sessionsData) }, [sessionsData])

  // Fetch messages for active session
  const { data: messagesData } = useQuery({
    queryKey: ['chat-messages', currentSessionId],
    queryFn:  () => chatAPI.getMessages(currentSessionId).then((r) => Array.isArray(r.data) ? r.data : r.data?.data ?? []),
    enabled:  !!currentSessionId,
  })
  useEffect(() => { if (messagesData && currentSessionId) setMessages(currentSessionId, messagesData) }, [messagesData, currentSessionId])

  // Fetch long-term memory
  const { data: memoryData } = useQuery({
    queryKey: ['user-memory'],
    queryFn:  () => chatAPI.getMemory().then((r) => r.data),
  })

  // Get current session info
  const currentSession = sessions.find((s) => s.session_id === currentSessionId)

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: (text) => chatAPI.sendMessage(currentSessionId, { content_text: text, input_type: 'text' }),
    onMutate: (text) => {
      const userMsg = {
        message_id: `temp-${Date.now()}`,
        session_id: currentSessionId,
        user_id:    user?.user_id,
        role:       'user',
        content_text: text,
        created_at: new Date().toISOString(),
        law_references: null,
      }
      addMessage(currentSessionId, userMsg)
      setTyping(true)
    },
    onSuccess: (res) => {
      // Backend returns { userMessage, aiMessage }
      const aiMsg = res.data?.aiMessage || res.data?.ai_message
      if (aiMsg?.content_text?.startsWith('API Error:')) {
        toast.error('AI service is not configured correctly on the backend. Please check the Groq API key.')
      }
      if (aiMsg) addMessage(currentSessionId, aiMsg)
      setTyping(false)
      queryClient.invalidateQueries({ queryKey: ['chat-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['chat-messages', currentSessionId] })
    },
    onError: () => {
      setTyping(false)
      toast.error('Failed to send message. Please try again.')
    },
  })

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: () => chatAPI.createSession({ session_title: 'New Legal Consultation', language: 'en' }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['chat-sessions'] })
      // Backend returns session directly OR nested under .data
      const session = res.data?.session_id ? res.data : res.data?.data
      if (session?.session_id) {
        setActiveSession(session.session_id)
        navigate(`/chat/${session.session_id}`)
      }
      setShowNewForm(false)
    },
  })

  // Scroll to bottom on new messages
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages[currentSessionId], isTyping])

  const handleSend = () => {
    if (!input.trim() || !currentSessionId) return
    sendMutation.mutate(input.trim())
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const filteredSessions = (sessions || []).filter((s) =>
    !searchQuery || (s.session_title || '').toLowerCase().includes(searchQuery.toLowerCase())
  )
  const currentMessages = messages[currentSessionId] || []

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-0 rounded-2xl overflow-hidden border border-white/[0.06]">

      {/* ── Session List (Left) ─────────────── */}
      <div className="w-72 shrink-0 flex flex-col bg-surface-800 border-r border-white/[0.06]">
        <div className="p-4 border-b border-white/[0.06]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Sessions</h3>
            <button
              id="new-session-btn"
              onClick={() => createSessionMutation.mutate()}
              disabled={createSessionMutation.isPending}
              className="w-7 h-7 rounded-lg bg-brand-500 hover:bg-brand-600 flex items-center justify-center transition-colors"
            >
              <Plus size={14} className="text-white" />
            </button>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              placeholder="Search sessions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-8 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-1">
          {filteredSessions.map((s) => (
            <SessionItem
              key={s.session_id}
              session={s}
              isActive={s.session_id === currentSessionId}
              onClick={() => {
                setActiveSession(s.session_id)
                navigate(`/chat/${s.session_id}`)
              }}
            />
          ))}
          {filteredSessions.length === 0 && (
            <div className="text-center py-8">
              <Bot size={24} className="text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-500">No sessions yet</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Chat Window (Center) ────────────── */}
      <div className="flex-1 flex flex-col bg-surface-900/60">
        {!currentSessionId ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center glow-brand"
            >
              <Scale size={36} className="text-white" />
            </motion.div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-white mb-2">Digital Munshi AI</h3>
              <p className="text-slate-400 text-sm max-w-sm">Your AI-powered legal assistant. Ask any question about Pakistani law in English or Urdu.</p>
            </div>
            <button
              id="start-chat-btn"
              onClick={() => createSessionMutation.mutate()}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={16} /> Start New Session
            </button>
          </div>
        ) : (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-4">
              <AnimatePresence>
                {currentMessages.map((msg) => (
                  <MessageBubble key={msg.message_id} msg={msg} />
                ))}
                {isTyping && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-end gap-2"
                  >
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gold-500 to-amber-700 flex items-center justify-center">
                      <Scale size={14} className="text-white" />
                    </div>
                    <div className="bubble-ai">
                      <TypingDots />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={endRef} />
            </div>

            {/* Input Bar */}
            <div className="p-4 border-t border-white/[0.06] bg-surface-800/60">
              <div className="flex items-end gap-3">
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    id="chat-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask a legal question in English or Urdu..."
                    rows={1}
                    className="input-field resize-none pr-10 py-3 min-h-[48px] max-h-40"
                    style={{ overflowY: input.split('\n').length > 3 ? 'auto' : 'hidden' }}
                  />
                </div>

                {/* Voice FAB */}
                <motion.button
                  id="voice-btn"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.93 }}
                  animate={isRecording ? { boxShadow: ['0 0 0 0 rgba(239,68,68,0.7)', '0 0 0 16px rgba(239,68,68,0)'] } : {}}
                  transition={{ repeat: isRecording ? Infinity : 0, duration: 1.4 }}
                  onClick={() => setRecording(!isRecording)}
                  className={clsx(
                    'w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 shrink-0',
                    isRecording ? 'bg-red-500 text-white' : 'bg-surface-700 text-slate-400 hover:text-white hover:bg-surface-600'
                  )}
                >
                  {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
                </motion.button>

                {/* Send */}
                <motion.button
                  id="send-btn"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSend}
                  disabled={!input.trim() || sendMutation.isPending}
                  className="w-12 h-12 rounded-xl bg-brand-500 hover:bg-brand-600 flex items-center justify-center transition-colors disabled:opacity-50 shrink-0"
                >
                  <Send size={18} className="text-white" />
                </motion.button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Context Panel (Right) ───────────── */}
      <AnimatePresence>
        {contextOpen && currentSessionId && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="shrink-0 bg-surface-800 border-l border-white/[0.06] overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Brain size={14} className="text-brand-400" />
                <span className="text-xs font-semibold text-white">AI Context</span>
              </div>
              <button onClick={() => setContextOpen(false)} className="text-slate-500 hover:text-white">
                <X size={14} />
              </button>
            </div>
            <ContextPanel session={currentSession} memory={memoryData} />
          </motion.div>
        )}
      </AnimatePresence>
      {!contextOpen && currentSessionId && (
        <button
          onClick={() => setContextOpen(true)}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 glass rounded-lg text-slate-400 hover:text-white"
        >
          <Brain size={16} />
        </button>
      )}
    </div>
  )
}
