import type { NavigateFunction } from 'react-router-dom'
import { useStore } from '../../store/useStore'

/** Create an empty note and open it in the editor straight away. */
export function createNoteAndOpen(navigate: NavigateFunction, tags: string[] = []) {
  const note = useStore.getState().addNote({ tags })
  navigate(`/notes/${note.id}`)
  return note
}
