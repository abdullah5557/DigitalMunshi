import { Routes, Route, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import AppLayout from '@/components/layout/AppLayout'
import ProtectedRoute from '@/components/common/ProtectedRoute'

// Public Pages
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import LawyerRegistration from '@/pages/LawyerRegistration'
import AdminLogin from '@/pages/admin/AdminLogin'

// Citizen & Lawyer Pages
import Dashboard from '@/pages/Dashboard'
import ChatInterface from '@/pages/ChatInterface'
import DocumentUpload from '@/pages/DocumentUpload'
import DraftGenerator from '@/pages/DraftGenerator'
import CaseHistory from '@/pages/CaseHistory'
import AppointmentsPage from '@/pages/AppointmentsPage'
import LawyerProfile from '@/pages/LawyerProfile'
import AppointmentDetail from '@/pages/AppointmentDetail'
import UserProfile from '@/pages/UserProfile'
import SubscriptionPage from '@/pages/SubscriptionPage'
import OCRPage from '@/pages/OCRPage'

// Admin Pages
import AdminDashboard from '@/pages/admin/AdminDashboard'
import VerificationQueue from '@/pages/admin/VerificationQueue'
import LawyerVerificationDetail from '@/pages/admin/LawyerVerificationDetail'

export default function App() {
  return (
    <>
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#1a1a2e',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px'
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#fff' }
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#fff' }
          }
        }} 
      />
      <AnimatePresence mode="wait">
        <Routes>
          {/* ── Public Routes ─────────────────────────── */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/lawyer/register" element={<LawyerRegistration />} />

          {/* Admin Login — standalone, NOT nested */}
          <Route path="/admin" element={<AdminLogin />} />

          {/* ── Admin Protected Routes ─────────────────── */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AppLayout variant="admin" />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="verifications" element={<VerificationQueue />} />
            <Route path="lawyers/:id" element={<LawyerVerificationDetail />} />
          </Route>

          {/* ── Citizen & Lawyer Protected Routes ─────── */}
          <Route
            path="/"
            element={
              <ProtectedRoute allowedRoles={['citizen', 'lawyer']}>
                <AppLayout variant="citizen" />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="chat" element={<ChatInterface />} />
            <Route path="chat/:sessionId" element={<ChatInterface />} />
            <Route path="documents" element={<DocumentUpload />} />
            <Route path="ocr" element={<OCRPage />} />
            <Route path="drafts" element={<DraftGenerator />} />
            <Route path="history" element={<CaseHistory />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="lawyers/:lawyerId" element={<LawyerProfile />} />
            <Route path="appointments/:id" element={<AppointmentDetail />} />
            <Route path="profile" element={<UserProfile />} />
            <Route path="subscription" element={<SubscriptionPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  )
}
