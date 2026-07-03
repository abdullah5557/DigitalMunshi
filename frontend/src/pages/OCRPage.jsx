import { motion } from 'framer-motion'
import OCRAnalyzer from '@/components/OCRAnalyzer'
import { fadeInUp } from '@/lib/animations'

export default function OCRPage() {
  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <OCRAnalyzer />
    </motion.div>
  )
}
