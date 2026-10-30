import { useEffect, useState } from 'react'

interface Location {
  pathname: string
  params: URLSearchParams
}

function read(): Location {
  return {
    pathname: window.location.pathname,
    params: new URLSearchParams(window.location.search),
  }
}

export function useLocation(): Location {
  const [location, setLocation] = useState(read)
  useEffect(() => {
    const update = () => setLocation(read())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  return location
}

export function navigate(path: string) {
  window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
