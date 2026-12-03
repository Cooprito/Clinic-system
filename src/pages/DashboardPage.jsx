import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Plus,
  UserPlus,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useClinicData } from '../hooks/useClinicData'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  describeRelativeDay,
  formatShortDate,
  isPastDate,
  parseDate,
  formatNoteTime,
} from '../utils/date'
import {
  canEditCase,
  isActiveCase,
  isOverdueCase,
  sortCasesByAttention,
} from '../utils/cases'
import { titleLabel, truncate } from '../utils/format'
import { cn } from '../utils/cn'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { StatCard } from '../components/ui/StatCard'
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge'
import { CaseModal } from '../components/cases/CaseModal'
import { PatientModal } from '../components/patients/PatientModal'

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})

function greetingForNow() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  useDocumentTitle('Dashboard')

  const navigate = useNavigate()
  const { member, isAdmin } = useAuth()
  const { cases, membersById, patientsById, titles, isLoading } = useClinicData()

  const [newPatientOpen, setNewPatientOpen] = useState(false)
  const [newCaseOpen, setNewCaseOpen] = useState(false)
  const [selectedCase, setSelectedCase] = useState(null)

  const dashboard = useMemo(() => {
    const activeCases = cases.filter(isActiveCase)
    const assignedToMe = activeCases.filter(
      (caseItem) => member?.id && caseItem.assignee === member.id,
    )
    const urgent = activeCases.filter((caseItem) => caseItem.priority === 'Urgent')
    const overdue = activeCases
      .filter(isOverdueCase)
      // Scheduled visit dates are private to the assignee (and admins).
      .filter((caseItem) => canEditCase(caseItem, member?.id, isAdmin))

    const attentionMap = new Map()
    const addAttention = (caseItem, reason) => {
      const entry = attentionMap.get(caseItem.id) || {
        caseItem,
        reasons: [],
      }
      entry.reasons.push(reason)
      attentionMap.set(caseItem.id, entry)
    }

    urgent.forEach((caseItem) => addAttention(caseItem, 'Urgent'))
    overdue.forEach((caseItem) =>
      addAttention(caseItem, `Follow-up overdue (${formatShortDate(caseItem.nextVisit)})`),
    )

    const attention = [...attentionMap.values()]
      .sort((a, b) => sortCasesByAttention(a.caseItem, b.caseItem))
      .slice(0, 6)

    const upcoming = activeCases
      .filter((caseItem) => caseItem.nextVisit && !isPastDate(caseItem.nextVisit))
      // Upcoming visits are private to the assigned operator. Admins see all.
      .filter((caseItem) => canEditCase(caseItem, member?.id, isAdmin))
      .sort((a, b) => a.nextVisit.localeCompare(b.nextVisit))
      .slice(0, 5)

    const typeCounts = titles.map((title) => ({
      title,
      count: activeCases.filter((caseItem) => caseItem.title === title).length,
    }))
    const maxTypeCount = Math.max(1, ...typeCounts.map((entry) => entry.count))

    const notes = []
    cases.forEach((caseItem) => {
      ;(caseItem.notes || []).forEach((note) => {
        notes.push({ ...note, caseItem })
      })
    })
    notes.sort(
      (a, b) => (parseDate(b.at)?.getTime() || 0) - (parseDate(a.at)?.getTime() || 0),
    )

    return {
      activeCases,
      assignedToMe,
      urgent,
      overdue,
      attention,
      upcoming,
      typeCounts,
      maxTypeCount,
      recentNotes: notes.slice(0, 5),
    }
  }, [cases, member?.id, titles, isAdmin])

  const greeting = greetingForNow()
  const firstName = member?.name?.trim().split(/\s+/)[0] || 'there'
  const todayLabel = DATE_FORMAT.format(new Date())

  const pageHeader = (
    <PageHeader
      eyebrow={todayLabel}
      title={`${greeting}, ${firstName}`}
      description={`${dashboard.activeCases.length} active ${
        dashboard.activeCases.length === 1 ? 'case' : 'cases'
      } in your visible workspace.`}
      actions={
        <>
          <Button variant="secondary" icon={UserPlus} onClick={() => setNewPatientOpen(true)}>
            New patient
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => setNewCaseOpen(true)}>
            New procedure
          </Button>
        </>
      }
    />
  )

  if (isLoading) {
    return (
      <div className="page-stack">
        {pageHeader}
        <div className="stats-grid">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="skeleton--stat" />
          ))}
        </div>
        <div className="dashboard-grid">
          <div className="page-stack">
            <Skeleton className="skeleton--panel" />
            <Skeleton className="skeleton--panel" />
          </div>
          <div className="page-stack">
            <Skeleton className="skeleton--panel" />
            <Skeleton className="skeleton--panel" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-stack">
      {pageHeader}

      <div className="stats-grid">
        <StatCard
          label="Active cases"
          value={dashboard.activeCases.length}
          icon={ClipboardList}
          tone="accent"
          to="/cases"
        />
        <StatCard
          label="Assigned to me"
          value={dashboard.assignedToMe.length}
          icon={UserRound}
          tone="blue"
          to="/cases?quick=mine"
        />
        <StatCard
          label="Urgent"
          value={dashboard.urgent.length}
          icon={AlertTriangle}
          tone="danger"
          to="/cases?quick=urgent"
        />
        <StatCard
          label="Overdue follow-ups"
          value={dashboard.overdue.length}
          icon={CalendarClock}
          tone="warning"
          to="/cases?quick=overdue"
        />
      </div>

      <div className="dashboard-grid">
        <div className="page-stack">
          <Card>
            <CardHeader
              title="Needs attention"
              description="Urgent cases and follow-ups that are past their date."
              action={
                dashboard.attention.length ? (
                  <Badge tone="danger">{dashboard.attention.length}</Badge>
                ) : null
              }
            />
            {dashboard.attention.length ? (
              <div className="attention-list">
                {dashboard.attention.map(({ caseItem, reasons }) => {
                  const patient = patientsById.get(caseItem.patientId)
                  return (
                    <button
                      type="button"
                      className="attention-row"
                      key={caseItem.id}
                      onClick={() => setSelectedCase(caseItem)}
                    >
                      <span
                        className={cn(
                          'attention-row__icon',
                          caseItem.priority === 'Urgent'
                            ? 'attention-row__icon--danger'
                            : 'attention-row__icon--warning',
                        )}
                        aria-hidden="true"
                      >
                        <AlertTriangle size={17} />
                      </span>
                      <span className="attention-row__main">
                        <span className="attention-row__top">
                          <strong>{patient?.pid || caseItem.pid || 'Patient'}</strong>
                          <Badge tone="accent-soft">{titleLabel(caseItem.title)}</Badge>
                        </span>
                        <span className="attention-row__reason">{reasons.join(' · ')}</span>
                      </span>
                      <CaseStatusBadge status={caseItem.status} />
                      <ChevronRight className="attention-row__chevron" size={17} aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="Nothing needs attention"
                description="No urgent cases or overdue follow-ups right now."
              />
            )}
          </Card>

          <Card>
            <CardHeader
              title="Upcoming visits"
              description={
                isAdmin
                  ? 'The next scheduled follow-ups across the clinic.'
                  : 'Your next scheduled follow-ups. Only you and an admin can see these.'
              }
              action={<Badge tone="neutral">{dashboard.upcoming.length}</Badge>}
            />
            {dashboard.upcoming.length ? (
              <div className="upcoming-list">
                {dashboard.upcoming.map((caseItem) => {
                  const patient = patientsById.get(caseItem.patientId)
                  return (
                    <button
                      type="button"
                      className="upcoming-row"
                      key={caseItem.id}
                      onClick={() => setSelectedCase(caseItem)}
                    >
                      <span className="upcoming-row__date">
                        {formatShortDate(caseItem.nextVisit)}
                      </span>
                      <span className="upcoming-row__main">
                        <strong>{patient?.pid || caseItem.pid || 'Patient'}</strong>
                        <span>
                          {titleLabel(caseItem.title)} ·{' '}
                          {describeRelativeDay(caseItem.nextVisit)}
                        </span>
                      </span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="muted-note">
                {isAdmin
                  ? 'No upcoming visits scheduled.'
                  : 'No upcoming visits are assigned to you.'}
              </p>
            )}
          </Card>
        </div>

        <div className="page-stack">
          <Card>
            <CardHeader
              title="Active by case type"
              description="Where the current workload sits."
            />
            <div className="distribution">
              {dashboard.typeCounts.map((entry) => (
                <div className="distribution-row" key={entry.title}>
                  <div className="distribution-row__label">
                    <span>{titleLabel(entry.title)}</span>
                    <strong>{entry.count}</strong>
                  </div>
                  <div className="distribution-row__track">
                    <span
                      style={{
                        width: `${Math.round((entry.count / dashboard.maxTypeCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent progress"
              description="The latest notes from your team."
            />
            {dashboard.recentNotes.length ? (
              <div className="activity-list">
                {dashboard.recentNotes.map((note, index) => {
                  const author = membersById.get(note.by)
                  const patient = patientsById.get(note.caseItem.patientId)
                  return (
                    <button
                      type="button"
                      className="activity-row"
                      key={`${note.caseItem.id}-${note.at}-${index}`}
                      onClick={() => setSelectedCase(note.caseItem)}
                    >
                      <Avatar
                        name={author?.name || author?.username || 'Team member'}
                        size="xs"
                      />
                      <span className="activity-row__main">
                        <span className="activity-row__head">
                          <strong>{author?.name || author?.username || 'Team member'}</strong>
                          <span>{formatNoteTime(note.at)}</span>
                        </span>
                        <span className="activity-row__note">
                          {truncate(note.t, 90)}
                        </span>
                        <span className="activity-row__case">
                          {patient?.pid || note.caseItem.pid || 'Patient'} ·{' '}
                          {titleLabel(note.caseItem.title)}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="muted-note">Progress notes will appear here once the team adds them.</p>
            )}
          </Card>
        </div>
      </div>

      <PatientModal
        open={newPatientOpen}
        onClose={() => setNewPatientOpen(false)}
        onSaved={(patientId) => navigate(`/patients/${patientId}`)}
      />
      <CaseModal open={newCaseOpen} onClose={() => setNewCaseOpen(false)} />
      <CaseModal
        open={Boolean(selectedCase)}
        onClose={() => setSelectedCase(null)}
        caseItem={selectedCase}
      />
    </div>
  )
}
