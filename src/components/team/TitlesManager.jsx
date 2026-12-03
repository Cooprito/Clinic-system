import { useState } from 'react'
import { Plus, Tag, Trash2 } from 'lucide-react'
import { useClinicData } from '../../hooks/useClinicData'
import { useConfirm } from '../../hooks/useConfirm'
import { useToast } from '../../hooks/useToast'
import { saveTitles } from '../../services/settings'
import { firebaseErrorMessage } from '../../utils/errors'
import { pluralize, titleLabel } from '../../utils/format'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { Input } from '../ui/Field'
import { Badge } from '../ui/Badge'

export function TitlesManager() {
  const { titles, members, cases } = useClinicData()
  const toast = useToast()
  const confirm = useConfirm()

  const [newTitle, setNewTitle] = useState('')
  const [saving, setSaving] = useState(false)

  const handleAdd = async (event) => {
    event.preventDefault()
    const title = newTitle.trim()

    if (!title) return
    if (titles.some((entry) => entry.toLowerCase() === title.toLowerCase())) {
      toast.error('That case type already exists.')
      return
    }

    setSaving(true)
    try {
      await saveTitles([...titles, title])
      setNewTitle('')
      toast.success('Case type added.')
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (title) => {
    if (titles.length <= 1) {
      toast.error('Keep at least one case type.')
      return
    }

    const memberCount = members.filter((member) => (member.titles || []).includes(title)).length
    const caseCount = cases.filter((caseItem) => caseItem.title === title).length

    const confirmed = await confirm({
      title: `Remove “${titleLabel(title)}”?`,
      description:
        memberCount || caseCount
          ? `This case type is used by ${pluralize(memberCount, 'member')} and ${pluralize(caseCount, 'case')}. Existing records keep the value, but it will no longer be offered for new cases.`
          : 'It will no longer be offered when creating new cases.',
      confirmLabel: 'Remove case type',
      tone: 'danger',
    })
    if (!confirmed) return

    setSaving(true)
    try {
      await saveTitles(titles.filter((entry) => entry !== title))
      toast.success('Case type removed.')
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader
        title="Case types"
        description="The specialties that cases can be filed under."
        action={<Badge tone="neutral">{titles.length}</Badge>}
      />

      <div className="title-list">
        {titles.map((title) => {
          const memberCount = members.filter((member) =>
            (member.titles || []).includes(title),
          ).length
          const caseCount = cases.filter((caseItem) => caseItem.title === title).length

          return (
            <div className="title-row" key={title}>
              <span className="title-row__icon" aria-hidden="true">
                <Tag size={16} />
              </span>
              <div className="title-row__main">
                <strong>{titleLabel(title)}</strong>
                {title !== titleLabel(title) ? (
                  <span className="title-row__raw">{title}</span>
                ) : null}
              </div>
              <div className="title-row__counts">
                <span>{pluralize(memberCount, 'member')}</span>
                <span>{pluralize(caseCount, 'case')}</span>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => handleRemove(title)}
                aria-label={`Remove ${titleLabel(title)}`}
                disabled={saving}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )
        })}
      </div>

      <form className="inline-form" onSubmit={handleAdd}>
        <Input
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          placeholder="Add another case type…"
          aria-label="New case type"
          maxLength={50}
        />
        <Button
          type="submit"
          variant="secondary"
          icon={Plus}
          loading={saving}
          disabled={!newTitle.trim()}
        >
          Add
        </Button>
      </form>
    </Card>
  )
}
