const envApiUrl =
  (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
  import.meta.env?.VITE_API_URL ||
  import.meta.env?.REACT_APP_API_URL

export const API_BASE_URL = envApiUrl || 'http://localhost:5000/api'

export default API_BASE_URL
