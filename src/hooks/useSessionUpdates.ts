import { useEffect } from 'react'
import { browserHistory } from '../services/browserHistory'
import { refreshWorkspace, RequestError } from '../services/workspace'
import type { ResponseSession } from '../types/responseHistory'

export function useSessionUpdates(sessionId: string | undefined, onUpdate: (session: ResponseSession | null) => void) {
  useEffect(() => {
    if (!sessionId) return
    const id = sessionId
    let mounted = true
    async function refresh() {
      try {
        await refreshWorkspace()
        if (mounted) onUpdate(browserHistory.readSession(id))
      } catch (error) {
        if (mounted && error instanceof RequestError && error.status === 401) onUpdate(null)
      }
    }
    const timer = window.setInterval(refresh, 3500)
    window.addEventListener('focus', refresh)
    return () => {
      mounted = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [sessionId, onUpdate])
}
