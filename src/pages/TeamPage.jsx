import { useState } from 'react'
import { Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { ROLES } from '../constants'
import { useAuth } from '../hooks/useAuth'
import { useClinicData } from '../hooks/useClinicData'
import { useConfirm } from '../hooks/useConfirm'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { removeMember } from '../services/members'
import { firebaseErrorMessage } from '../utils/errors'
import { pluralize, titleLabel } from '../utils/format'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { MemberModal } from '../components/team/MemberModal'
import { TitlesManager } from '../components/team/TitlesManager'

export function TeamPage() {
  useDocumentTitle('Team')

  const { member: currentMember } = useAuth()
  const { membersSorted, isLoading } = useClinicData()
  const confirm = useConfirm()
  const toast = useToast()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [removingId, setRemovingId] = useState(null)

  const openAdd = () => {
    setEditingMember(null)
    setModalOpen(true)
  }

  const openEdit = (member) => {
    setEditingMember(member)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingMember(null)
  }

  const handleRemove = async (member) => {
    const confirmed = await confirm({
      title: `Remove ${member.name}?`,
      description:
        'They will immediately lose access to all patient and case data. Their Firebase Authentication login is not deleted automatically — remove it in the Firebase console too.',
      confirmLabel: 'Remove member',
      tone: 'danger',
    })
    if (!confirmed) return

    setRemovingId(member.id)
    try {
      await removeMember(member.id)
      toast.success('Member removed. Remember to delete their login in Firebase.')
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Team"
        description="Manage clinic accounts, access and the case types your team can handle."
        actions={
          <Button variant="primary" icon={Plus} onClick={openAdd}>
            Add member
          </Button>
        }
      />

      <div className="team-grid">
        <Card className="list-card">
          <CardHeader
            title="Team members"
            description="Only admins can create accounts or change access."
            action={
              <Badge tone="neutral">
                {isLoading ? '…' : pluralize(membersSorted.length, 'member')}
              </Badge>
            }
          />

          {isLoading ? (
            <div className="member-list">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="skeleton--row" />
              ))}
            </div>
          ) : (
            <div className="member-list">
              {membersSorted.map((member) => {
                const isAdmin = member.role === ROLES.admin
                const isYou = member.id === currentMember?.id
                const memberTitles = Array.isArray(member.titles) ? member.titles : []

                return (
                  <div className="member-row" key={member.id}>
                    <Avatar name={member.name || member.username} />

                    <div className="member-row__main">
                      <div className="member-row__name">
                        <strong>{member.name || member.username}</strong>
                        {isYou ? <Badge tone="info">You</Badge> : null}
                        {isAdmin ? (
                          <Badge tone="accent-soft">
                            <ShieldCheck size={12} aria-hidden="true" />
                            Admin
                          </Badge>
                        ) : null}
                      </div>
                      <span className="member-row__username">@{member.username}</span>
                      {member.adminMarker ? (
                        <span className="member-row__marker">
                          <ShieldCheck size={11} aria-hidden="true" />
                          Admin marker: {member.adminMarker}
                        </span>
                      ) : null}
                      <div className="member-row__titles">
                        {memberTitles.length ? (
                          memberTitles.map((title) => (
                            <Badge key={title} tone="neutral">
                              {titleLabel(title)}
                            </Badge>
                          ))
                        ) : (
                          <span className="member-row__no-titles">
                            No case types assigned
                          </span>
                        )}
                      </div>
                    </div>

                    {!isAdmin ? (
                      <div className="member-row__actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEdit(member)}
                          aria-label={`Edit ${member.name}`}
                          title="Edit member"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => handleRemove(member)}
                          aria-label={`Remove ${member.name}`}
                          title="Remove member"
                          disabled={removingId === member.id}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <div className="page-stack">
          <TitlesManager />

          <Card className="info-card">
            <span className="info-card__icon" aria-hidden="true">
              <Users size={19} />
            </span>
            <div>
              <h3>How access works</h3>
              <p>
                Admins see every patient and case. Members see patients, plus only
                the cases they created, are assigned to, or whose case type matches
                one of their assigned titles.
              </p>
            </div>
          </Card>
        </div>
      </div>

      <MemberModal open={modalOpen} onClose={closeModal} member={editingMember} />
    </div>
  )
}
