import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { NotebookPen, Pin, Plus, Search, X } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'
import { useStore } from '../../store/useStore'
import { dateOfTimestamp, formatDateShort } from '../../lib/dates'
import type { Note } from '../../types'
import { createNoteAndOpen } from './actions'
import { NoteEditor } from './NoteEditor'

const isEmptyNote = (n: Note) => !n.title.trim() && !n.body.trim() && n.tags.length === 0

function preview(body: string): string {
  const text = body.replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, 120) : 'No additional text'
}

export function NotesPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const notes = useStore((s) => s.data.notes)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)

  // Notes you open and leave empty are removed, so "New note" never litters the list.
  const lastId = useRef<string | null>(null)
  useEffect(() => {
    const prev = lastId.current
    if (prev && prev !== (id ?? null)) {
      const n = useStore.getState().data.notes.find((x) => x.id === prev)
      if (n && isEmptyNote(n)) useStore.getState().deleteNote(prev)
    }
    lastId.current = id ?? null
  }, [id])
  useEffect(() => {
    useStore
      .getState()
      .data.notes.filter((n) => isEmptyNote(n) && n.id !== id)
      .forEach((n) => useStore.getState().deleteNote(n.id))
    // Only on first load of this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const open = id ? notes.find((n) => n.id === id) : undefined
  useEffect(() => {
    // A link to a note that no longer exists goes back to the list instead of an empty editor.
    if (id && !open) navigate('/notes', { replace: true })
  }, [id, open, navigate])

  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    notes.forEach((n) => n.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [notes])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes
      .filter((n) => !isEmptyNote(n) || n.id === id)
      .filter((n) => !tag || n.tags.includes(tag))
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.tags.some((t) => t.includes(q.replace(/^#/, ''))))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
  }, [notes, query, tag, id])

  const newNote = () => createNoteAndOpen(navigate, tag ? [tag] : [])
  const hasNotes = notes.some((n) => !isEmptyNote(n)) || !!open

  return (
    <div>
      <div className={id ? 'hidden md:block' : ''}>
        <PageHeader
          title="Notes"
          subtitle={hasNotes ? `${notes.filter((n) => !isEmptyNote(n)).length} notes` : 'Capture anything'}
          action={
            <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={newNote}>
              New note
            </Button>
          }
        />
      </div>

      <div className="md:grid md:grid-cols-[320px_minmax(0,1fr)] md:items-start md:gap-5">
        {/* List */}
        <div className={id ? 'hidden md:block' : ''}>
          <div className="relative mb-3">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              aria-label="Search notes"
              className="field pl-10 pr-10"
              placeholder="Search notes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <IconButton label="Clear search" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2" onClick={() => setQuery('')}>
                <X size={16} aria-hidden />
              </IconButton>
            )}
          </div>

          {allTags.length > 0 && (
            <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by tag">
              {allTags.map(([t, n]) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? null : t)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[13px] font-medium transition ${
                    tag === t ? 'border-transparent bg-accent text-[#0E1A13]' : 'border-line bg-card text-muted hover:text-ink'
                  }`}
                >
                  #{t}
                  <span className={`tnum text-[11px] ${tag === t ? 'text-[#0E1A13]/70' : 'text-muted'}`}>{n}</span>
                </button>
              ))}
            </div>
          )}

          {visible.length === 0 ? (
            <Card>
              {query || tag ? (
                <EmptyState
                  icon={<Search size={20} aria-hidden />}
                  title="No notes match"
                  message="Try another search or clear the tag filter."
                  action={
                    <Button
                      size="sm"
                      onClick={() => {
                        setQuery('')
                        setTag(null)
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<NotebookPen size={20} aria-hidden />}
                  title="No notes yet"
                  message="Ideas, lists, meeting notes. Start typing and it saves itself."
                  action={
                    <Button variant="primary" icon={<Plus size={18} aria-hidden />} onClick={newNote}>
                      New note
                    </Button>
                  }
                />
              )}
            </Card>
          ) : (
            <ul className="space-y-2">
              {visible.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/notes/${n.id}`)}
                    aria-current={n.id === id ? 'true' : undefined}
                    className={`block w-full rounded-card border p-3.5 text-left transition-colors ${
                      n.id === id ? 'border-accent/50 bg-elevated' : 'border-line bg-card hover:border-line-strong'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 text-[15px] font-semibold">{n.title.trim() || 'Untitled note'}</span>
                      {n.pinned && <Pin size={14} className="mt-1 shrink-0 text-gold" aria-label="Pinned" />}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">{preview(n.body)}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span>{formatDateShort(dateOfTimestamp(n.updatedAt))}</span>
                      {n.tags.slice(0, 3).map((t) => (
                        <span key={t} className="rounded-full bg-elevated px-2 py-0.5">
                          #{t}
                        </span>
                      ))}
                      {n.tags.length > 3 && <span>+{n.tags.length - 3}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Editor */}
        <div className={id ? '' : 'hidden md:block'}>
          {open ? (
            <NoteEditor key={open.id} note={open} onClose={() => navigate('/notes')} />
          ) : (
            <Card className="hidden md:block">
              <EmptyState icon={<NotebookPen size={20} aria-hidden />} title="Select a note" message="Pick a note from the list, or create a new one." />
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
