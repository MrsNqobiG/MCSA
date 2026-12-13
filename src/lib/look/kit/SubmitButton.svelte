<!-- K1 (7 Nov "details that leave no doubt"): the button's words say where the action is: its name, then "Sending…",
     then "Sent" or the failure. Never a spinner alone. Disabled only while waiting, so a double tap can't send twice. -->
<script>
  /** @type {{ label: string, waiting?: string, done?: string, state?: 'idle' | 'waiting' | 'done', wide?: boolean }} */
  let { label, waiting = 'Sending…', done = 'Sent', state = 'idle', wide = true } = $props();
</script>

<button type="submit" class="lk-btn" class:wide data-state={state} disabled={state === 'waiting'} aria-busy={state === 'waiting'}>
  {state === 'waiting' ? waiting : state === 'done' ? done : label}
</button>
