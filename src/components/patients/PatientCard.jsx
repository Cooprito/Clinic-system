import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronRight, FolderOpen } from 'lucide-react'
import { pluralize } from '../../utils/format'
import { Badge } from '../ui/Badge'

export function PatientCard({ patient, caseCount = 0, activeCount = 0 }) {
  return (
    <Link to={`/patients/${patient.id}`} className="patient-card">
      <span className="patient-card__icon" aria-hidden="true">
        <FolderOpen size={20} />
      </span>

      <span className="patient-card__main">
        <span className="patient-card__top">
          <strong className="patient-card__pid">{patient.pid}</strong>
          {patient.alerts ? (
            <Badge tone="danger" title={patient.alerts}>
              <AlertTriangle size={12} aria-hidden="true" />
              Alert
            </Badge>
          ) : null}
        </span>
        <span className="patient-card__meta">
          {[patient.age && `${patient.age} years`, patient.sex].filter(Boolean).join(' · ') ||
            'No age or sex recorded'}
          <span className="patient-card__divider" aria-hidden="true">
            ·
          </span>
          {pluralize(caseCount, 'procedure')}
        </span>
      </span>

      <span className="patient-card__side">
        {activeCount > 0 ? <Badge tone="info">{activeCount} active</Badge> : null}
        <span className="patient-card__chevron" aria-hidden="true">
          <ChevronRight size={18} />
        </span>
      </span>
    </Link>
  )
}
