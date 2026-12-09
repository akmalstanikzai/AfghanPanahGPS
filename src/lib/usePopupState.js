import { useCallback, useState } from 'react'
import { notify } from './notifications'

// Keep form feedback available inline while announcing each new outcome globally.
export default function usePopupState(type = 'error') {
  const [message, setMessage] = useState('')
  const update = useCallback(value => {
    setMessage(value)
    notify(value, type)
  }, [type])
  return [message, update]
}
