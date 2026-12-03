import { useMemo } from 'react'
import { formatNoteTime, parseDate } from '../../utils/date'
import { Avatar } from '../ui/Avatar'

export function NotesTimeline({ notes = [], membersById }) {
  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => {
      const aTime = parseDate(a?.at)?.getTime() || 0
      const bTime = parseDate(b?.at)?.getTime() || 0
      return bTime - aTime
    })
  }, [notes])

  if (!sortedNotes.length) {
    return <p className="notes-empty">No progress notes yet.</p>
  }

  return (
    <div className="notes-timeline">
      {sortedNotes.map((note, index) => {
        const author = membersById.get(note.by)
        return (
          <article className="note" key={`${note.at || 'note'}-${index}`}>
            <Avatar
              name={author?.name || author?.username || 'Team member'}
              size="xs"
            />
            <div className="note__content">
              <div className="note__meta">
                <strong>{author?.name || author?.username || 'Team member'}</strong>
                <span>{formatNoteTime(note.at)}</span>
              </div>
              <p className="note__text">{note.t}</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}
