import axiosInstance from './axiosInstance'
import { withApiError } from './errors'

const unwrapSession = (data) => data?.session || data?.data || data
const unwrapSessions = (data) => data?.sessions || data?.data || data || []
const unwrapMessages = (data) => data?.messages || data?.history || data?.data || data || []

const appendModelMetadata = (answer, category, confidence) => {
  if (!answer) return answer
  if (!category && (confidence === undefined || confidence === null)) return answer
  if (answer.includes('Confidence:')) return answer

  const confidenceText =
    confidence === undefined || confidence === null
      ? 'N/A'
      : `${(Number(confidence) * 100).toFixed(1)}%`

  return `${answer}\n\nCategory: ${category || 'General'}\nConfidence: ${confidenceText}`
}

const sendSessionMessage = async (message, chat_id) => {
  const userResponse = await axiosInstance.post(`/chat/sessions/${chat_id}/messages`, {
    content_text: message,
    input_type: 'text',
    role: 'user',
  })

  const askResponse = await axiosInstance.post('/ask', {
    question: message,
    session_id: chat_id,
  })
  const category = askResponse.data?.category
  const confidence = askResponse.data?.confidence
  const rawAnswer = askResponse.data?.answer || askResponse.data?.response || ''
  const answer = appendModelMetadata(rawAnswer, category, confidence)

  let assistantResponse = null
  if (answer) {
    assistantResponse = await axiosInstance.post(`/chat/sessions/${chat_id}/messages`, {
      content_text: answer,
      input_type: 'text',
      role: 'assistant',
      content_language: askResponse.data?.language || 'en',
      ai_confidence_score: confidence,
      classified_category: category,
    })
  }

  return {
    message: userResponse.data?.message || 'Message sent successfully',
    message_data: userResponse.data?.message_data,
    answer,
    category,
    confidence,
    law_references: askResponse.data?.documents || [],
    assistant_message_data: assistantResponse?.data?.message_data,
  }
}

export const sendMessage = (message, chat_id) =>
  withApiError(async () => {
    if (chat_id) {
      return sendSessionMessage(message, chat_id)
    }

    try {
      const response = await axiosInstance.post('/chat/message', { message, chat_id })
      return response.data
    } catch (error) {
      throw error
    }
  }, 'Failed to send message. Please try again.')

export const getChatHistory = (chat_id) =>
  withApiError(async () => {
    try {
      const response = await axiosInstance.get('/chat/history', {
        params: chat_id ? { chat_id } : undefined,
      })
      return response.data
    } catch (error) {
      if (error.response?.status !== 404) throw error

      if (chat_id) {
        const response = await axiosInstance.get(`/chat/sessions/${chat_id}/messages`)
        return unwrapMessages(response.data)
      }

      const response = await axiosInstance.get('/chat/sessions')
      return unwrapSessions(response.data)
    }
  }, 'Failed to load chat history.')

export const createNewChat = (data = {}) =>
  withApiError(async () => {
    const response = await axiosInstance.post('/chat/sessions', {
      session_title: data.session_title || 'New Legal Consultation',
      language: data.language || 'en',
      category: data.category || '',
    })
    return unwrapSession(response.data)
  }, 'Failed to create a new chat.')

export const getChatSessions = () =>
  withApiError(async () => {
    const response = await axiosInstance.get('/chat/sessions')
    return unwrapSessions(response.data)
  }, 'Failed to load chat sessions.')

export const getChatMessages = (chat_id) =>
  withApiError(async () => {
    const response = await axiosInstance.get(`/chat/sessions/${chat_id}/messages`)
    return unwrapMessages(response.data)
  }, 'Failed to load chat messages.')
