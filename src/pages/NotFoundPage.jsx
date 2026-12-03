import { Link } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

export function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <Card className="not-found-card">
      <EmptyState
        icon={Search}
        title="This page does not exist"
        description="The link may be out of date, or the page has moved."
        action={
          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Back to dashboard</span>
          </Link>
        }
      />
    </Card>
  )
}
