import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar  from './Navbar'
import { useUIStore } from '@/store/useStore'
import { motion } from 'framer-motion'

export default function AppLayout({ variant = 'citizen' }) {
  const { sidebarOpen } = useUIStore()

  return (
    <div className="flex h-screen bg-surface-900 overflow-hidden">
      <Sidebar variant={variant} />

      <div
        className="flex-1 flex flex-col overflow-hidden transition-all duration-300"
        style={{ marginLeft: sidebarOpen ? 0 : 0 }}
      >
        <Navbar variant={variant} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-7xl mx-auto"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
