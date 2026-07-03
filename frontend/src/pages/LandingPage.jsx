import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Scale, MessageSquare, FileText, Calendar, Shield,
  Star, ChevronRight, Zap, Globe, Lock, ArrowRight,
  CheckCircle, Users, BookOpen
} from 'lucide-react'
import { containerVariants, cardVariants, fadeInUp, fadeIn } from '@/lib/animations'

const FEATURES = [
  { icon: MessageSquare, title: 'AI Legal Chat',         desc: 'Ask any legal question in English or Urdu. Get clear, structured answers with law references.',   color: 'from-brand-500 to-brand-700' },
  { icon: FileText,      title: 'Document Analysis',     desc: 'Upload court notices, contracts, or FIRs. Our AI extracts key clauses and recommends actions.',      color: 'from-violet-500 to-purple-700' },
  { icon: BookOpen,      title: 'Legal Draft Generator', desc: 'Generate FIRs, legal notices, affidavits, and bail applications in minutes.',                         color: 'from-gold-500 to-amber-700' },
  { icon: Calendar,      title: 'Lawyer Appointments',   desc: 'Book verified Pakistani lawyers filtered by city, specialization, and consultation fee.',              color: 'from-emerald-500 to-teal-700' },
  { icon: Globe,         title: 'Bilingual Support',     desc: 'Full English and Urdu interface with proper RTL support for Urdu speakers across Pakistan.',          color: 'from-sky-500 to-blue-700' },
  { icon: Lock,          title: 'Secure & Private',      desc: 'All conversations are encrypted and private. Your legal matters stay confidential.',                   color: 'from-rose-500 to-red-700' },
]

const PLANS = [
  {
    name: 'Free',
    price: '0',
    period: '/month',
    badge: null,
    features: ['10 AI queries/month', 'Basic legal chat', 'English support only', 'Community support'],
    cta: 'Get Started Free',
    variant: 'ghost',
    highlight: false,
  },
  {
    name: 'Premium',
    price: '799',
    period: '/month',
    badge: 'Most Popular',
    features: ['Unlimited AI queries', 'Voice input & output', 'Document OCR analysis', 'Legal draft generation', 'Appointment booking', 'English + Urdu support', 'Priority support'],
    cta: 'Start Premium',
    variant: 'primary',
    highlight: true,
  },
  {
    name: 'Premium Yearly',
    price: '7,499',
    period: '/year',
    badge: 'Best Value',
    features: ['Everything in Premium', 'Save 22% vs monthly', 'Priority queue for appointments', 'Dedicated support', 'Early access to new features'],
    cta: 'Go Yearly',
    variant: 'gold',
    highlight: false,
  },
]

