import api from '@/api/axiosInstance'
import { loginUser, registerUser, loginAdmin } from '@/api/auth'
import {
  createNewChat,
  getChatMessages,
  getChatSessions,
  sendMessage as sendChatMessage,
} from '@/api/chat'
import { getProfile, updateProfile } from '@/api/users'

const asResponse = (data) => ({ data })

const unwrapList = (data, key) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.[key])) return data[key]
  if (Array.isArray(data?.data)) return data.data
  return []
}

const unwrapObject = (data, key) => data?.[key] || data?.data || data
const appendModelMetadata = (text, category, confidence) => {
  if (!text || text.includes('Confidence:')) return text

  const hasConfidence = confidence !== undefined && confidence !== null
  const confidenceText = hasConfidence ? `${(Number(confidence) * 100).toFixed(1)}%` : 'N/A'

  return `${text}\n\nCategory: ${category || 'General'}\nConfidence: ${confidenceText}`
}

export default api

export const authAPI = {
  loginCitizen: (data) => loginUser(data).then(asResponse),
  loginAdmin: (data) => loginAdmin(data).then(asResponse),
  registerCitizen: (data) => registerUser(data).then(asResponse),
  refreshToken: () => api.post('/auth/refresh'),
  logout: () => api.post('/auth/logout'),
}

export const userAPI = {
  getProfile: () => getProfile().then(asResponse),
  updateProfile: (data) => updateProfile(data).then(asResponse),
  getDashboard: () =>
    api.get('/users/dashboard').then((res) => {
      const payload = res.data || {}
      return asResponse({
        ...payload.statistics,
        user: payload.user,
        recent_sessions: payload.recent_sessions || [],
      })
    }),
}

export const chatAPI = {
  getSessions: () => getChatSessions().then(asResponse),
  getSession: (id) => api.get(`/chat/sessions/${id}`).then((res) => asResponse(unwrapObject(res.data, 'session'))),
  createSession: (data) => createNewChat(data).then(asResponse),
  closeSession: (id) => api.post(`/chat/sessions/${id}/close`),
  getMessages: (id) => getChatMessages(id).then(asResponse),
  sendMessage: (id, data) =>
    sendChatMessage(data?.content_text || data?.message || '', id).then((payload) => {
      const rawAiText = payload?.response || payload?.answer || payload?.ai_response || payload?.reply
      const aiText = appendModelMetadata(rawAiText, payload?.category, payload?.confidence)
      const aiMessage = payload?.aiMessage || payload?.ai_message || (aiText ? {
        message_id: payload?.assistant_message_data?.message_id || `ai-${Date.now()}`,
        session_id: id,
        role: 'assistant',
        content_text: aiText,
        created_at: payload?.assistant_message_data?.created_at || new Date().toISOString(),
        law_references: payload?.law_references || [],
        ai_confidence_score: payload?.confidence || payload?.ai_confidence_score || null,
        classified_category: payload?.category || payload?.classified_category || null,
      } : null)

      return asResponse({
        ...payload,
        aiMessage,
      })
    }),
  getMemory: () => asResponse({}),
}

export const lawyerAPI = {
  search: (params) => api.get('/lawyers/search', { params }).then((res) => asResponse(unwrapList(res.data, 'lawyers'))),
  getProfile: (id) => api.get(`/lawyers/${id}`).then((res) => asResponse(unwrapObject(res.data, 'lawyer'))),
  register: (data) => api.post('/lawyers/register', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMyProfile: () => api.get('/lawyers/profile').then((res) => asResponse(unwrapObject(res.data, 'lawyer'))),
  updateProfile: (data) => api.put('/lawyers/profile', data).then((res) => asResponse(unwrapObject(res.data, 'lawyer'))),
  getAppointments: () => api.get('/appointments').then((res) => asResponse(unwrapList(res.data, 'appointments'))),
}

export const appointmentAPI = {
  book: (data) => api.post('/appointments', data).then((res) => asResponse(unwrapObject(res.data, 'appointment'))),
  getAll: () => api.get('/appointments').then((res) => asResponse(unwrapList(res.data, 'appointments'))),
  getOne: (id) => api.get(`/appointments/${id}`).then((res) => asResponse(unwrapObject(res.data, 'appointment'))),
  cancel: (id) => api.put(`/appointments/${id}/cancel`),
  confirm: (id) => api.put(`/appointments/${id}/confirm`),
  addReview: (id, data) => api.post(`/appointments/${id}/review`, data),
}

export const documentAPI = {
  upload: (data) => api.post('/documents/upload', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getAll: () => api.get('/documents').then((res) => asResponse(unwrapList(res.data, 'documents'))),
  getOne: (id) => api.get(`/documents/${id}`).then((res) => asResponse(unwrapObject(res.data, 'document'))),
}

export const draftAPI = {
  generate: (data) => api.post('/drafts/generate', data),
  getAll: () => api.get('/drafts').then((res) => asResponse(unwrapList(res.data, 'drafts'))),
  getOne: (id) => api.get(`/drafts/${id}`).then((res) => asResponse(unwrapObject(res.data, 'draft'))),
  exportPDF: (id) => api.get(`/drafts/${id}/export`, { responseType: 'blob' }),
}

export const subscriptionAPI = {
  getPlans: () => api.get('/subscriptions/plans').then((res) => asResponse(unwrapList(res.data, 'plans'))),
  getMySub: () => api.get('/subscriptions/current'),
  subscribe: (data) => api.post('/subscriptions/subscribe', data),
  cancel: () => api.put('/subscriptions/cancel'),
}

export const paymentAPI = {
  initiate: (data) => api.post('/payments/initiate', data),
  verify: (data) => api.post('/payments/verify', data),
  getHistory: () => api.get('/payments/history'),
}

export const notifAPI = {
  getAll: () => api.get('/notifications').then((res) => asResponse(unwrapList(res.data, 'notifications'))),
  markAllRead: () => api.put('/notifications/read-all'),
}

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => asResponse(res.data)),
  getVerifQueue: () => api.get('/lawyers/admin/queue').then((res) => asResponse(unwrapList(res.data, 'lawyers'))),
  getLawyerDetail: (id) => api.get(`/lawyers/${id}`).then((res) => asResponse(unwrapObject(res.data, 'lawyer'))),
  updateVerifStatus: (id, action) => {
    const status = typeof action === 'string' ? action : action?.status
    return status === 'approved'
      ? api.post(`/lawyers/admin/${id}/approve`)
      : api.post(`/lawyers/admin/${id}/reject`, { reason: action?.notes || 'Rejected' })
  },
  markDocVerified: (lid, did, data) => api.patch(`/admin/lawyers/${lid}/documents/${did}`, data),
}
