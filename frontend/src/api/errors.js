export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error.response) {
    return 'Unable to connect to the server. Please check your connection and try again.'
  }

  return (
    error.response.data?.message ||
    error.response.data?.error ||
    fallback
  )
}

export const withApiError = async (request, fallback) => {
  try {
    return await request()
  } catch (error) {
    error.userMessage = getApiErrorMessage(error, fallback)
    throw error
  }
}
