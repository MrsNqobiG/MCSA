// What the app does only when a man presses for it, kept out of the first load (F39). Each says how it ended; the app shows it.

/** One paper of a professional who applies. '' when it is attached, 'notice_first' when he must read his notice first, else what to tell him. */
export async function attachPaper(kind: string, file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) return 'That file is over 5 MB. A smaller scan or photo works.';
  const fd = new FormData();
  fd.append('kind', kind); fd.append('file', file, file.name);
  const res = await fetch('/api/expert/credentials', { method: 'POST', body: fd, signal: AbortSignal.timeout(30_000) });
  const r = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
  return r?.ok ? '' : r?.reason === 'notice_first' ? r.reason : r?.reason === 'bad_type' ? 'Use a PDF, JPG or PNG.' : r?.reason === 'bad_size' ? 'That file is over 5 MB.' : 'Could not attach that file. Try again.';
}

type Session = { memberHandle: string; status: string; startsAt: string | null };
/** A professional opens his next session: its conversation, the man he can't write to yet, or none. */
export async function nextSession(api: (path: string) => Promise<{ ok?: boolean; bookings?: Session[]; threads?: { id: string; handle: string }[] } | null>): Promise<{ thread: string } | { notYet: string } | null> {
  const r = await api('/api/expert/bookings'), list = r?.ok ? r.bookings ?? [] : [], at = (b: Session) => Date.parse(b.startsAt ?? '');
  const next = list.filter((b) => b.status === 'confirmed' && at(b) > Date.now() - 3600_000).sort((a, b) => at(a) - at(b))[0] ?? list[0];
  if (!next) return null;
  const box = await api('/api/dm?pages=100');
  const thread = (box?.ok ? box.threads ?? [] : []).find((t) => t.handle.toLowerCase() === next.memberHandle.toLowerCase());
  return thread ? { thread: thread.id } : { notYet: next.memberHandle };
}
