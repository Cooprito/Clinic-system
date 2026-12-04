import { useEffect, useState } from 'react'
import { AlertTriangle, CalendarDays, Lock, MessageSquareText, Trash2 } from 'lucide-react'
import {
  CASE_STATUSES,
  DEMO_LIMITS,
  PRIORITIES,
} from '../../constants'
import { useAuth } from '../../hooks/useAuth'
import { useClinicData } from '../../hooks/useClinicData'
import { useConfirm } from '../../hooks/useConfirm'
import { useToast } from '../../hooks/useToast'
import { addCaseNote, createCase, deleteCase, updateCase } from '../../services/cases'
import { normalizeAttachments } from '../../utils/attachments'
import { firebaseErrorMessage } from '../../utils/errors'
import { canEditCase } from '../../utils/cases'
import { titleLabel } from '../../utils/format'
import { hasErrors, validateCase } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import {
  CaseAttachments,
  attachmentFolderForCase,
  hasPendingAttachments,
  uploadPendingAttachments,
} from './CaseAttachments'
import { NotesTimeline } from './NotesTimeline'

const EMPTY_FORM = {
  title: '',
  assignee: '',
  status: 'Planned',
  priority: 'Routine',
  teeth: '',
  nextVisit: '',
  complaint: '',
  diagnosis: '',
  plan: '',
  attachments: [],
}

function formFromCase(caseItem) {
  return {
    title: caseItem.title || '',
    assignee: caseItem.assignee || '',
    status: CASE_STATUSES.includes(caseItem.status) ? caseItem.status : 'Planned',
    priority: PRIORITIES.includes(caseItem.priority) ? caseItem.priority : 'Routine',
    teeth: caseItem.teeth || '',
    nextVisit: caseItem.nextVisit || '',
    complaint: caseItem.complaint || '',
    diagnosis: caseItem.diagnosis || '',
    plan: caseItem.plan || '',
    attachments: normalizeAttachments(caseItem.attachments),
  }
}

