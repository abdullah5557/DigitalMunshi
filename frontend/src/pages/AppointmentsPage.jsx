import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Search, Star, MapPin, Briefcase, Filter, Calendar, ChevronRight } from 'lucide-react'
import { lawyerAPI } from '@/lib/api'
import { containerVariants, cardVariants, fadeInUp } from '@/lib/animations'

const SPECIALIZATIONS = ['All', 'Criminal', 'Family', 'Property', 'Labor', 'Civil', 'Corporate', 'Constitutional']
const PROVINCES = ['All Provinces', 'Punjab', 'Sindh', 'KPK', 'Balochistan', 'Islamabad']

function LawyerCard({ lawyer }) {
  return (
    <motion.div variants={cardVariants}>
      <Link to={`/lawyers/${lawyer.lawyer_id}`} className="glass-hover rounded-2xl p-5 flex gap-4 group block">
        {/* Avatar */}
        <div className="w-14 h-14 rounded-xl shrink-0 overflow-hidden bg-gradient-to-br from-brand-500 to-gold-500 flex items-center justify-center">
          {lawyer.profile_image_url
            ? <img src={lawyer.profile_image_url} alt={lawyer.full_name} className="w-full h-full object-cover" />
            : <span className="text-xl font-bold text-white">{lawyer.full_name[0]}</span>}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-white truncate">{lawyer.full_name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <MapPin size={11} className="text-slate-500" />
                <p className="text-xs text-slate-500">{lawyer.city}, {lawyer.province}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Star size={13} className="text-gold-400 fill-gold-400" />
              <span className="text-sm font-semibold text-white">{Number(lawyer.average_rating).toFixed(1)}</span>
              <span className="text-xs text-slate-500">({lawyer.total_reviews})</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mt-2">
            {(lawyer.specialization_areas || []).slice(0, 3).map((s) => (
              <span key={s} className="badge badge-review text-[10px]">{s}</span>
            ))}
            {(lawyer.specialization_areas || []).length > 3 && (
              <span className="badge badge-free text-[10px]">+{lawyer.specialization_areas.length - 3}</span>
            )}
          </div>

          <div className="flex items-center justify-between mt-3">
            <p className="text-sm font-bold text-white">
              PKR {lawyer.consultation_fee_pkr.toLocaleString()}
              <span className="text-xs font-normal text-slate-500"> / session</span>
            </p>
            <div className="flex items-center gap-2">
              {lawyer.is_available_online && <span className="badge-online">Online</span>}
              <span className="text-brand-400 group-hover:text-brand-300 transition-colors">
                <ChevronRight size={16} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export default function AppointmentsPage() {
  const [search,   setSearch]   = useState('')
  const [spec,     setSpec]     = useState('All')
  const [province, setProvince] = useState('All Provinces')
  const [maxFee,   setMaxFee]   = useState('')
  const [minRating,setMinRating]= useState('')

  const { data: lawyers, isLoading } = useQuery({
    queryKey: ['lawyers', { search, spec, province, maxFee, minRating }],
    queryFn: () => lawyerAPI.search({
      search:         search     || undefined,
      specialization: spec !== 'All' ? spec : undefined,
      province:       province !== 'All Provinces' ? province : undefined,
      max_fee:        maxFee     || undefined,
      min_rating:     minRating  || undefined,
    }).then((r) => r.data),
  })

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Find a Lawyer</h2>
        <p className="text-slate-400 text-sm mt-1">Browse verified Pakistani lawyers by specialization, city, and fee</p>
      </div>

      {/* Search + Filters */}
      <div className="glass rounded-2xl p-5 space-y-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input placeholder="Search by name, city, or bar council…" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select value={province} onChange={(e) => setProvince(e.target.value)} className="input-field text-sm">
            {PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <input type="number" placeholder="Max fee (PKR)" value={maxFee} onChange={(e) => setMaxFee(e.target.value)} className="input-field text-sm" />
          <input type="number" placeholder="Min rating (1-5)" min={1} max={5} value={minRating} onChange={(e) => setMinRating(e.target.value)} className="input-field text-sm" />
          <button onClick={() => { setSearch(''); setSpec('All'); setProvince('All Provinces'); setMaxFee(''); setMinRating('') }}
            className="btn-ghost text-sm">Clear Filters</button>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {SPECIALIZATIONS.map((s) => (
            <button key={s} onClick={() => setSpec(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                spec === s ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-slate-400 hover:text-white hover:bg-surface-700'
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
        </div>
      ) : lawyers?.length ? (
        <div>
          <p className="text-sm text-slate-400 mb-4">{lawyers.length} lawyer{lawyers.length !== 1 ? 's' : ''} found</p>
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lawyers.map((l) => <LawyerCard key={l.lawyer_id} lawyer={l} />)}
          </motion.div>
        </div>
      ) : (
        <div className="glass rounded-2xl p-10 text-center">
          <Briefcase size={32} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No lawyers found matching your criteria</p>
        </div>
      )}
    </motion.div>
  )
}
