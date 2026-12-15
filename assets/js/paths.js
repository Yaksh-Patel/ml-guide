/* paths.js — the active reading path (wave 4, critique H1). Shared contract:
   the home Paths panel sets it, the Continue tile and the end-of-topic button read it.

   localStorage 'ml-guide-path' holds one PATHS id, or nothing (= follow the book order).
   Unknown ids are treated as nothing, so renaming a path can never break a reader.

   getActivePath()          -> the PATHS entry, or null
   setActivePath(id|null)   store / clear it; fires 'ml-path-change' on window
   pathStep(topicId)        -> { path, index, of, nextId } when topicId is on the active path,
                               else null. nextId is the next topic on the path (null at its end).
   firstUnreadOnPath(prog)  -> the first id on the active path not marked read in prog, or null
                               (no active path, or the path is finished)                       */
import { PATHS } from './topics.js';

export const PATH_KEY = 'ml-guide-path';

export function getActivePath() {
  let id = null;
  try { id = localStorage.getItem(PATH_KEY); } catch {}
  return PATHS.find(p => p.id === id) || null;
}

export function setActivePath(id) {
  try {
    if (id && PATHS.some(p => p.id === id)) localStorage.setItem(PATH_KEY, id);
    else localStorage.removeItem(PATH_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent('ml-path-change', { detail: { id: getActivePath()?.id || null } }));
}

export function pathStep(topicId) {
  const path = getActivePath();
  if (!path) return null;
  const index = path.topics.indexOf(topicId);
  if (index < 0) return null;
  return { path, index, of: path.topics.length, nextId: path.topics[index + 1] || null };
}

export function firstUnreadOnPath(prog) {
  const path = getActivePath();
  if (!path) return null;
  return path.topics.find(id => !prog[id]) || null;
}
