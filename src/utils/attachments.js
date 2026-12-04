import {
  ATTACHMENT_KIND_VALUES,
  MAX_ATTACHMENT_LABEL_LENGTH,
  MAX_ATTACHMENT_URL_LENGTH,
  MAX_CASE_ATTACHMENTS,
} from '../constants'

/**
 * Accept only ordinary web links. This prevents `javascript:` and `data:`
 * URLs from being stored and later rendered as clickable links.
 */
export function isHttpUrl(value) {
  try {
    const parsed = new URL(String(value ?? '').trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const DRIVE_FILE_PATH = /\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)/
const DRIVE_FOLDER_PATH = /\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)/
const DOCS_PATH = /\/(document|spreadsheets|presentation|drawings)\/d\/([A-Za-z0-9_-]+)/
const DRIVE_ID = /^[A-Za-z0-9_-]+$/

/**
 * Recognise Google Drive, Docs and Sheets share links. Drive links are kept as
 * links only; the app derives a stable viewer URL and a thumbnail URL so cards
 * can preview publicly shared images without the Drive API.
 */
export function getGoogleDriveLink(value) {
  let parsed
  try {
    parsed = new URL(String(value ?? '').trim())
  } catch {
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')

  if (host === 'drive.google.com') {
    const folderMatch = parsed.pathname.match(DRIVE_FOLDER_PATH)
    if (folderMatch) {
      const id = folderMatch[1]
      return {
        id,
        type: 'folder',
        viewUrl: `https://drive.google.com/drive/folders/${id}`,
        previewUrl: null,
      }
    }

    const fileMatch = parsed.pathname.match(DRIVE_FILE_PATH)
    const id = fileMatch?.[1] || parsed.searchParams.get('id')
    if (id && DRIVE_ID.test(id)) {
      return {
        id,
        type: 'file',
        viewUrl: `https://drive.google.com/file/d/${id}/view`,
        previewUrl: `https://lh3.googleusercontent.com/d/${id}=w1000`,
      }
    }

    return null
  }

  if (host === 'docs.google.com') {
    const match = parsed.pathname.match(DOCS_PATH)
    if (match) {
      return {
        id: match[2],
        type: 'doc',
        viewUrl: `https://docs.google.com/${match[1]}/d/${match[2]}/`,
        previewUrl: null,
      }
    }
  }

  return null
}

/**
 * Compare links by their underlying file when it is a Google Drive link, so
 * the same file pasted in two formats is not attached twice.
 */
export function attachmentKey(value) {
  const url = String(value ?? '').trim()
  const drive = getGoogleDriveLink(url)
  if (drive) return `drive:${drive.type}:${drive.id}`
  return url.toLowerCase()
}

export function normalizeAttachments(value) {
  if (!Array.isArray(value)) return []

  const seen = new Set()
  const result = []

  for (const entry of value) {
    if (result.length >= MAX_CASE_ATTACHMENTS) break
    if (!entry || typeof entry !== 'object') continue

    const url = String(entry.url ?? '').trim().slice(0, MAX_ATTACHMENT_URL_LENGTH)
    if (!isHttpUrl(url)) continue

    const key = attachmentKey(url)
    if (seen.has(key)) continue
    seen.add(key)

    result.push({
      kind: ATTACHMENT_KIND_VALUES.includes(entry.kind) ? entry.kind : 'other',
      label: String(entry.label ?? '').trim().slice(0, MAX_ATTACHMENT_LABEL_LENGTH),
      url,
      addedAt:
        typeof entry.addedAt === 'string' && entry.addedAt
          ? entry.addedAt
          : new Date().toISOString(),
    })
  }

  return result
}

export function makeAttachment({ kind, label, url }) {
  return {
    kind: ATTACHMENT_KIND_VALUES.includes(kind) ? kind : 'other',
    label: String(label ?? '').trim().slice(0, MAX_ATTACHMENT_LABEL_LENGTH),
    url: String(url ?? '').trim().slice(0, MAX_ATTACHMENT_URL_LENGTH),
    addedAt: new Date().toISOString(),
  }
}
