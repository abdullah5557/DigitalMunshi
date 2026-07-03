import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Download,
  FileText,
  Gavel,
  Home,
  Loader,
  Scale,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import { Document, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'
import { fadeInUp } from '@/lib/animations'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CATEGORY_CONFIG = {
  tenant: {
    label: 'Tenant',
    icon: Home,
    draftTitle: 'Legal Notice Against Illegal Eviction / Tenancy Dispute',
    fields: [
      ['applicant_name', 'Tenant Name', 'text', 'e.g. Ali Raza'],
      ['opposite_party', 'Landlord Name', 'text', 'e.g. Ahmed Khan'],
      ['property_address', 'Property Address', 'text', 'House / flat address'],
      ['rent_amount', 'Rent Amount', 'text', 'e.g. PKR 45,000 per month'],
      ['issue_type', 'Issue Type', 'select', ['Illegal eviction', 'Security deposit', 'Rent increase', 'Utility disconnection']],
      ['facts', 'Facts / Details', 'textarea', 'Explain what happened, dates, notices, threats, payments, etc.'],
      ['relief', 'Required Action', 'text', 'e.g. Stop eviction and restore peaceful possession'],
    ],
  },
  criminal: {
    label: 'Criminal',
    icon: AlertTriangle,
    draftTitle: 'Application for Registration of FIR / Criminal Complaint',
    fields: [
      ['applicant_name', 'Applicant Name', 'text', 'Your full name'],
      ['opposite_party', 'Accused Name', 'text', 'If known'],
      ['incident_date', 'Incident Date', 'date', ''],
      ['incident_place', 'Incident Place', 'text', 'Location of incident'],
      ['police_station', 'Police Station', 'text', 'Relevant police station'],
      ['facts', 'Incident Details', 'textarea', 'Explain the offence, witnesses, loss, threats, evidence, etc.'],
      ['relief', 'Requested Action', 'text', 'e.g. Register FIR and investigate the matter'],
    ],
  },
  family: {
    label: 'Family',
    icon: Users,
    draftTitle: 'Family Law Application',
    fields: [
      ['applicant_name', 'Applicant Name', 'text', 'Your full name'],
      ['opposite_party', 'Other Party / Spouse Name', 'text', 'Spouse or respondent name'],
      ['marriage_date', 'Marriage Date', 'date', ''],
      ['children_details', 'Children Details', 'text', 'Names/ages if relevant'],
      ['issue_type', 'Issue Type', 'select', ['Khula', 'Maintenance', 'Child custody', 'Dowry / dower']],
      ['facts', 'Facts / Details', 'textarea', 'Explain marriage, dispute, neglect, expenses, custody facts, etc.'],
      ['relief', 'Requested Relief', 'text', 'e.g. Grant maintenance / khula / custody'],
    ],
  },
  property: {
    label: 'Property',
    icon: Building2,
    draftTitle: 'Property Dispute Legal Notice / Application',
    fields: [
      ['applicant_name', 'Applicant / Owner Name', 'text', 'Your full name'],
      ['opposite_party', 'Opposite Party Name', 'text', 'Buyer/seller/possessor name'],
      ['property_address', 'Property Details', 'text', 'Address, khasra, plot, registry details'],
      ['document_type', 'Dispute Type', 'select', ['Possession', 'Mutation', 'Sale agreement', 'Boundary dispute', 'Illegal occupation']],
      ['facts', 'Facts / Details', 'textarea', 'Explain ownership, documents, dates, possession, dispute, etc.'],
      ['relief', 'Required Action', 'text', 'e.g. Hand over possession / correct mutation'],
    ],
  },
  labor: {
    label: 'Labor',
    icon: Briefcase,
    draftTitle: 'Labor Complaint / Employment Claim',
    fields: [
      ['applicant_name', 'Employee Name', 'text', 'Your full name'],
      ['opposite_party', 'Employer / Company Name', 'text', 'Company or employer'],
      ['job_title', 'Job Title', 'text', 'Designation'],
      ['employment_period', 'Employment Period', 'text', 'e.g. Jan 2023 to May 2026'],
      ['salary', 'Salary', 'text', 'Monthly salary'],
      ['issue_type', 'Issue Type', 'select', ['Wrongful termination', 'Unpaid salary', 'Harassment', 'Overtime / benefits']],
      ['facts', 'Facts / Details', 'textarea', 'Explain termination, dues, notices, salary slips, etc.'],
      ['relief', 'Requested Relief', 'text', 'e.g. Pay pending salary and compensation'],
    ],
  },
  consumer: {
    label: 'Consumer',
    icon: ShoppingBag,
    draftTitle: 'Consumer Complaint',
    fields: [
      ['applicant_name', 'Consumer Name', 'text', 'Your full name'],
      ['opposite_party', 'Seller / Company Name', 'text', 'Shop, brand, platform, service provider'],
      ['product_service', 'Product / Service', 'text', 'What did you buy?'],
      ['purchase_date', 'Purchase Date', 'date', ''],
      ['amount_paid', 'Amount Paid', 'text', 'e.g. PKR 25,000'],
      ['issue_type', 'Issue Type', 'select', ['Defective product', 'Poor service', 'No delivery', 'Misrepresentation']],
      ['facts', 'Facts / Details', 'textarea', 'Explain defect, complaint attempts, invoices, warranty, etc.'],
      ['relief', 'Requested Remedy', 'text', 'e.g. Refund, replacement, compensation'],
    ],
  },
}

const schema = z.object({
  applicant_name: z.string().min(2, 'Required'),
  opposite_party: z.string().min(2, 'Required'),
  facts: z.string().min(30, 'Write at least 30 characters'),
  relief: z.string().min(3, 'Required'),
})

const pdfStyles = StyleSheet.create({
  page: { padding: 42, fontSize: 11, lineHeight: 1.55, fontFamily: 'Times-Roman' },
  title: { fontSize: 16, textAlign: 'center', fontFamily: 'Times-Bold', marginBottom: 18 },
  meta: { marginBottom: 10 },
  heading: { fontFamily: 'Times-Bold', marginTop: 12, marginBottom: 4 },
  para: { marginBottom: 8 },
  footer: { marginTop: 24 },
})

function cleanFileName(text) {
  return (text || 'legal-draft').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function getValue(values, key, fallback = '__________') {
  return values?.[key]?.trim?.() || fallback
}

function buildDraft(categoryKey, values) {
  const config = CATEGORY_CONFIG[categoryKey]
  const today = new Date().toLocaleDateString('en-GB')
  const applicant = getValue(values, 'applicant_name')
  const opposite = getValue(values, 'opposite_party')
  const facts = getValue(values, 'facts')
  const relief = getValue(values, 'relief')

  const detailLines = config.fields
    .filter(([key]) => !['applicant_name', 'opposite_party', 'facts', 'relief'].includes(key))
    .map(([key, label]) => `${label}: ${getValue(values, key)}`)
    .join('\n')

  const templates = {
    tenant: `LEGAL NOTICE\n\nDate: ${today}\n\nTo,\n${opposite}\n\nSubject: ${config.draftTitle}\n\nSir/Madam,\n\nUnder instructions from my client ${applicant}, tenant of the premises mentioned below, this legal notice is served upon you.\n\n${detailLines}\n\nFacts:\n${facts}\n\nYou are hereby called upon to stop the unlawful conduct, follow due process of law, and provide the following relief: ${relief}.\n\nIf you fail to comply within seven days, my client reserves the right to initiate appropriate proceedings before the competent Rent Controller / court at your risk as to cost and consequences.\n\nRegards,\n${applicant}`,
    criminal: `APPLICATION FOR REGISTRATION OF FIR\n\nDate: ${today}\n\nTo,\nThe Station House Officer,\n${getValue(values, 'police_station')}\n\nSubject: ${config.draftTitle}\n\nRespected Sir,\n\nI, ${applicant}, respectfully submit this application against ${opposite}.\n\n${detailLines}\n\nFacts of the incident:\n${facts}\n\nIt is requested that an FIR be registered in accordance with law and proper investigation be conducted. Requested action: ${relief}.\n\nApplicant:\n${applicant}`,
    family: `FAMILY LAW APPLICATION\n\nDate: ${today}\n\nBefore the Competent Family Court\n\nApplicant: ${applicant}\nRespondent: ${opposite}\n\nSubject: ${config.draftTitle}\n\nRespectfully submitted:\n\n${detailLines}\n\nFacts:\n${facts}\n\nIn view of the above facts, it is respectfully prayed that this Honourable Court may grant the following relief: ${relief}.\n\nApplicant:\n${applicant}`,
    property: `LEGAL NOTICE / APPLICATION REGARDING PROPERTY DISPUTE\n\nDate: ${today}\n\nTo,\n${opposite}\n\nSubject: ${config.draftTitle}\n\nSir/Madam,\n\nThis notice/application is submitted on behalf of ${applicant} regarding the property dispute described below.\n\n${detailLines}\n\nFacts:\n${facts}\n\nYou are called upon to resolve the matter and provide the following relief: ${relief}. Failing this, appropriate civil/legal proceedings may be initiated before the competent forum.\n\nRegards,\n${applicant}`,
    labor: `LABOR COMPLAINT / EMPLOYMENT CLAIM\n\nDate: ${today}\n\nTo,\nThe Competent Labor Authority\n\nApplicant: ${applicant}\nEmployer: ${opposite}\n\nSubject: ${config.draftTitle}\n\nRespectfully submitted:\n\n${detailLines}\n\nFacts:\n${facts}\n\nIt is requested that the competent authority take notice of the matter and grant the following relief: ${relief}.\n\nApplicant:\n${applicant}`,
    consumer: `CONSUMER COMPLAINT\n\nDate: ${today}\n\nTo,\nThe Competent Consumer Protection Forum\n\nComplainant: ${applicant}\nRespondent: ${opposite}\n\nSubject: ${config.draftTitle}\n\nRespectfully submitted:\n\n${detailLines}\n\nFacts:\n${facts}\n\nThe respondent's act amounts to defective goods / deficient service / unfair practice. It is requested that the following remedy be granted: ${relief}.\n\nComplainant:\n${applicant}`,
  }

  return templates[categoryKey]
}

function DraftPdf({ title, content }) {
  return (
    <Document>
      <Page size="A4" style={pdfStyles.page}>
        <Text style={pdfStyles.title}>{title}</Text>
        {content.split('\n').map((line, index) => {
          const isHeading = line && line === line.toUpperCase() && line.length > 8
          return (
            <Text key={index} style={isHeading ? pdfStyles.heading : pdfStyles.para}>
              {line || ' '}
            </Text>
          )
        })}
        <View style={pdfStyles.footer}>
          <Text>Note: This draft is generated from user-provided facts and should be reviewed before filing.</Text>
        </View>
      </Page>
    </Document>
  )
}

function FieldRenderer({ field, register, errors }) {
  const [name, label, type, placeholder] = field

  return (
    <div className={type === 'textarea' ? 'md:col-span-2' : ''}>
      <label className="text-sm font-medium text-slate-300 mb-1.5 block">{label}</label>
      {type === 'textarea' ? (
        <textarea rows={5} {...register(name)} placeholder={placeholder} className="input-field resize-none" />
      ) : type === 'select' ? (
        <select {...register(name)} className="input-field">
          <option value="">Select...</option>
          {placeholder.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <input type={type} {...register(name)} placeholder={placeholder} className="input-field" />
      )}
      {errors[name] && <p className="text-xs text-red-400 mt-1">{errors[name].message}</p>}
    </div>
  )
}

export default function DraftGenerator() {
  const [category, setCategory] = useState('tenant')
  const [draft, setDraft] = useState(null)
  const [isDownloading, setDownloading] = useState(false)
  const config = CATEGORY_CONFIG[category]

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { issue_type: '', document_type: '' },
  })

  const categoryItems = useMemo(() => Object.entries(CATEGORY_CONFIG), [])

  const generateDraft = (values) => {
    const content = buildDraft(category, values)
    setDraft({
      id: Date.now(),
      category,
      title: config.draftTitle,
      content,
    })
    toast.success('Draft generated. Review it before downloading.')
  }

  const downloadPdf = async () => {
    if (!draft) return
    setDownloading(true)
    try {
      const blob = await pdf(<DraftPdf title={draft.title} content={draft.content} />).toBlob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${cleanFileName(draft.title)}.pdf`
      link.click()
      window.URL.revokeObjectURL(url)
      toast.success('PDF downloaded.')
    } catch {
      toast.error('PDF download failed.')
    } finally {
      setDownloading(false)
    }
  }

  const switchCategory = (key) => {
    setCategory(key)
    setDraft(null)
    reset()
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-white">Legal Draft Generator</h2>
        <p className="text-slate-400 text-sm">Select a legal category, fill the required details, preview the draft, then download it as PDF.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {categoryItems.map(([key, item]) => {
          const Icon = item.icon
          return (
            <button
              key={key}
              onClick={() => switchCategory(key)}
              className={clsx(
                'h-24 rounded-lg border px-3 flex flex-col items-center justify-center gap-2 transition-colors',
                category === key
                  ? 'border-brand-400 bg-brand-500/15 text-white'
                  : 'border-white/[0.08] bg-surface-800 text-slate-400 hover:text-white hover:bg-surface-700'
              )}
            >
              <Icon size={20} />
              <span className="text-xs font-semibold">{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] gap-6 items-start">
        <section className="rounded-lg border border-white/[0.06] bg-surface-800/70">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center gap-2">
            <Scale size={16} className="text-gold-400" />
            <h3 className="text-sm font-semibold text-white">{config.label} Draft Details</h3>
          </div>
          <form onSubmit={handleSubmit(generateDraft)} className="p-5 grid md:grid-cols-2 gap-4">
            {config.fields.map((field) => (
              <FieldRenderer key={field[0]} field={field} register={register} errors={errors} />
            ))}
            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { reset(); setDraft(null) }} className="btn-ghost">
                Clear
              </button>
              <button type="submit" className="btn-primary flex items-center gap-2">
                <Sparkles size={15} /> Generate Draft
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-lg border border-white/[0.06] bg-surface-900/80 min-h-[520px] flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <FileText size={16} className="text-brand-400 shrink-0" />
              <h3 className="text-sm font-semibold text-white truncate">Draft Preview</h3>
            </div>
            <button
              onClick={downloadPdf}
              disabled={!draft || isDownloading}
              className="btn-primary py-2 px-3 text-xs flex items-center gap-2 disabled:opacity-50"
            >
              {isDownloading ? <Loader size={14} className="animate-spin" /> : <Download size={14} />}
              Download PDF
            </button>
          </div>

          {draft ? (
            <div className="p-5 flex-1 overflow-y-auto no-scrollbar">
              <pre className="whitespace-pre-wrap text-sm leading-7 text-slate-200 font-sans">{draft.content}</pre>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <Gavel size={34} className="text-slate-600 mb-3" />
              <p className="text-sm text-slate-400">Fill the category form and generate a draft.</p>
              <p className="text-xs text-slate-600 mt-1">The PDF button will activate after preview is ready.</p>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  )
}
