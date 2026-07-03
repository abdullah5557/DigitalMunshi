import axiosInstance from './axiosInstance'
import { withApiError } from './errors'

const saveTokens = (data) => {
  const accessToken = data?.access_token || data?.token
  const refreshToken = data?.refresh_token

  if (accessToken) localStorage.setItem('access_token', accessToken)
  if (refreshToken) localStorage.setItem('refresh_token', refreshToken)
}

export const registerUser = (data) =>
  withApiError(async () => {
    const response = await axiosInstance.post('/auth/citizen/register', data)
    saveTokens(response.data)
    return response.data
  }, 'Registration failed. Please try again.')

export const loginUser = (data) =>
  withApiError(async () => {
    const response = await axiosInstance.post('/auth/citizen/login', data)
    saveTokens(response.data)
    return response.data
  }, 'Login failed. Please try again.')

export const logoutUser = async () => {
  try {
    await axiosInstance.post('/auth/logout')
  } catch {
    // Logout must still complete client-side if the network is unavailable.
  } finally {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('dm-auth')
    window.location.href = '/login'
  }
}

export const getUserProfile = () =>
  withApiError(async () => {
    const response = await axiosInstance.get('/users/profile')
    return response.data?.user || response.data
  }, 'Failed to load your profile.')

export const loginAdmin = (data) =>
  withApiError(async () => {
    const response = await axiosInstance.post('/auth/admin/login', data)
    saveTokens(response.data)
    return response.data
  }, 'Unauthorized admin access attempt.')
