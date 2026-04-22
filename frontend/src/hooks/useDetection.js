import { useState, useCallback } from 'react'
import { detectImage, detectVideo } from '../services/api'
import { saveResult } from '../services/supabase'

export function useDetection() {
  const [status,   setStatus]   = useState('idle')   // idle | uploading | processing | done | error
  const [progress, setProgress] = useState(0)
  const [result,   setResult]   = useState(null)
  const [error,    setError]    = useState(null)

  const run = useCallback(async (file) => {
    setStatus('uploading')
    setProgress(0)
    setResult(null)
    setError(null)

    try {
      const isVideo = file.type.startsWith('video/')
      setStatus('processing')

      const data = isVideo
        ? await detectVideo(file, p => setProgress(p))
        : await detectImage(file, p => setProgress(p))

      setResult({ ...data, filename: file.name })
      setStatus('done')

      // Persist to Supabase (fire-and-forget)
      saveResult(data, file.name)
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || 'Unknown error'
      setError(msg)
      setStatus('error')
    }
  }, [])

  const reset = useCallback(() => {
    setStatus('idle')
    setProgress(0)
    setResult(null)
    setError(null)
  }, [])

  return { status, progress, result, error, run, reset }
}
