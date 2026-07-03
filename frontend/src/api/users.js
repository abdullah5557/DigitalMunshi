import axiosInstance from './axiosInstance'
import { withApiError } from './errors'

export const getProfile = () =>
  withApiError(async () => {
    const response = await axiosInstance.get('/users/profile')
    return response.data?.user || response.data
  }, 'Failed to load your profile.')

export const updateProfile = (data) =>
  withApiError(async () => {
    const response = await axiosInstance.put('/users/profile', data)
    return response.data?.user || response.data
  }, 'Failed to update your profile.')
