import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Plus, SearchX } from 'lucide-react'
import { CASE_STATUSES } from '../constants'
import { useAuth } from '../hooks/useAuth'
import { useClinicData } from '../hooks/useClinicData'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  caseMatchesSearch,
  canEditCase,
  isActiveCase,
  isOverdueCase,
  sortCasesByAttention,
} from '../utils/cases'
import { pluralize } from '../utils/format'
import { cn } from '../utils/cn'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Field'
import { Skeleton } from '../components/ui/Skeleton'
import { CaseCard } from '../components/cases/CaseCard'
import { CaseModal } from '../components/cases/CaseModal'

const QUICK_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'mine', label: 'Mine' },
]

export function CasesPage() {
  useDocumentTitle('Cases')

  const { member, isAdmin } = useAuth()
  const { cases, membersById, patientsById, isLoading } = useClinicData()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [newCaseOpen, setNewCaseOpen] = useState(false)
  const [selectedCase, setSelectedCase] = useState(null)
  const debouncedSearch = useDebounce(search, 200)

  const rawQuick = searchParams.get('quick')
  const quick = QUICK_FILTERS.some((option) => option.value === rawQuick)
    ? rawQuick
    : 'all'

  const quickCounts = useMemo(() => {
    return {
      all: cases.length,
      urgent: cases.filter((caseItem) => isActiveCase(caseItem) && caseItem.priority === 'Urgent').length,
      overdue: cases.filter(isOverdueCase).length,
      mine: cases.filter(
        (caseItem) =>
          caseItem.assignee === member?.id || caseItem.by === member?.id,
      ).length,
    }
  }, [cases, member?.id])

  const filtered = useMemo(() => {
    let list = [...cases]

    if (quick === 'urgent') {
      list = list.filter(
        (caseItem) => isActiveCase(caseItem) && caseItem.priority === 'Urgent',
      )
    } else if (quick === 'overdue') {
      list = list.filter(isOverdueCase)
    } else if (quick === 'mine') {
      list = list.filter(
        (caseItem) =>
          caseItem.assignee === member?.id || caseItem.by === member?.id,
      )
    }

    if (status !== 'all') {
      list = list.filter((caseItem) => caseItem.status === status)
    }

    list = list.filter((caseItem) =>
      caseMatchesSearch(
        caseItem,
        patientsById.get(caseItem.patientId),
        debouncedSearch,
      ),
    )

    return list.sort(sortCasesByAttention)
  }, [cases, quick, status, debouncedSearch, member?.id, patientsById])

  const setQuick = (value) => {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('quick')
    else next.set('quick', value)
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    setSearchParams({}, { replace: true })
  }

  const hasFilters = Boolean(search) || status !== 'all' || quick !== 'all'

  return (
    <div className="page-stack">
      <PageHeader
        title="Cases"
        description="Every procedure you have access to, newest attention first."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setNewCaseOpen(true)}>
            New procedure
          </Button>
        }
      />

      <Card className="filter-card">
        <div className="cases-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search patient, tooth, diagnosis, plan…"
            ariaLabel="Search cases"
          />

          <div className="segmented" role="group" aria-label="Quick case filters">
            {QUICK_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  'segmented__item',
                  quick === option.value && 'segmented__item--active',
                )}
                onClick={() => setQuick(option.value)}
                aria-pressed={quick === option.value}
              >
                {option.label}
                <span>{quickCounts[option.value]}</span>
              </button>
            ))}
          </div>

          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
            className="toolbar-select"
          >
            <option value="all">All statuses</option>
            {CASE_STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </Select>
        </div>

        <div className="filter-summary">
          <Badge tone="neutral">
            {isLoading ? 'Loading…' : pluralize(filtered.length, 'case')}
          </Badge>
          {hasFilters ? (
            <button type="button" className="link-button" onClick={clearFilters}>
              Clear filters
            </button>
          ) : null}
        </div>
      </Card>

      {isLoading ? (
        <Card className="list-card">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="skeleton--row" />
          ))}
        </Card>
      ) : filtered.length ? (
        <div className="case-list">
          {filtered.map((caseItem) => (
            <CaseCard
              key={caseItem.id}
              caseItem={caseItem}
              patient={patientsById.get(caseItem.patientId)}
              membersById={membersById}
              readOnly={!canEditCase(caseItem, member?.id, isAdmin)}
              onOpen={setSelectedCase}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={hasFilters ? SearchX : ClipboardList}
            title={hasFilters ? 'No cases match these filters' : 'No procedures yet'}
            description={
              hasFilters
                ? 'Try a different search, status or quick filter.'
                : 'Open a patient file or add a procedure to get started.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button variant="primary" icon={Plus} onClick={() => setNewCaseOpen(true)}>
                  New procedure
                </Button>
              )
            }
          />
        </Card>
      )}

      <CaseModal open={newCaseOpen} onClose={() => setNewCaseOpen(false)} />
      <CaseModal
        open={Boolean(selectedCase)}
        onClose={() => setSelectedCase(null)}
        caseItem={selectedCase}
      />
    </div>
  )
}
