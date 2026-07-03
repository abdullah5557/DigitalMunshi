import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Loader, File, Zap, Copy, Download, FileText, Check } from 'lucide-react'
import { ocrAPI } from '@/api/ocr'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const ACCEPTED = ['image/jpeg', 'image/png', 'application/pdf']
const MAX_SIZE = 10 * 1024 * 1024 // 10MB

function DropZone({ onFiles, isLoading }) {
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
        dragging ? 'bg-brand-500/10' : 'hover:border-brand-500/40 hover:bg-brand-500/5',
        isLoading && 'opacity-50 cursor-not-allowed'
      )}
      onClick={() => !isLoading && document.getElementById('file-input').click()}
    >
      <input
        id="file-input"
        type="file"
        hidden
        accept=".jpg,.jpeg,.png,.pdf"
        onChange={(e) => onFiles(Array.from(e.target.files))}
        disabled={isLoading}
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

function ExtractedTextView({ text, confidence, filename, onAnalyze, isAnalyzing }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Extracted Text Card */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileText size={20} className="text-gold-400" />
            Extracted Text
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-sm bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full">
              {Math.round(confidence * 100)}% Confidence
            </span>
          </div>
        </div>

        <div className="bg-slate-900/50 rounded-xl p-4 max-h-64 overflow-y-auto">
          <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
            {text}
          </p>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-white transition-colors"
          >
            {copied ? (
              <>
                <Check size={16} />
                Copied
              </>
            ) : (
              <>
                <Copy size={16} />
                Copy Text
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Options */}
      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Zap size={20} className="text-brand-400" />
          Generate AI Analysis
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              id: 'summary',
              label: 'Summary',
              description: 'Brief overview'
            },
            {
              id: 'legal_analysis',
              label: 'Legal Analysis',
              description: 'Detailed analysis'
            },
            {
              id: 'action_items',
              label: 'Action Items',
              description: 'Key actions'
            },
            {
              id: 'classification',
              label: 'Classification',
              description: 'Document type'
            }
          ].map(option => (
            <button
              key={option.id}
              onClick={() => onAnalyze(option.id)}
              disabled={isAnalyzing}
              className={clsx(
                'p-4 rounded-xl border-2 transition-all text-left',
                isAnalyzing
                  ? 'opacity-50 cursor-not-allowed'
                  : 'border-slate-700 hover:border-brand-500/50 hover:bg-brand-500/10'
              )}
            >
              <p className="font-medium text-white">{option.label}</p>
              <p className="text-xs text-slate-400">{option.description}</p>
              {isAnalyzing && (
                <div className="mt-2">
                  <Loader size={14} className="animate-spin text-brand-400" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-500 text-center">
        Choose an analysis type to generate AI-powered insights
      </p>
    </motion.div>
  )
}

function AnalysisResponseView({ response, analysisType, onGoBack, isLoading }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Response Card */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">
            {analysisType === 'summary' && '📝 Summary'}
            {analysisType === 'legal_analysis' && '⚖️ Legal Analysis'}
            {analysisType === 'action_items' && '✅ Action Items'}
            {analysisType === 'classification' && '🏷️ Classification'}
          </h3>
          <span className="text-xs bg-brand-500/20 text-brand-300 px-3 py-1 rounded-full">
            AI Generated
          </span>
        </div>

        <div className="bg-slate-900/50 rounded-xl p-4 max-h-96 overflow-y-auto">
          <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
            {response}
          </p>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => navigator.clipboard.writeText(response)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-white transition-colors"
          >
            <Copy size={16} />
            Copy Response
          </button>
        </div>
      </div>

      <button
        onClick={onGoBack}
        disabled={isLoading}
        className={clsx(
          'w-full px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium transition-colors',
          isLoading && 'opacity-50 cursor-not-allowed'
        )}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader size={16} className="animate-spin" />
            Processing...
          </span>
        ) : (
          '← Analyze Another Document'
        )}
      </button>
    </motion.div>
  )
}

export default function OCRAnalyzer() {
  const [step, setStep] = useState(0) // 0: upload, 1: extracted, 2: response
  const [extractedText, setExtractedText] = useState('')
  const [confidence, setConfidence] = useState(0)
  const [filename, setFilename] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [response, setResponse] = useState('')
  const [analysisType, setAnalysisType] = useState('')

  const handleFiles = async (files) => {
    if (files.length === 0) return

    const file = files[0] // Single file for now
    
    if (file.size > MAX_SIZE) {
      toast.error('File size exceeds 10MB limit')
      return
    }

    setIsLoading(true)
    setFilename(file.name)

    try {
      const result = await ocrAPI.extractText(file)
      
      if (result.success) {
        setExtractedText(result.data.text)
        setConfidence(result.data.confidence)
        setStep(1)
        toast.success('Text extracted successfully!')
      } else {
        toast.error(result.error || 'Extraction failed')
      }
    } catch (error) {
      toast.error('Error extracting text: ' + error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAnalyze = async (type) => {
    setIsAnalyzing(true)
    setAnalysisType(type)

    try {
      const result = await ocrAPI.generateResponse(extractedText, filename, type)
      
      if (result.success) {
        setResponse(result.data.response)
        setStep(2)
        toast.success('Analysis generated successfully!')
      } else {
        toast.error(result.error || 'Analysis failed')
      }
    } catch (error) {
      toast.error('Error generating analysis: ' + error.message)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleGoBack = () => {
    setStep(1)
    setResponse('')
    setAnalysisType('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8 max-w-4xl"
    >
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-white">OCR Document Analyzer</h2>
        <p className="text-slate-400 text-sm mt-1">
          Extract text from documents and get AI-powered analysis
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center justify-between max-w-md">
        {['Upload', 'Review', 'Analyze'].map((label, i) => (
          <div key={i} className="flex items-center">
            <div
              className={clsx(
                'w-10 h-10 rounded-full flex items-center justify-center font-medium',
                step >= i
                  ? 'bg-brand-500 text-white'
                  : 'bg-slate-700 text-slate-400'
              )}
            >
              {i + 1}
            </div>
            {i < 2 && (
              <div
                className={clsx(
                  'w-12 h-1 mx-2',
                  step > i ? 'bg-brand-500' : 'bg-slate-700'
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {step === 0 && (
          <DropZone
            key="upload"
            onFiles={handleFiles}
            isLoading={isLoading}
          />
        )}

        {step === 1 && (
          <ExtractedTextView
            key="extracted"
            text={extractedText}
            confidence={confidence}
            filename={filename}
            onAnalyze={handleAnalyze}
            isAnalyzing={isAnalyzing}
          />
        )}

        {step === 2 && (
          <AnalysisResponseView
            key="response"
            response={response}
            analysisType={analysisType}
            onGoBack={handleGoBack}
            isLoading={isAnalyzing}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
