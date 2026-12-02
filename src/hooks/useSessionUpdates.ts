import { useEffect } from 'react'
import { createResponseHistory } from '../services/responseHistory'
import type { ResponseSession } from '../types/responseHistory'

const history = createResponseHistory()

export function useSessionUpdates(sessionId: string | undefined, onUpdate: (session: ResponseSession | null) => void) {
  useEffect(() => {
    if (!sessionId) return
    const id = sessionId
    function refresh() {
      try {
        onUpdate(history.readSession(id))
      } catch {
        // Keep the current view if browser storage is temporarily unavailable.
      }
    }
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [sessionId, onUpdate])
}
