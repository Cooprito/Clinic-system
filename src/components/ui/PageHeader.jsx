import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { cn } from '../../utils/cn'

export function PageHeader({ title, description, actions, back, eyebrow, className }) {
  return (
    <div className={cn('page-header', className)}>
      <div className="page-header__main">
        {back ? (
          <Link to={back.to} className="page-header__back">
            <ArrowLeft size={15} aria-hidden="true" />
            {back.label || 'Back'}
          </Link>
        ) : null}
        {eyebrow ? <p className="page-header__eyebrow">{eyebrow}</p> : null}
        <h1 className="page-header__title">{title}</h1>
        {description ? <p className="page-header__description">{description}</p> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </div>
  )
}
