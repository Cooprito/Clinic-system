import { useEffect, useState } from 'react'
import { AtSign, KeyRound, UserPlus } from 'lucide-react'
import { USERNAME_DOMAIN } from '../../constants'
import { useClinicData } from '../../hooks/useClinicData'
import { useToast } from '../../hooks/useToast'
import { createMember, updateMember } from '../../services/members'
import { firebaseErrorMessage } from '../../utils/errors'
import { titleLabel } from '../../utils/format'
import {
  hasErrors,
  normalizeUsername,
  validateNewMember,
} from '../../utils/validation'
import { Button } from '../ui/Button'
import { Checkbox, Field, Input } from '../ui/Field'
import { Modal } from '../ui/Modal'

const EMPTY = {
  name: '',
  username: '',
  password: '',
  titles: [],
}

export function MemberModal({ open, onClose, member = null }) {
  const { titles } = useClinicData()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return

    if (member) {
      setForm({
        name: member.name || '',
        username: member.username || '',
        password: '',
        titles: Array.isArray(member.titles) ? [...member.titles] : [],
      })
    } else {
      setForm(EMPTY)
    }

    setErrors({})
    setSaving(false)
  }, [open, member?.id])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    if (errors[field] || errors.form) {
      setErrors((previous) => ({ ...previous, [field]: undefined, form: undefined }))
    }
  }

  const toggleTitle = (title, checked) => {
    setForm((previous) => ({
      ...previous,
      titles: checked
        ? [...new Set([...previous.titles, title])]
        : previous.titles.filter((entry) => entry !== title),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!member) {
      const nextErrors = validateNewMember(form)
      if (hasErrors(nextErrors)) {
        setErrors(nextErrors)
        return
      }
    }

    if (!form.name.trim()) {
      setErrors({ name: 'Add the member’s name.' })
      return
    }

    setSaving(true)
    try {
      if (member) {
        await updateMember(member.id, {
          name: form.name,
          titles: form.titles,
        })
        toast.success('Member updated.')
      } else {
        await createMember({
          name: form.name,
          username: normalizeUsername(form.username),
          password: form.password,
          titles: form.titles,
        })
        toast.success('Member account created.')
      }
      onClose()
    } catch (error) {
      const message = firebaseErrorMessage(error)
      if (error?.code === 'auth/email-already-in-use') {
        setErrors({ username: message })
      } else {
        setErrors({ form: message })
      }
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member ? 'Edit team member' : 'Add a team member'}
      description={
        member
          ? 'Update the member’s display name or case-type access.'
          : 'Create a username and temporary password. The member can change the password after signing in.'
      }
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="member-form"
            variant="primary"
            icon={member ? undefined : UserPlus}
            loading={saving}
          >
            {member ? 'Save changes' : 'Create account'}
          </Button>
        </>
      }
    >
      <form id="member-form" className="form-stack" onSubmit={handleSubmit}>
        {errors.form ? (
          <p className="form-alert" role="alert">
            {errors.form}
          </p>
        ) : null}

        <Field label="Full name" htmlFor="member-name" required error={errors.name}>
          <Input
            id="member-name"
            value={form.name}
            onChange={(event) => updateField('name', event.target.value)}
            placeholder="e.g. Dr. Sara Ahmed"
            autoComplete="off"
            required
          />
        </Field>

        {member ? (
          <div className="read-only-row">
            <AtSign size={16} aria-hidden="true" />
            <div>
              <span className="read-only-row__label">Sign-in username</span>
              <span className="read-only-row__value">
                {member.username}
                {USERNAME_DOMAIN}
              </span>
            </div>
          </div>
        ) : (
          <div className="form-grid">
            <Field
              label="Username"
              htmlFor="member-username"
              required
              error={errors.username}
              hint={`Signs in as username${USERNAME_DOMAIN}`}
            >
              <Input
                id="member-username"
                value={form.username}
                onChange={(event) => updateField('username', event.target.value)}
                placeholder="e.g. sara"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                required
              />
            </Field>

            <Field
              label="Temporary password"
              htmlFor="member-password"
              required
              error={errors.password}
              hint="At least 6 characters."
            >
              <div className="input-with-icon">
                <KeyRound size={16} aria-hidden="true" />
                <Input
                  id="member-password"
                  type="text"
                  value={form.password}
                  onChange={(event) => updateField('password', event.target.value)}
                  placeholder="Share this with the member"
                  autoComplete="new-password"
                  required
                />
              </div>
            </Field>
          </div>
        )}

        <div className="field">
          <span className="field__label">Case-type access</span>
          <p className="field__hint">
            Members only see and create cases that match one of their assigned case types.
          </p>
          <div className="checkbox-grid">
            {titles.map((title) => (
              <Checkbox
                key={title}
                label={titleLabel(title)}
                description={title !== titleLabel(title) ? title : undefined}
                checked={form.titles.includes(title)}
                onChange={(event) => toggleTitle(title, event.target.checked)}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  )
}
