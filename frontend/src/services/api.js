import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: BASE,
  timeout: 120_000,
})

export async function detectImage(file, onProgress) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/detect/image', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded / e.total) * 100)),
  })
  return data
}

export async function detectVideo(file, onProgress) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/detect/video', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded / e.total) * 100)),
  })
  return data
}

export async function checkHealth() {
  try {
    const { data } = await api.get('/health')
    return data
  } catch {
    return { status: 'offline' }
  }
}
