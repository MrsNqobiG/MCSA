// What the app does only when a man presses for it, kept out of the first load (F39). Each says how it ended; the app shows it.

/** His data as a file. '' when it is saved, else what to tell him.
 *  L77: fetch the file, then save it from memory. Probed 2 Oct on Chromium and WebKit: this downloads in both.
 *  Navigating to the URL (Content-Disposition alone) did not download in Linux WebKit (CI run 36980020815),
 *  and a link with the download attribute did nothing in WebKit. Same explicit timeout as every call (§4). */
export async function saveMyData(): Promise<string> {
  const res = await fetch('/api/me/export', { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) return res.status === 429 ? 'You asked a few times already. Try again in an hour.' : 'That did not work. Try again.';
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'mcsa-my-data.json';
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000); // his data leaves memory once saved
  return '';
}

/** One paper of a professional who applies. '' when it is attached, else what to tell him. */
export async function attachPaper(kind: string, file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) return 'That file is over 5 MB. A smaller scan or photo works.';
  const fd = new FormData();
  fd.append('kind', kind); fd.append('file', file, file.name);
  const res = await fetch('/api/expert/credentials', { method: 'POST', body: fd, signal: AbortSignal.timeout(30_000) });
  const r = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
  return r?.ok ? '' : r?.reason === 'bad_type' ? 'Use a PDF, JPG or PNG.' : r?.reason === 'bad_size' ? 'That file is over 5 MB.' : 'Could not attach that file. Try again.';
}

type Session = { memberHandle: string; status: string; startsAt: string | null };
/** A professional opens his next session: its conversation, the man he can't write to yet, or none. */
export async function nextSession(api: (path: string) => Promise<{ ok?: boolean; bookings?: Session[]; threads?: { id: string; handle: string }[] } | null>): Promise<{ thread: string } | { notYet: string } | null> {
  const r = await api('/api/expert/bookings'), list = r?.ok ? r.bookings ?? [] : [], at = (b: Session) => Date.parse(b.startsAt ?? '');
  const next = list.filter((b) => b.status === 'confirmed' && at(b) > Date.now() - 3600_000).sort((a, b) => at(a) - at(b))[0] ?? list[0];
  if (!next) return null;
  const box = await api('/api/dm');
  const thread = (box?.ok ? box.threads ?? [] : []).find((t) => t.handle.toLowerCase() === next.memberHandle.toLowerCase());
  return thread ? { thread: thread.id } : { notYet: next.memberHandle };
}
