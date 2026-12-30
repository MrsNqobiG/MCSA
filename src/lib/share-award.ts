/** Only his tap shares an award, and only its name: never the crew, whose name can say what it is about. Returns what to tell him. */
export async function shareAward(name: string, from = 'My crew'): Promise<string> {
  const text = `${from} gave me this: "${name}". Men's Conference SA`;
  try {
    if (navigator.share) { await navigator.share({ text }); return ''; }
    await navigator.clipboard.writeText(text);
    return 'Copied. Paste it where you want it.';
  } catch (e) { return (e as Error)?.name === 'AbortError' ? '' : "Your phone didn't let us share it."; }
}