export function CaseModal({ open, onClose, caseItem = null, initialPatientId = '' }) {
  const { user, member, isAdmin } = useAuth()
  const {
    cases,
    membersSorted,
    membersById,
    patientsSorted,
    patientsById,
    titles,
  } = useClinicData()
  const toast = useToast()
  const confirm = useConfirm()

  const [form, setForm] = useState(EMPTY_FORM)
  const [patientId, setPatientId] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const [pendingFiles, setPendingFiles] = useState([])
  const [noteText, setNoteText] = useState('')
  const [noteSaving, setNoteSaving] = useState(false)

  const currentCase = caseItem
    ? cases.find((entry) => entry.id === caseItem.id) || caseItem
    : null
  const canEdit = currentCase ? canEditCase(currentCase, member?.id, isAdmin) : true
  const assigneeMember = membersById.get(currentCase?.assignee)
  const patient = patientsById.get(currentCase?.patientId || patientId) || null
  const baseTitles = isAdmin ? titles : member?.titles || []
  const availableTitles =
    currentCase?.title && !baseTitles.includes(currentCase.title)
      ? [...baseTitles, currentCase.title]
      : baseTitles

  useEffect(() => {
    if (!open) return

    if (caseItem) {
      setForm(formFromCase(caseItem))
      setPatientId(caseItem.patientId || '')
    } else {
      const defaultTitle = availableTitles[0] || ''
      setForm({
        ...EMPTY_FORM,
        title: defaultTitle,
        assignee: member?.id || '',
      })
      setPatientId(initialPatientId || '')
    }

    setErrors({})
    setSaving(false)
    setSaveStatus('')
    setPendingFiles([])
    setNoteText('')
    setNoteSaving(false)
    // Initialize only when the dialog opens or switches to another case.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, caseItem?.id, initialPatientId])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: undefined }))
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()

    if (currentCase && !canEdit) {
      toast.error('Only the assigned operator or an admin can edit this visit.')
      return
    }

    const payload = {
      ...form,
      patientId,
      pid: patient?.pid || currentCase?.pid || '',
    }
    const nextErrors = validateCase(payload)

    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    if (!patient) {
      setErrors({ patientId: 'That patient file could not be found.' })
      return
    }

    if (!isAdmin && !availableTitles.includes(payload.title)) {
      toast.error('This case type is not assigned to you. Ask the admin to update your titles.')
      return
    }

    setSaving(true)
    setSaveStatus('')
    try {
      let attachments = Array.isArray(form.attachments) ? form.attachments : []

      if (pendingFiles.length) {
        const folder = attachmentFolderForCase({
          patientName: patient.pid,
          procedureName: form.title,
          toothLabel: form.teeth,
        })
        setSaveStatus(`Uploading ${pendingFiles.length} file${pendingFiles.length === 1 ? '' : 's'}…`)
        const uploaded = await uploadPendingAttachments(pendingFiles, { folder })
        attachments = [...attachments, ...uploaded]
      }

      setSaveStatus(currentCase ? 'Saving changes…' : 'Saving procedure…')
      const finalPayload = { ...payload, attachments }

      if (currentCase) {
        await updateCase(currentCase.id, finalPayload)
        toast.success('Procedure updated.')
      } else {
        await createCase(finalPayload, user.uid)
        toast.success('Procedure added.')
      }
      setPendingFiles([])
      onClose()
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setSaving(false)
      setSaveStatus('')
    }
  }

  const handleDelete = async () => {
    if (!currentCase) return

    if (!canEdit) {
      toast.error('Only the assigned operator or an admin can delete this visit.')
      return
    }

    const confirmed = await confirm({
      title: 'Delete this procedure?',
      description: 'The procedure and all of its progress notes will be permanently removed.',
      confirmLabel: 'Delete procedure',
      tone: 'danger',
    })
    if (!confirmed) return

    setSaving(true)
    try {
      await deleteCase(currentCase.id)
      toast.success('Procedure deleted.')
      onClose()
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const handleAddNote = async (event) => {
    event.preventDefault()
    const text = noteText.trim()
    if (!text || !currentCase) return

    if (!canEdit) {
      toast.error('Only the assigned operator or an admin can add notes.')
      return
    }

    setNoteSaving(true)
    try {
      await addCaseNote(currentCase.id, { text, userId: user.uid })
      setNoteText('')
      toast.success('Note added.')
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setNoteSaving(false)
    }
  }

  const canDelete = Boolean(currentCase) && canEdit
  const notes = currentCase?.notes || []

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={currentCase ? 'Procedure details' : 'New procedure'}
      description={
        currentCase
          ? canEdit
            ? 'Update the case, schedule the next visit, or add a progress note.'
            : 'Read-only view. Only the assigned operator or an admin can change this visit.'
          : 'Add a procedure to a patient file.'
      }
      size="lg"
      footer={
        <div className="modal__footer-split">
          <div>
            {canDelete ? (
              <Button
                variant="danger-ghost"
                icon={Trash2}
                onClick={handleDelete}
                disabled={saving}
              >
                Delete
              </Button>
            ) : null}
          </div>
          <div className="row-actions">
            <Button variant={canEdit ? 'secondary' : 'primary'} onClick={onClose} disabled={saving}>
              {canEdit ? 'Cancel' : 'Close'}
            </Button>
            {canEdit ? (
              <Button
                type="submit"
                form="case-form"
                variant="primary"
                loading={saving}
              >
                {saving
                  ? (saveStatus || 'Saving…')
                  : (currentCase ? 'Save changes' : 'Add procedure')}
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      {currentCase && !canEdit ? (
        <div className="read-only-banner" role="status">
          <Lock size={15} aria-hidden="true" />
          <div>
            <strong>Read-only visit</strong>
            <span>
              Assigned to{' '}
              {assigneeMember?.name || assigneeMember?.username || 'another operator'}.
              Only the assigned operator or an admin can edit these details.
            </span>
          </div>
        </div>
      ) : null}

      <div className="case-patient-strip">
        <div>
          <span className="case-patient-strip__label">Patient</span>
          <span className="case-patient-strip__value">
            {patient?.pid || currentCase?.pid || 'Choose a patient below'}
          </span>
        </div>
        {patient ? (
          <div className="case-patient-strip__meta">
            {[patient.age && `${patient.age} years`, patient.sex].filter(Boolean).join(' · ') ||
              'No age or sex recorded'}
          </div>
        ) : null}
        {patient?.alerts ? (
          <div className="case-patient-strip__alert">
            <AlertTriangle size={14} aria-hidden="true" />
            {patient.alerts}
          </div>
        ) : null}
      </div>

      <form id="case-form" className="form-stack" onSubmit={handleSave}>
        <fieldset className="case-form-fields case-form-fields--plain" disabled={!canEdit || saving}>
        {!currentCase ? (
          <Field
            label="Patient file"
            htmlFor="case-patient"
            required
            error={errors.patientId}
            hint={
              patientsSorted.length
                ? 'Choose the patient this procedure belongs to.'
                : 'Create a patient file before adding a procedure.'
            }
          >
            <Select
              id="case-patient"
              value={patientId}
              onChange={(event) => {
                setPatientId(event.target.value)
                setErrors((previous) => ({ ...previous, patientId: undefined }))
              }}
              required
            >
              <option value="">Choose a patient…</option>
              {patientsSorted.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.pid}
                  {entry.age || entry.sex
                    ? ` — ${[entry.age && `${entry.age}y`, entry.sex].filter(Boolean).join(', ')}`
                    : ''}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}

        <div className="form-grid">
          <Field
            label="Case type"
            htmlFor="case-title"
            required
            error={errors.title}
            hint={
              !isAdmin && availableTitles.length === 0
                ? 'Ask the admin to assign you a case type first.'
                : undefined
            }
          >
            <Select
              id="case-title"
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              required
            >
              <option value="">Choose a case type…</option>
              {availableTitles.map((title) => (
                <option key={title} value={title}>
                  {titleLabel(title)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Assigned to" htmlFor="case-assignee">
            <Select
              id="case-assignee"
              value={form.assignee}
              onChange={(event) => updateField('assignee', event.target.value)}
            >
              <option value="">Unassigned</option>
              {membersSorted.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name || entry.username}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Status" htmlFor="case-status">
            <Select
              id="case-status"
              value={form.status}
              onChange={(event) => updateField('status', event.target.value)}
            >
              {CASE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority" htmlFor="case-priority">
            <Select
              id="case-priority"
              value={form.priority}
              onChange={(event) => updateField('priority', event.target.value)}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Tooth / area" htmlFor="case-teeth">
            <Input
              id="case-teeth"
              value={form.teeth}
              onChange={(event) => updateField('teeth', event.target.value)}
              placeholder="e.g. 16, 24–26, upper right"
            />
          </Field>

          {canEdit ? (
            <Field label="Next visit" htmlFor="case-next-visit">
              <div className="input-with-icon">
                <CalendarDays size={16} aria-hidden="true" />
                <Input
                  id="case-next-visit"
                  type="date"
                  value={form.nextVisit}
                  onChange={(event) => updateField('nextVisit', event.target.value)}
                />
              </div>
            </Field>
          ) : (
            <div className="field">
              <span className="field__label">Next visit</span>
              <p className="field__hint">
                Scheduled visit details are private to the assigned operator and admins.
              </p>
            </div>
          )}
        </div>

        <Field label="Chief complaint" htmlFor="case-complaint">
          <Textarea
            id="case-complaint"
            rows={2}
            value={form.complaint}
            onChange={(event) => updateField('complaint', event.target.value)}
            placeholder="What brought the patient in?"
          />
        </Field>

        <Field label="Diagnosis" htmlFor="case-diagnosis">
          <Textarea
            id="case-diagnosis"
            rows={2}
            value={form.diagnosis}
            onChange={(event) => updateField('diagnosis', event.target.value)}
            placeholder="Clinical findings and diagnosis."
          />
        </Field>

        <Field label="Treatment plan" htmlFor="case-plan">
          <Textarea
            id="case-plan"
            rows={3}
            value={form.plan}
            onChange={(event) => updateField('plan', event.target.value)}
            placeholder="Planned steps, materials, lab work, follow-up."
          />
        </Field>
        </fieldset>

        <CaseAttachments
          attachments={form.attachments}
          onChange={(next) => updateField('attachments', next)}
          pendingFiles={pendingFiles}
          onPendingFilesChange={setPendingFiles}
          patientName={patient?.pid || ''}
          procedureName={form.title || ''}
          toothLabel={form.teeth || ''}
          readOnly={!canEdit || saving}
        />
        {saving && saveStatus ? (
          <p className="muted-note" role="status" aria-live="polite">{saveStatus}</p>
        ) : null}
      </form>

      {currentCase ? (
        <section className="case-notes">
          <div className="case-notes__header">
            <h3>
              <MessageSquareText size={17} aria-hidden="true" />
              Progress notes
            </h3>
            <span>{notes.length ? `${notes.length} total` : 'No notes yet'}</span>
          </div>

          <NotesTimeline notes={notes} membersById={membersById} />

          {canEdit ? (
            <form className="note-composer" onSubmit={handleAddNote}>
              <Textarea
                rows={2}
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                maxLength={DEMO_LIMITS.maxNoteLength}
                placeholder="Add a visit note, finding, or next step…"
                aria-label="New progress note"
              />
              <div className="note-composer__footer">
                <span>{noteText.length}/{DEMO_LIMITS.maxNoteLength}</span>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  loading={noteSaving}
                  disabled={!noteText.trim()}
                >
                  Add note
                </Button>
              </div>
            </form>
          ) : (
            <p className="muted-note">
              Only the assigned operator or an admin can add progress notes.
            </p>
          )}
        </section>
      ) : null}
    </Modal>
  )
}

