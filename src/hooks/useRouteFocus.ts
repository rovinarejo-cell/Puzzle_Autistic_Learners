import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

export function useRouteFocus() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)

  useEffect(() => {
    if (pathname !== previous.current) {
      main.current?.focus()
      previous.current = pathname
    }
  }, [pathname])

  return main
}
