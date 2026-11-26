import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, Pin, PinOff, Trash2, X } from 'lucide-react'
import { IconButton } from '../../components/ui/Button'
import { SaveStatus } from '../../components/layout/Brand'
import { useStore } from '../../store/useStore'
import { ui } from '../../store/useUI'
import { normalizeTag } from '../../lib/format'
import type { Note } from '../../types'

const MAX_TAGS = 20

/**
 * Writes are kept in local state while you type and saved to your data about half a second after you stop
 * (and immediately when you leave the note), so typing never fights with re-renders.
 */
export function NoteEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  const [tags, setTags] = useState(note.tags)
  const [tagText, setTagText] = useState('')
  const [unsaved, setUnsaved] = useState(false)

  const draft = useRef({ title, body, tags })
  draft.current = { title, body, tags }
  const pending = useRef(false)
  const timer = useRef<number | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  // Select the stable array and derive from it. A selector that builds a new array each call makes the store loop forever.
  const allNotes = useStore((s) => s.data.notes)
  const knownTags = useMemo(() => allNotes.flatMap((n) => n.tags), [allNotes])

  const commit = useCallback(() => {
    if (timer.current) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    if (!pending.current) return
    pending.current = false
    useStore.getState().updateNote(note.id, draft.current)
    setUnsaved(false)
  }, [note.id])

  const touch = () => {
    pending.current = true
    setUnsaved(true)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(commit, 450)
  }

  // Save anything still pending when the note is closed or the tab is hidden.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && commit()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', commit)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', commit)
      commit()
    }
  }, [commit])

  // The text area grows with its content, so the page (not a tiny box) scrolls.
  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 280)}px`
  }, [body])

  // A brand-new note starts with the cursor in the title.
  useEffect(() => {
    if (!note.title && !note.body) document.getElementById('note-title')?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addTag = (raw: string) => {
    const t = normalizeTag(raw)
    if (!t) return
    if (tags.includes(t)) {
      setTagText('')
      return
    }
    if (tags.length >= MAX_TAGS) {
      ui.toast(`A note can have up to ${MAX_TAGS} tags.`, { tone: 'info' })
      return
    }
    const next = [...tags, t]
    setTags(next)
    draft.current = { ...draft.current, tags: next }
    setTagText('')
    pending.current = true
    commit()
  }
  const removeTag = (t: string) => {
    const next = tags.filter((x) => x !== t)
    setTags(next)
    draft.current = { ...draft.current, tags: next }
    pending.current = true
    commit()
  }
  const onTagKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(tagText)
    } else if (e.key === 'Backspace' && !tagText && tags.length) {
      removeTag(tags[tags.length - 1])
    }
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0
  const suggestions = [...new Set(knownTags)].filter((t) => !tags.includes(t))

  return (
    <article className="surface p-4 sm:p-6" aria-label="Note editor">
      <div className="mb-3 flex items-center justify-between gap-2">
        <IconButton label="Back to notes" className="-ml-2 md:hidden" onClick={() => { commit(); onClose() }}>
          <ArrowLeft size={20} aria-hidden />
        </IconButton>
        <p className="min-w-0 flex-1 truncate text-xs text-muted md:flex-none">
          {unsaved ? 'Saving…' : <SaveStatus className="inline" />}
        </p>
        <div className="flex items-center gap-1">
          <IconButton
            label={note.pinned ? 'Unpin note' : 'Pin note'}
            active={note.pinned}
            onClick={() => useStore.getState().updateNote(note.id, { pinned: !note.pinned })}
          >
            {note.pinned ? <PinOff size={18} aria-hidden /> : <Pin size={18} aria-hidden />}
          </IconButton>
          <IconButton
            label="Delete note"
            onClick={() =>
              ui.confirm({
                title: 'Delete this note?',
                message: 'The note is removed from this device and cannot be recovered.',
                confirmLabel: 'Delete note',
                tone: 'danger',
                onConfirm: () => {
                  pending.current = false
                  if (timer.current) window.clearTimeout(timer.current)
                  useStore.getState().deleteNote(note.id)
                  onClose()
                  ui.toast('Note deleted', { tone: 'success' })
                },
              })
            }
          >
            <Trash2 size={18} aria-hidden />
          </IconButton>
        </div>
      </div>

      <input
        id="note-title"
        aria-label="Note title"
        value={title}
        maxLength={200}
        placeholder="Title"
        autoComplete="off"
        onChange={(e) => {
          setTitle(e.target.value)
          touch()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            bodyRef.current?.focus()
          }
        }}
        className="w-full bg-transparent text-[24px] font-semibold leading-tight tracking-tight text-ink placeholder:text-muted/60 focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-elevated py-1 pl-2.5 pr-1 text-[13px] text-ink">
            #{t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => removeTag(t)} className="grid h-5 w-5 place-items-center rounded-full text-muted hover:bg-card hover:text-ink">
              <X size={12} aria-hidden />
            </button>
          </span>
        ))}
        <input
          aria-label="Add a tag"
          list="note-tag-suggestions"
          value={tagText}
          maxLength={24}
          placeholder={tags.length ? 'Add tag' : 'Add tags'}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setTagText(e.target.value)}
          onKeyDown={onTagKey}
          onBlur={() => addTag(tagText)}
          className="h-8 min-w-[6rem] flex-1 bg-transparent px-1 text-[13px] text-ink placeholder:text-muted/70 focus:outline-none"
        />
        <datalist id="note-tag-suggestions">
          {suggestions.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>

      <textarea
        ref={bodyRef}
        aria-label="Note text"
        value={body}
        maxLength={50000}
        placeholder="Start writing…"
        onChange={(e) => {
          setBody(e.target.value)
          touch()
        }}
        className="mt-4 block w-full resize-none bg-transparent text-[16px] leading-[1.7] text-ink placeholder:text-muted/60 focus:outline-none"
      />

      <p className="tnum mt-4 border-t border-line pt-3 text-xs text-muted">
        {words} {words === 1 ? 'word' : 'words'}
      </p>
    </article>
  )
}
