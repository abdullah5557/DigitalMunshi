import axiosInstance from './axiosInstance'
import { API_BASE_URL } from './config'

const OCR_BASE = `${API_BASE_URL}/ocr`

export const ocrAPI = {
  /**
   * Extract text from uploaded document
   * @param {File} file - The document file to extract text from
   * @returns {Promise} Response with extracted text and confidence
   */
  extractText: async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    
    try {
      const response = await axiosInstance.post(`${OCR_BASE}/extract`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    } catch (error) {
      console.error('OCR extraction error:', error)
      throw error
    }
  },

  /**
   * Extract text from multiple documents
   * @param {File[]} files - Array of document files
   * @returns {Promise} Response with extraction results for each file
   */
  extractTextBatch: async (files) => {
    const formData = new FormData()
    files.forEach(file => {
      formData.append('files', file)
    })
    
    try {
      const response = await axiosInstance.post(`${OCR_BASE}/extract-batch`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    } catch (error) {
      console.error('OCR batch extraction error:', error)
      throw error
    }
  },

  /**
   * Generate AI response from extracted text using Groq
   * @param {string} extractedText - The text extracted from OCR
   * @param {string} documentTitle - Title/name of the document
   * @param {string} analysisType - Type of analysis: 'summary', 'legal_analysis', 'action_items', 'classification'
   * @returns {Promise} Response with AI-generated analysis
   */
  generateResponse: async (extractedText, documentTitle = 'Document', analysisType = 'summary') => {
    try {
      const response = await axiosInstance.post(`${OCR_BASE}/generate-response`, {
        extracted_text: extractedText,
        document_title: documentTitle,
        analysis_type: analysisType
      })
      return response.data
    } catch (error) {
      console.error('OCR response generation error:', error)
      throw error
    }
  },

  /**
   * Check OCR service health
   * @returns {Promise} Response with service status
   */
  healthCheck: async () => {
    try {
      const response = await axiosInstance.get(`${OCR_BASE}/health`)
      return response.data
    } catch (error) {
      console.error('OCR health check error:', error)
      throw error
    }
  }
}

export default ocrAPI
