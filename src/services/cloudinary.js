export const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || ''
export const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || ''
export const CLOUDINARY_FOLDER = import.meta.env.VITE_CLOUDINARY_FOLDER?.trim() || ''

const CHUNK_SIZE = 6 * 1024 * 1024 // 6 MB; Cloudinary requires > 5 MB for all but last chunk

export function isCloudinaryConfigured() {
  return Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET)
}

function fileExtension(name = '') {
  const part = String(name).split('.').pop()
  return part && part !== name ? part.toLowerCase() : ''
}

export function inferAttachmentKind(file) {
  const ext = fileExtension(file?.name)
  const type = String(file?.type || '').toLowerCase()

  if (ext === 'dcm' || ext === 'dicom' || type.includes('dicom')) return 'dicom'
  if (type.startsWith('image/')) return 'xray'
  return 'other'
}

function uploadEndpoint() {
  // `auto` lets Cloudinary route images/videos/raw correctly.
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/auto/upload`
}

function createXhr() {
  return new XMLHttpRequest()
}

function sendForm(formData, { onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const xhr = createXhr()
    xhr.open('POST', uploadEndpoint())
    xhr.responseType = 'json'

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress({ loaded: event.loaded, total: event.total })
        }
      }
    }

    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled.', 'AbortError'))
    xhr.onload = () => {
      const body = xhr.response && typeof xhr.response === 'object'
        ? xhr.response
        : safeJson(xhr.responseText)

      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url) {
        resolve(body)
        return
      }

      const message =
        body?.error?.message ||
        `Upload failed (${xhr.status || 'network error'}).`
      reject(new Error(message))
    }

    if (signal) {
      if (signal.aborted) {
        xhr.abort()
        return
      }
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
    }

    xhr.send(formData)
  })
}

function safeJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function buildFormData(file, { folder } = {}) {
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  const targetFolder = (folder ?? CLOUDINARY_FOLDER ?? '').trim()
  if (targetFolder) form.append('folder', targetFolder)
  return form
}

function uniqueUploadId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `upload-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

async function uploadChunked(file, { onProgress, signal, folder }) {
  const total = file.size
  const uploadId = uniqueUploadId()
  let start = 0
  let lastResponse = null

  while (start < total) {
    const end = Math.min(start + CHUNK_SIZE, total)
    const chunk = file.slice(start, end)
    const form = buildFormData(chunk, { folder })
    // Cloudinary expects the file name on chunked uploads.
    form.set('file', chunk, file.name)

    const response = await sendChunk(form, {
      signal,
      headers: {
        'X-Unique-Upload-Id': uploadId,
        'Content-Range': `bytes ${start}-${end - 1}/${total}`,
      },
      onProgress: (event) => {
        if (typeof onProgress !== 'function') return
        const loaded = start + (event.loaded || 0)
        onProgress({ loaded: Math.min(loaded, total), total })
      },
    })

    lastResponse = response
    start = end
  }

  return lastResponse
}

function sendChunk(formData, { onProgress, signal, headers }) {
  return new Promise((resolve, reject) => {
    const xhr = createXhr()
    xhr.open('POST', uploadEndpoint())
    xhr.responseType = 'json'
    Object.entries(headers || {}).forEach(([key, value]) => xhr.setRequestHeader(key, value))

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress({ loaded: event.loaded, total: event.total })
      }
    }

    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled.', 'AbortError'))
    xhr.onload = () => {
      const body = xhr.response && typeof xhr.response === 'object'
        ? xhr.response
        : safeJson(xhr.responseText)

      if (xhr.status >= 200 && xhr.status < 300 && body) {
        resolve(body)
        return
      }

      const message = body?.error?.message || `Upload failed (${xhr.status || 'network error'}).`
      reject(new Error(message))
    }

    if (signal) {
      if (signal.aborted) {
        xhr.abort()
        return
      }
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
    }

    xhr.send(formData)
  })
}

/**
 * Uploads a file to Cloudinary using an unsigned upload preset.
 * Returns the Cloudinary response (includes secure_url).
 */
export async function uploadToCloudinary(file, { onProgress, signal, folder } = {}) {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Add your Cloud name and unsigned upload preset.')
  }
  if (!file) throw new Error('Choose a file to upload.')

  // Use chunked upload for files over the chunk threshold to support large files.
  if (file.size > CHUNK_SIZE) {
    const response = await uploadChunked(file, { onProgress, signal, folder })
    if (!response?.secure_url) {
      throw new Error('Upload finished but Cloudinary did not return a file URL.')
    }
    return response
  }

  const response = await sendForm(buildFormData(file, { folder }), { onProgress, signal })
  return response
}

function sanitizePathSegment(value, fallback = 'Untitled') {
  const cleaned = String(value ?? '')
    .replace(/[\\/]+/g, '-')
    .replace(/[.#$?%*:|"<>]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '')
  return (cleaned || fallback).slice(0, 120)
}

export function buildProcedureFolder({ patientName, procedureName, toothLabel }) {
  const base = sanitizePathSegment(CLOUDINARY_FOLDER || 'dental-case-monitor', 'dental-case-monitor')
  const patient = sanitizePathSegment(patientName, 'Patient')
  const procedure = sanitizePathSegment(procedureName, 'Procedure')
  const tooth = sanitizePathSegment(toothLabel, '')

  const procedureFolder = tooth ? `${procedure} - ${tooth}` : procedure
  return [base, patient, procedureFolder].join('/')
}
