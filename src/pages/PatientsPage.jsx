import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { useClinicData } from '../hooks/useClinicData'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { Skeleton } from '../components/ui/Skeleton'
import { Badge } from '../components/ui/Badge'
import { PatientCard } from '../components/patients/PatientCard'
import { PatientModal } from '../components/patients/PatientModal'
import { isActiveCase } from '../utils/cases'
import { pluralize } from '../utils/format'

export function PatientsPage() {
  useDocumentTitle('Patients')

  const navigate = useNavigate()
  const { patientsSorted, cases, isLoading } = useClinicData()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const debouncedSearch = useDebounce(search, 200)

  const counts = useMemo(() => {
    const map = new Map()
    cases.forEach((caseItem) => {
      const entry = map.get(caseItem.patientId) || { total: 0, active: 0 }
      entry.total += 1
      if (isActiveCase(caseItem)) entry.active += 1
      map.set(caseItem.patientId, entry)
    })
    return map
  }, [cases])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    if (!term) return patientsSorted

    return patientsSorted.filter((patient) => {
      return (
        String(patient.pid ?? '').toLowerCase().includes(term) ||
        String(patient.alerts ?? '').toLowerCase().includes(term)
      )
    })
  }, [patientsSorted, debouncedSearch])

  return (
    <div className="page-stack">
      <PageHeader
        title="Patients"
        description="Find a file by number or initials, then open its procedures."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setModalOpen(true)}>
            New patient
          </Button>
        }
      />

      <Card className="filter-card">
        <div className="filter-bar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search file number, initials or alerts…"
            ariaLabel="Search patients"
          />
          <Badge tone="neutral">
            {isLoading ? 'Loading…' : pluralize(filtered.length, 'patient')}
          </Badge>
        </div>
      </Card>

      {isLoading ? (
        <Card className="list-card">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="skeleton--row" />
          ))}
        </Card>
      ) : filtered.length ? (
        <div className="patient-list">
          {filtered.map((patient) => {
            const count = counts.get(patient.id) || { total: 0, active: 0 }
            return (
              <PatientCard
                key={patient.id}
                patient={patient}
                caseCount={count.total}
                activeCount={count.active}
              />
            )
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Users}
            title={search ? 'No matching patient files' : 'No patient files yet'}
            description={
              search
                ? 'Try another file number or initials.'
                : 'Create the first patient file to start tracking procedures.'
            }
            action={
              search ? (
                <Button variant="secondary" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              ) : (
                <Button variant="primary" icon={Plus} onClick={() => setModalOpen(true)}>
                  New patient
                </Button>
              )
            }
          />
        </Card>
      )}

      <PatientModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(patientId) => navigate(`/patients/${patientId}`)}
      />
    </div>
  )
}
