<!-- F503 (PR-36, N120, CP-04, N123): put inside a long form. What he fills in is kept on his phone (kept-form.ts) a moment after he stops, and put
     back when he opens the form again. The page wraps its own send in send(): once MCSA has his words they are forgotten here. A tick that signs
     and the hidden fields are never kept. `data-kept` says whether the form and the phone agree (tests read it). ⟦COPY-UNREVIEWED⟧ -->
<script module lang="ts">
  import type { SubmitFunction } from '$app/forms';
  const SKIP = ['version', 'signed', 'do', 'sure'];
</script>
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { hisPhone } from '$lib/his-phone.js';
  import { keepForm, loadForm, type Fields } from '$lib/kept-form';

  let { form, version }: { form: string; version: number } = $props();
  let here = $state<HTMLElement>(), said = $state(''), old = $state<Fields | null>(null), agree = $state<'opening' | 'kept' | 'waiting'>('opening');
  let his = false, early = false, sending = false, turn = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const el = () => here?.closest('form') ?? null;
  const read = (f: HTMLFormElement): Fields => [...new FormData(f)].flatMap(([k, v]) => (typeof v === 'string' && !SKIP.includes(k) ? [[k, v] as [string, string]] : []));
  const same = (a: Fields, b: Fields) => JSON.stringify(a.map(([k, v]) => [k, v.replaceAll('\r\n', '\n')])) === JSON.stringify(b.map(([k, v]) => [k, v.replaceAll('\r\n', '\n')]));
  /** what he typed goes back where it was; a box he ticked off is off */
  function fill(f: HTMLFormElement, fields: Fields) {
    const left = new Map<string, string[]>(); for (const [k, v] of fields) left.set(k, [...(left.get(k) ?? []), v]);
    for (const c of f.elements) if ((c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement || c instanceof HTMLSelectElement) && c.name && !SKIP.includes(c.name)) {
      if (c instanceof HTMLInputElement && c.type === 'checkbox') c.checked = !!left.get(c.name)?.includes(c.value); else c.value = left.get(c.name)?.shift() ?? '';
    }
  }
  /** What he filled in before the page's own code was here: read now, because the code puts every field after this one back as the server sent it. */
  const first = (() => {
    const f = typeof document === 'undefined' ? null : document.querySelector(`[data-form="${form}"]`)?.closest('form');
    const his = (c: Element) => c instanceof HTMLSelectElement ? [...c.options].some((opt, i) => opt.selected !== opt.defaultSelected && (opt.defaultSelected || i > 0)) : c instanceof HTMLInputElement && c.type === 'checkbox' ? c.checked !== c.defaultChecked : (c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement) && c.value !== c.defaultValue;
    return f && [...f.elements].some(his) ? read(f) : null;
  })();
  async function keepNow() {
    clearTimeout(timer); const f = el(); if (!f || !his || sending || agree !== 'waiting' || old) return;
    const now = turn; await keepForm(form, version, read(f)).then(() => { if (now === turn) agree = 'kept'; }, () => {}); // F520: he may have written on meanwhile. Storage refused: the form still has his words
  }
  const typed = () => { early = true; turn++; if (!his || old) return; agree = 'waiting'; clearTimeout(timer); timer = setTimeout(() => void keepNow(), 300); };
  async function use(yes: boolean) {
    const f = el(), words = old; old = null; agree = 'waiting'; if (yes && f && words) fill(f, words);
    said = yes ? 'Your words are back in the form. They are not saved at MCSA yet.' : 'Deleted from this phone.';
    if (yes) typed(); else { await keepForm(form, version, null).catch(() => {}); if (early) typed(); else agree = 'kept'; }
    await tick(); here?.focus();
  }
  /** wraps the page's send: nothing can be typed while it is on its way, and only MCSA's yes (it moves him on) forgets the words here */
  export const send: SubmitFunction = async ({ formElement, submitter }) => {
    await keepNow(); sending = true; formElement.inert = true;
    return async ({ result, update }) => {
      formElement.inert = false;
      if (result.type === 'redirect') { for (const c of formElement.querySelectorAll<HTMLInputElement>('[name="signed"]')) c.checked = false; clearTimeout(timer); said = ''; old = null; agree = 'kept'; if (his) await keepForm(form, version, null).catch(() => {}); }
      await update({ reset: false }); sending = false; if (result.type !== 'redirect') submitter?.focus();
    };
  };
  onMount(() => {
    const f = el(); if (f && first) { fill(f, first); early = true; }
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); }; let left = false;
    void (async () => {
      const yes = await hisPhone(), d = yes ? await loadForm(form).catch(() => null) : null; if (left || !f) return; his = yes;
      if (d && same(d.fields, read(f))) await keepForm(form, version, null).catch(() => {}); // MCSA has them: the answer was lost
      else if (d && (d.version !== version || early)) old = d.fields;
      else if (d) { fill(f, d.fields); said = 'Your unfinished words were still on this phone. They are not saved at MCSA yet.'; }
      agree = 'kept'; if (early && !old) typed();
    })();
    f?.addEventListener('input', typed); document.addEventListener('visibilitychange', away);
    return () => { left = true; void keepNow(); f?.removeEventListener('input', typed); document.removeEventListener('visibilitychange', away); };
  });
</script>

<div data-kept={agree} data-form={form}>
  <p role="status" tabindex="-1" bind:this={here}>{said}</p>
  {#if old}<div class="box"><p>There are other words of yours on this phone, from an earlier visit.</p>
    <button type="button" class="ghost" onclick={() => void use(true)}>Put them in the form</button> <button type="button" class="ghost" onclick={() => void use(false)}>Delete them</button></div>{/if}
</div>

<style>p { margin: 0; } p:empty { display: none; } p:focus { outline: none; } button { margin-top: 10px; }</style>
