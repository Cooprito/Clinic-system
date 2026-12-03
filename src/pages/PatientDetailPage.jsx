import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  FolderOpen,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useClinicData } from '../hooks/useClinicData'
import { useConfirm } from '../hooks/useConfirm'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { deletePatient } from '../services/patients'
import { isActiveCase, canEditCase, isUrgentCase, sortCasesByAttention } from '../utils/cases'
import {
  describeRelativeDay,
  formatDate,
  isPastDate,
  todayISO,
} from '../utils/date'
import { firebaseErrorMessage } from '../utils/errors'
import { pluralize } from '../utils/format'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { StatCard } from '../components/ui/StatCard'
import { CaseCard } from '../components/cases/CaseCard'
import { CaseModal } from '../components/cases/CaseModal'
import { PatientModal } from '../components/patients/PatientModal'

export function PatientDetailPage() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const { isAdmin, member } = useAuth()
  const { patientsById, cases, membersById, isLoading } = useClinicData()
  const confirm = useConfirm()
  const toast = useToast()

  const [editOpen, setEditOpen] = useState(false)
  const [caseModalOpen, setCaseModalOpen] = useState(false)
  const [selectedCase, setSelectedCase] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const patient = patientsById.get(patientId)

  useDocumentTitle(patient?.pid || 'Patient file')

  const patientCases = useMemo(() => {
    return cases
      .filter((caseItem) => caseItem.patientId === patientId)
      .sort((a, b) => {
        const activeDifference = Number(isActiveCase(b)) - Number(isActiveCase(a))
        if (activeDifference !== 0) return activeDifference
        return sortCasesByAttention(a, b)
      })
  }, [cases, patientId])

  const stats = useMemo(() => {
    const active = patientCases.filter(isActiveCase)
    const urgent = active.filter(isUrgentCase)
    const overdue = active.filter(
      (caseItem) =>
        caseItem.nextVisit && isPastDate(caseItem.nextVisit),
    )
    const nextVisit = active
      .filter((caseItem) => canEditCase(caseItem, member?.id, isAdmin))
      .filter((caseItem) => caseItem.nextVisit && caseItem.nextVisit >= todayISO())
      .sort((a, b) => a.nextVisit.localeCompare(b.nextVisit))[0]

    return {
      total: patientCases.length,
      active: active.length,
      urgent: urgent.length,
      overdue: overdue.length,
      nextVisit: nextVisit?.nextVisit || null,
    }
  }, [patientCases, member?.id, isAdmin])

  const handleDelete = async () => {
    if (!patient) return

    const confirmed = await confirm({
      title: `Delete ${patient.pid}?`,
      description: `This permanently deletes the patient file and ${pluralize(
        patientCases.length,
        'procedure',
      )}. This cannot be undone.`,
      confirmLabel: 'Delete patient',
      tone: 'danger',
    })
    if (!confirmed) return

    setDeleting(true)
    try {
      await deletePatient(
        patient.id,
        patientCases.map((caseItem) => caseItem.id),
      )
      toast.success('Patient file deleted.')
      navigate('/patients', { replace: true })
    } catch (error) {
      toast.error(firebaseErrorMessage(error))
      setDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="page-stack">
        <PageHeader
          back={{ to: '/patients', label: 'Patients' }}
          title="Patient file"
          description="Loading the patient record…"
        />
        <Skeleton className="skeleton--hero" />
        <div className="stats-grid">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="skeleton--stat" />
          ))}
        </div>
        <Skeleton className="skeleton--panel" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="page-stack">
        <PageHeader back={{ to: '/patients', label: 'Patients' }} title="Patient file" />
        <Card>
          <EmptyState
            icon={Users}
            title="Patient file not found"
            description="It may have been deleted, or you may not have access to it."
            action={
              <Button variant="primary" onClick={() => navigate('/patients')}>
                Back to patients
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="page-stack">
      <PageHeader
        back={{ to: '/patients', label: 'Patients' }}
        eyebrow="Patient file"
        title={patient.pid}
        description={
          [patient.age && `${patient.age} years`, patient.sex].filter(Boolean).join(' · ') ||
          'No age or sex recorded'
        }
        actions={
          <>
            <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>
              Edit patient
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setCaseModalOpen(true)}>
              Add procedure
            </Button>
          </>
        }
      />

      {patient.alerts ? (
        <div className="patient-alert" role="note">
          <span className="patient-alert__icon" aria-hidden="true">
            <AlertTriangle size={18} />
          </span>
          <div>
            <strong>Medical alert</strong>
            <p>{patient.alerts}</p>
          </div>
        </div>
      ) : null}

      <Card className="patient-hero">
        <div className="patient-hero__identity">
          <span className="patient-hero__icon" aria-hidden="true">
            <FolderOpen size={24} />
          </span>
          <div>
            <span className="patient-hero__label">Patient file</span>
            <h2>{patient.pid}</h2>
            <p>Created {formatDate(patient.created)}</p>
          </div>
        </div>

        <dl className="patient-hero__facts">
          <div>
            <dt>File no.</dt>
            <dd>{patient.pid}</dd>
          </div>
          <div>
            <dt>Age</dt>
            <dd>{patient.age || '—'}</dd>
          </div>
          <div>
            <dt>Sex</dt>
            <dd>{patient.sex || '—'}</dd>
          </div>
          <div>
            <dt>Procedures</dt>
            <dd>{stats.total}</dd>
          </div>
        </dl>
      </Card>

      <div className="stats-grid stats-grid--three">
        <StatCard
          label="Active procedures"
          value={stats.active}
          icon={ClipboardList}
          tone="accent"
        />
        <StatCard
          label="Urgent"
          value={stats.urgent}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          label="Next visit"
          value={stats.nextVisit ? formatDate(stats.nextVisit) : '—'}
          hint={stats.nextVisit ? describeRelativeDay(stats.nextVisit) : 'Not scheduled'}
          icon={CalendarClock}
          tone="blue"
        />
      </div>

      <Card className="list-card">
        <CardHeader
          title="Procedures"
          description="Every procedure recorded for this patient."
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => setCaseModalOpen(true)}
            >
              Add procedure
            </Button>
          }
        />
        {patientCases.length ? (
          <div className="case-list">
            {patientCases.map((caseItem) => (
              <CaseCard
                key={caseItem.id}
                caseItem={caseItem}
                patient={patient}
                membersById={membersById}
                readOnly={!canEditCase(caseItem, member?.id, isAdmin)}
                onOpen={setSelectedCase}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No procedures yet"
            description="Add the first procedure to start tracking this patient’s treatment."
            action={
              <Button variant="primary" icon={Plus} onClick={() => setCaseModalOpen(true)}>
                Add procedure
              </Button>
            }
          />
        )}
      </Card>

      {stats.overdue > 0 ? (
        <Card className="subtle-warning">
          <Badge tone="warning">
            {pluralize(stats.overdue, 'overdue follow-up')}
          </Badge>
          <p>Review the procedures above and update the next visit dates.</p>
        </Card>
      ) : null}

      {isAdmin ? (
        <Card className="danger-zone">
          <div>
            <h3>Delete patient file</h3>
            <p>
              Permanently remove this patient and all of their procedures. This
              cannot be undone.
            </p>
          </div>
          <Button
            variant="danger-ghost"
            icon={Trash2}
            onClick={handleDelete}
            loading={deleting}
          >
            Delete patient
          </Button>
        </Card>
      ) : null}

      <PatientModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        patient={patient}
      />
      <CaseModal
        open={caseModalOpen}
        onClose={() => setCaseModalOpen(false)}
        initialPatientId={patient.id}
      />
      <CaseModal
        open={Boolean(selectedCase)}
        onClose={() => setSelectedCase(null)}
        caseItem={selectedCase}
      />
    </div>
  )
}
