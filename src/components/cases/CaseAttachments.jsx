import { useId, useRef, useState } from 'react'
import {
  Camera,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Paperclip,
  ScanLine,
  Smile,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  ATTACHMENT_KINDS,
  MAX_ATTACHMENT_LABEL_LENGTH,
  MAX_CASE_ATTACHMENTS,
} from '../../constants'
import { isHttpUrl, makeAttachment } from '../../utils/attachments'
import {
  CLOUDINARY_CLOUD_NAME,
  buildProcedureFolder,
  inferAttachmentKind,
  isCloudinaryConfigured,
  uploadToCloudinary,
} from '../../services/cloudinary'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Field, Input, Select } from '../ui/Field'

const KIND_ICONS = {
  xray: ScanLine,
  intraoral: Camera,
  extraoral: Smile,
  dicom: FileText,
  other: Paperclip,
}

const ACCEPTED_FILES = '.jpg,.jpeg,.png,.pdf,.dcm,.dicom,.zip,image/jpeg,image/png,application/pdf,application/zip,application/x-zip-compressed,application/dicom'

function kindLabel(kind) {
  return ATTACHMENT_KINDS.find((entry) => entry.value === kind)?.label || 'Attachment'
}

function fileNameFromUrl(url) {
  try {
    const pathname = new URL(url).pathname
    const last = pathname.split('/').pop() || ''
    return decodeURIComponent(last)
  } catch {
    return ''
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const digits = value >= 100 || unit === 0 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${units[unit]}`
}

function isImageLikeUrl(value) {
  return /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(String(value || ''))
}

function AttachmentPreview({ attachment }) {
  const [failed, setFailed] = useState(false)
  const Icon = KIND_ICONS[attachment.kind] || Paperclip
  const isCloudinary = /res\.cloudinary\.com/i.test(attachment.url)
  const showImage =
    attachment.kind !== 'dicom' &&
    !failed &&
    (isImageLikeUrl(attachment.url) || isCloudinary)

  return (
    <a
      className="attachment-card__preview"
      href={attachment.url}
      target="_blank"
      rel="noreferrer noopener"
      aria-label={`Open ${attachment.label || kindLabel(attachment.kind)}`}
    >
      {showImage ? (
        <img
          src={attachment.url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon size={22} aria-hidden="true" />
      )}
    </a>
  )
}

function PendingPreview({ item }) {
  const Icon = KIND_ICONS[item.kind] || Paperclip
  const [src] = useState(() =>
    item.file?.type?.startsWith('image/') ? URL.createObjectURL(item.file) : '',
  )

  return (
    <div className="attachment-card__preview" aria-hidden="true">
      {src ? <img src={src} alt="" /> : <Icon size={22} />}
    </div>
  )
}

export function CaseAttachments({
  attachments = [],
  onChange,
  pendingFiles = [],
  onPendingFilesChange,
  patientName = '',
  procedureName = '',
  toothLabel = '',
  readOnly = false,
}) {
  const fieldId = useId()
  const fileInputRef = useRef(null)

  const [kind, setKind] = useState('xray')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const atLimit = attachments.length + pendingFiles.length >= MAX_CASE_ATTACHMENTS
  const selectedKind = ATTACHMENT_KINDS.find((entry) => entry.value === kind)
  const cloudinaryReady = isCloudinaryConfigured()
  const targetFolder = buildProcedureFolder({ patientName, procedureName, toothLabel })

  const handleRemoveAttachment = (index) => {
    onChange(attachments.filter((_, itemIndex) => itemIndex !== index))
    if (error) setError('')
  }

  const handleRemovePending = (id) => {
    onPendingFilesChange(pendingFiles.filter((item) => item.id !== id))
  }

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || [])
    if (!files.length) return

    const remaining = MAX_CASE_ATTACHMENTS - attachments.length - pendingFiles.length
    const nextFiles = files.slice(0, Math.max(0, remaining))

    if (files.length > nextFiles.length) {
      setError(`You can attach up to ${MAX_CASE_ATTACHMENTS} files per procedure.`)
    } else {
      setError('')
    }

    const nextItems = nextFiles.map((file) => {
      const inferred = inferAttachmentKind(file)
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
      const itemLabel =
        (label.trim() || base || kindLabel(inferred)).slice(0, MAX_ATTACHMENT_LABEL_LENGTH)

      return {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        kind: kind || inferred || 'other',
        label: itemLabel,
      }
    })

    if (nextItems.length) {
      onPendingFilesChange([...pendingFiles, ...nextItems])
      // Keep the chosen type, but clear caption so the next file can use its own name.
      setLabel('')
    }

    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <section className="case-attachments">
      <div className="case-attachments__header">
        <h3>
          <ImageIcon size={17} aria-hidden="true" />
          Images &amp; documents
        </h3>
        <span>
          {attachments.length + pendingFiles.length
            ? `${attachments.length + pendingFiles.length} attached`
            : readOnly
              ? 'None attached'
              : 'Optional'}
        </span>
      </div>

      <p className="field__hint">
        Select X-rays, intraoral/extraoral photos, DICOM, PDF or ZIP files. Files are uploaded when you save the procedure.
      </p>

      {attachments.length ? (
        <ul className="attachment-list">
          {attachments.map((attachment, index) => {
            const Icon = KIND_ICONS[attachment.kind] || Paperclip
            const displayName = attachment.label || kindLabel(attachment.kind)
            const name = fileNameFromUrl(attachment.url)

            return (
              <li className="attachment-card" key={`${attachment.url}-${index}`}>
                <div className="attachment-card__head">
                  <div className="attachment-card__main">
                    <div className="attachment-card__top">
                      <Badge tone={attachment.kind === 'dicom' ? 'purple' : 'neutral'}>
                        <Icon size={11} aria-hidden="true" />
                        {kindLabel(attachment.kind)}
                      </Badge>
                      <strong>{displayName}</strong>
                    </div>
                    <span className="attachment-card__url" title={attachment.url}>
                      {name && name !== displayName ? name : attachment.url}
                    </span>
                  </div>

                  <div className="attachment-card__actions">
                    <a
                      className="icon-btn"
                      href={attachment.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={`Open ${displayName}`}
                      title="Open in a new tab"
                    >
                      <ExternalLink size={15} />
                    </a>
                    {!readOnly ? (
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        onClick={() => handleRemoveAttachment(index)}
                        aria-label={`Remove ${displayName}`}
                        title="Remove attachment"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : null}
                  </div>
                </div>

                <AttachmentPreview attachment={attachment} />
              </li>
            )
          })}
        </ul>
      ) : null}

      {pendingFiles.length ? (
        <div className="attachment-pending">
          <p className="attachment-pending__title">Ready to upload on save</p>
          <ul className="attachment-list">
            {pendingFiles.map((item) => {
              const Icon = KIND_ICONS[item.kind] || Paperclip
              return (
                <li className="attachment-card attachment-card--pending" key={item.id}>
                  <div className="attachment-card__head">
                    <div className="attachment-card__main">
                      <div className="attachment-card__top">
                        <Badge tone={item.kind === 'dicom' ? 'purple' : 'accent-soft'}>
                          <Icon size={11} aria-hidden="true" />
                          {kindLabel(item.kind)}
                        </Badge>
                        <Badge tone="warning">Pending upload</Badge>
                        <strong>{item.label || item.file.name}</strong>
                      </div>
                      <span className="attachment-card__url" title={item.file.name}>
                        {item.file.name}{item.file.size ? ` · ${formatBytes(item.file.size)}` : ''}
                      </span>
                    </div>
                    {!readOnly ? (
                      <div className="attachment-card__actions">
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => handleRemovePending(item.id)}
                          aria-label={`Remove ${item.label || item.file.name}`}
                          title="Remove file"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <PendingPreview item={item} />
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {!attachments.length && !pendingFiles.length ? (
        <p className="muted-note">No images or documents attached.</p>
      ) : null}

      {!readOnly ? (
        <div className="attachment-composer">
          <div className="form-grid attachment-composer__grid">
            <Field
              label="Type"
              htmlFor={`${fieldId}-kind`}
              hint={selectedKind?.hint}
            >
              <Select
                id={`${fieldId}-kind`}
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                {ATTACHMENT_KINDS.map((entry) => (
                  <option key={entry.value} value={entry.value}>
                    {entry.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Caption"
              htmlFor={`${fieldId}-label`}
              hint="Optional. Defaults to the file name."
            >
              <Input
                id={`${fieldId}-label`}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={MAX_ATTACHMENT_LABEL_LENGTH}
                placeholder="Pre-op OPG"
              />
            </Field>

            <Field
              label="Files"
              htmlFor={`${fieldId}-file`}
              hint={
                cloudinaryReady
                  ? `Will upload to Cloudinary (${CLOUDINARY_CLOUD_NAME}) when you click “Add procedure” / “Save changes”.`
                  : 'Cloudinary is not configured. Add VITE_CLOUDINARY_* in .env.local.'
              }
              className="attachment-composer__url"
            >
              <div className="attachment-upload">
                <input
                  ref={fileInputRef}
                  id={`${fieldId}-file`}
                  className="attachment-upload__input"
                  type="file"
                  multiple
                  accept={ACCEPTED_FILES}
                  onChange={handleFileChange}
                  disabled={atLimit}
                />
                <div className="attachment-upload__row">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Upload}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={atLimit}
                  >
                    Choose files
                  </Button>
                  <span className="attachment-upload__name">
                    {atLimit
                      ? `Maximum ${MAX_CASE_ATTACHMENTS} files reached.`
                      : 'JPG, PNG, PDF, DICOM or ZIP. No size limit in the app.'}
                  </span>
                </div>
              </div>
            </Field>
          </div>

          <p className="field__hint attachment-folder-hint">
            Folder: <code>{targetFolder}</code>
          </p>

          {error ? <p className="field__error" role="alert">{error}</p> : null}
          {!cloudinaryReady ? (
            <p className="field__error" role="alert">
              Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export function hasPendingAttachments(pendingFiles) {
  return Array.isArray(pendingFiles) && pendingFiles.length > 0
}

export function attachmentFolderForCase({ patientName, procedureName, toothLabel }) {
  return buildProcedureFolder({ patientName, procedureName, toothLabel })
}

export function uploadPendingAttachments(pendingFiles, { folder, onFileProgress, signal }) {
  const items = Array.isArray(pendingFiles) ? pendingFiles : []
  return Promise.all(
    items.map(async (item) => {
      const response = await uploadToCloudinary(item.file, {
        folder,
        signal,
        onProgress: (progress) => onFileProgress?.(item.id, progress),
      })

      if (!response?.secure_url || !isHttpUrl(response.secure_url)) {
        throw new Error(`Cloudinary did not return a valid URL for "${item.file.name}".`)
      }

      return makeAttachment({
        kind: item.kind,
        label: item.label,
        url: response.secure_url,
      })
    }),
  )
}
