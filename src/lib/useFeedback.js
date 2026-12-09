import { useCallback, useState } from 'react'
import { notify } from './notifications'

// Callers mark successful operations explicitly; failures default to error.
export default function useFeedback() {
  const [feedback, setFeedback] = useState({ message: '', type: 'error' })
  const setMessage = useCallback((message, type = 'error') => {
    setFeedback({ message, type })
    notify(message, type)
  }, [])
  return [feedback.message, setMessage, feedback.type]
}
