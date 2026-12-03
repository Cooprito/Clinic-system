import { PRIORITY_TONES, STATUS_TONES } from '../../constants'
import { Badge } from '../ui/Badge'

export function CaseStatusBadge({ status }) {
  return (
    <Badge tone={STATUS_TONES[status] || 'neutral'} dot>
      {status || 'Planned'}
    </Badge>
  )
}

export function CasePriorityBadge({ priority }) {
  return (
    <Badge tone={PRIORITY_TONES[priority] || 'neutral'}>
      {priority || 'Routine'}
    </Badge>
  )
}
