import { useEffect, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { firebaseErrorMessage } from '../utils/errors'
import { validatePassword } from '../utils/validation'
import { Button } from './ui/Button'
import { Field, Input } from './ui/Field'
import { Modal } from './ui/Modal'

export function ChangePasswordModal({ open, onClose }) {
  const { changePassword } = useAuth()
  const toast = useToast()

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setPassword('')
      setConfirmation('')
      setError('')
      setSaving(false)
    }
  }, [open])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const passwordError = validatePassword(password)
    if (passwordError) {
      setError(passwordError)
      return
    }

    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    setSaving(true)
    try {
      await changePassword(password)
      toast.success('Password changed.')
      onClose()
    } catch (requestError) {
      setError(firebaseErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change password"
      description="Choose a new password with at least 6 characters."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="change-password-form"
            variant="primary"
            loading={saving}
            icon={LockKeyhole}
          >
            Save password
          </Button>
        </>
      }
    >
      <form id="change-password-form" className="form-stack" onSubmit={handleSubmit}>
        <Field label="New password" htmlFor="new-password" error={error || undefined}>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 6 characters"
          />
        </Field>
        <Field label="Confirm password" htmlFor="confirm-password">
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="Repeat the new password"
          />
        </Field>
      </form>
    </Modal>
  )
}