const STATS = [
  { value: '50,000+', label: 'Queries Answered' },
  { value: '2,000+',  label: 'Verified Lawyers'  },
  { value: '4.8★',    label: 'Average Rating'     },
  { value: '98%',     label: 'User Satisfaction'  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-900 overflow-x-hidden">

      {/* ── Navbar ───────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 h-16 glass border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
            <Scale size={16} className="text-white" />
          </div>
          <span className="font-bold text-white">Digital Munshi <span className="gradient-text">AI</span></span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
          <a href="#features"  className="hover:text-white transition-colors">Features</a>
          <a href="#pricing"   className="hover:text-white transition-colors">Pricing</a>
          <a href="#lawyers"   className="hover:text-white transition-colors">For Lawyers</a>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login"    className="btn-ghost text-sm py-2 px-4">Sign In</Link>
          <Link to="/register" className="btn-primary text-sm py-2 px-4">Get Started</Link>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────── */}
      <section className="relative pt-32 pb-20 px-6 text-center hero-bg">
        {/* Animated orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
            className="absolute top-20 left-1/4 w-96 h-96 rounded-full bg-brand-500 blur-3xl opacity-15"
          />
          <motion.div
            animate={{ scale: [1.2, 1, 1.2], opacity: [0.1, 0.18, 0.1] }}
            transition={{ repeat: Infinity, duration: 8, ease: 'easeInOut', delay: 2 }}
            className="absolute top-32 right-1/4 w-80 h-80 rounded-full bg-gold-500 blur-3xl opacity-10"
          />
        </div>

        <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="relative max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-brand-500/30 text-sm text-brand-400 font-medium mb-6"
          >
            <Zap size={14} className="text-gold-400" />
            Pakistan's First AI-Powered Legal Assistant
          </motion.div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white leading-tight mb-6">
            Legal Guidance for <br />
            <span className="gradient-text">Every Pakistani</span>
          </h1>

          <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10">
            Get instant legal advice, analyze documents, generate legal drafts, and book
            verified lawyers — all in English or Urdu. Justice made accessible.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="btn-primary text-base py-4 px-8 flex items-center gap-2">
              Start Free Today <ArrowRight size={18} />
            </Link>
            <Link to="/lawyer/register" className="btn-ghost text-base py-4 px-8">
              Register as a Lawyer
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 mt-8 text-sm text-slate-500">
            {['No credit card required', 'Free plan available', 'Secure & private'].map((t) => (
              <div key={t} className="flex items-center gap-1.5">
                <CheckCircle size={14} className="text-emerald-500" />
                {t}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Stats ────────────────────────────── */}
      <section className="py-12 px-6 border-y border-white/[0.06]">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center"
        >
          {STATS.map((s) => (
            <motion.div key={s.label} variants={cardVariants}>
              <p className="text-3xl font-black gradient-text">{s.value}</p>
              <p className="text-sm text-slate-400 mt-1">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Features ─────────────────────────── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div variants={fadeInUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <h2 className="section-title">Everything You Need, <span className="gradient-text">In One Place</span></h2>
            <p className="section-subtitle max-w-2xl mx-auto">
              From AI-powered legal advice to verified lawyer consultations, Digital Munshi covers the full legal journey.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <motion.div key={title} variants={cardVariants} className="glass-hover p-6 rounded-2xl group">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <Icon size={22} className="text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────── */}
      <section id="pricing" className="py-24 px-6 bg-surface-800/30">
        <div className="max-w-5xl mx-auto">
          <motion.div variants={fadeInUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <h2 className="section-title">Simple, <span className="gradient-text">Transparent Pricing</span></h2>
            <p className="section-subtitle">Affordable legal guidance for every Pakistani citizen.</p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {PLANS.map((plan) => (
              <motion.div
                key={plan.name}
                variants={cardVariants}
                className={`relative p-6 rounded-2xl border transition-all duration-300 ${
                  plan.highlight
                    ? 'border-brand-500/60 bg-brand-500/10 shadow-lg shadow-brand-500/20'
                    : 'glass border-white/[0.08]'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-brand-500 to-gold-500 text-white">
                    {plan.badge}
                  </span>
                )}
                <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mt-2 mb-4">
                  <span className="text-xs text-slate-400">PKR</span>
                  <span className="text-4xl font-black text-white">{plan.price}</span>
                  <span className="text-sm text-slate-400">{plan.period}</span>
                </div>
                <ul className="space-y-2 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle size={14} className="text-emerald-400 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`w-full text-center block py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 ${
                    plan.variant === 'primary' ? 'btn-primary' :
                    plan.variant === 'gold'    ? 'btn-gold'    : 'btn-ghost'
                  }`}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── For Lawyers ──────────────────────── */}
      <section id="lawyers" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="glass rounded-3xl p-10 md:p-16 flex flex-col md:flex-row items-center gap-10"
          >
            <div className="flex-1">
              <span className="badge badge-premium mb-4">For Legal Professionals</span>
              <h2 className="text-4xl font-black text-white leading-tight mb-4">
                Grow Your Practice with <span className="gradient-text">Digital Munshi</span>
              </h2>
              <p className="text-slate-400 leading-relaxed mb-6">
                Register your verified credentials and get discovered by clients across Pakistan.
                Manage appointments, build your reputation, and expand your reach digitally.
              </p>
              <ul className="space-y-3 mb-8">
                {['Get discovered by thousands of clients', 'Manage your schedule online', 'Build a verified public profile', 'Receive secure appointment payments'].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle size={14} className="text-brand-400" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/lawyer/register" className="btn-primary inline-flex items-center gap-2">
                Apply as a Lawyer <ChevronRight size={16} />
              </Link>
            </div>
            <div className="w-full md:w-64 shrink-0">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="w-40 h-40 mx-auto rounded-3xl bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center shadow-2xl glow-brand"
              >
                <Scale size={64} className="text-white" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────── */}
      <footer className="border-t border-white/[0.06] py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <Scale size={14} className="text-white" />
            </div>
            <span className="text-sm font-semibold text-white">Digital Munshi AI</span>
          </div>
          <p className="text-sm text-slate-500">© 2025 Digital Munshi AI. All rights reserved. Pakistan.</p>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
