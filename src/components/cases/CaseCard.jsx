import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Lock,
  Paperclip,
  UserRound,
} from 'lucide-react'
import {
  describeRelativeDay,
  formatShortDate,
  isPastDate,
} from '../../utils/date'
import { titleLabel, truncate } from '../../utils/format'
import { cn } from '../../utils/cn'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { CasePriorityBadge, CaseStatusBadge } from './CaseStatusBadge'

export function CaseCard({ caseItem, patient, membersById, onOpen, readOnly = false }) {
  const assignee = membersById.get(caseItem.assignee)
  const pid = patient?.pid || caseItem.pid || 'Patient'
  const summary = caseItem.diagnosis || caseItem.complaint || caseItem.plan
  const overdue = Boolean(caseItem.nextVisit) && isPastDate(caseItem.nextVisit)
  const attachmentCount = Array.isArray(caseItem.attachments)
    ? caseItem.attachments.length
    : 0

  return (
    <button
      type="button"
      className="case-card"
      onClick={() => onOpen?.(caseItem)}
      aria-label={`Open procedure for ${pid}`}
    >
      <span className="case-card__main">
        <span className="case-card__top">
          <span className="case-card__pid">{pid}</span>
          <Badge tone="accent-soft">{titleLabel(caseItem.title)}</Badge>
          {caseItem.priority === 'Urgent' ? <CasePriorityBadge priority="Urgent" /> : null}
          {patient?.alerts ? (
            <Badge tone="danger" title={patient.alerts}>
              <AlertTriangle size={12} aria-hidden="true" />
              Alert
            </Badge>
          ) : null}
        </span>

        <span className="case-card__summary">
          {caseItem.teeth ? `Tooth ${caseItem.teeth} · ` : ''}
          {summary ? truncate(summary, 150) : 'No diagnosis or complaint recorded yet.'}
        </span>

        <span className="case-card__meta">
          <span className="case-card__meta-item">
            {assignee ? <Avatar name={assignee.name || assignee.username} size="xs" /> : <UserRound size={14} />}
            {assignee?.name || assignee?.username || 'Unassigned'}
          </span>
          {readOnly && caseItem.nextVisit ? (
            <span className="case-card__meta-item case-card__meta-item--muted">
              <Lock size={14} aria-hidden="true" />
              Visit details private
            </span>
          ) : caseItem.nextVisit ? (
            <span className={cn('case-card__meta-item', overdue && 'case-card__meta-item--overdue')}>
              <CalendarDays size={14} aria-hidden="true" />
              {overdue ? 'Overdue · ' : ''}
              {formatShortDate(caseItem.nextVisit)}
              <span className="case-card__relative">
                {describeRelativeDay(caseItem.nextVisit)}
              </span>
            </span>
          ) : (
            <span className="case-card__meta-item case-card__meta-item--muted">
              No next visit set
            </span>
          )}
          {attachmentCount ? (
            <span className="case-card__meta-item case-card__meta-item--muted">
              <Paperclip size={14} aria-hidden="true" />
              {attachmentCount} attachment{attachmentCount === 1 ? '' : 's'}
            </span>
          ) : null}
        </span>
      </span>

      <span className="case-card__side">
        {readOnly ? (
          <Badge tone="neutral" title="Only the assigned operator or an admin can edit this visit">
            <Lock size={11} aria-hidden="true" />
            Read-only
          </Badge>
        ) : null}
        <CaseStatusBadge status={caseItem.status} />
        <span className="case-card__chevron" aria-hidden="true">
          <ChevronRight size={18} />
        </span>
      </span>
    </button>
  )
}
