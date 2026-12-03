import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useClinicData } from '../../hooks/useClinicData'
import { useToast } from '../../hooks/useToast'
import { createPatient, updatePatient } from '../../services/patients'
import { SEXES } from '../../constants'
import { firebaseErrorMessage } from '../../utils/errors'
import { hasErrors, validatePatient } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'

const EMPTY = {
  pid: '',
  age: '',
  sex: '',
  alerts: '',
}

export function PatientModal({ open, onClose, patient = null, onSaved }) {
  const { user } = useAuth()
  const { cases } = useClinicData()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return

    if (patient) {
      setForm({
        pid: patient.pid || '',
        age: patient.age || '',
        sex: patient.sex || '',
        alerts: patient.alerts || '',
      })
    } else {
      setForm(EMPTY)
    }

    setErrors({})
    setSaving(false)
  }, [open, patient?.id])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: undefined }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = validatePatient(form)
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      if (patient) {
        const relatedCaseIds = cases
          .filter((caseItem) => caseItem.patientId === patient.id)
          .map((caseItem) => caseItem.id)

        await updatePatient(patient.id, form, relatedCaseIds)
        toast.success('Patient file updated.')
        onClose()
        onSaved?.(patient.id)
      } else {
        const newId = await createPatient(form, user.uid)
        toast.success('Patient file created.')
        onClose()
        onSaved?.(newId)
      }
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={patient ? 'Edit patient file' : 'New patient file'}
      description="Use a file number or initials rather than a full patient name."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="patient-form"
            variant="primary"
            loading={saving}
          >
            {patient ? 'Save changes' : 'Create patient'}
          </Button>
        </>
      }
    >
      <form id="patient-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid">
          <Field
            label="File no. / initials"
            htmlFor="patient-pid"
            required
            error={errors.pid}
            hint="This is what the team will see across the app."
          >
            <Input
              id="patient-pid"
              value={form.pid}
              onChange={(event) => updateField('pid', event.target.value)}
              placeholder="e.g. A-1042 or M.K."
              autoFocus
              required
            />
          </Field>

          <Field label="Age" htmlFor="patient-age">
            <Input
              id="patient-age"
              type="number"
              min="0"
              max="130"
              inputMode="numeric"
              value={form.age}
              onChange={(event) => updateField('age', event.target.value)}
              placeholder="e.g. 34"
            />
          </Field>

          <Field label="Sex" htmlFor="patient-sex">
            <Select
              id="patient-sex"
              value={form.sex}
              onChange={(event) => updateField('sex', event.target.value)}
            >
              <option value="">Not recorded</option>
              {SEXES.map((sex) => (
                <option key={sex} value={sex}>
                  {sex}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Allergies / medical alerts"
          htmlFor="patient-alerts"
          hint="Shown prominently on the patient file and every case."
        >
          <Textarea
            id="patient-alerts"
            rows={3}
            value={form.alerts}
            onChange={(event) => updateField('alerts', event.target.value)}
            placeholder="e.g. Penicillin allergy, anticoagulant therapy…"
          />
        </Field>
      </form>
    </Modal>
  )
}
