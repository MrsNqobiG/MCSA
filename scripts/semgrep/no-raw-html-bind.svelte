<!-- semgrep --test fixture for mcsa-no-raw-html-svelte-bind (never built: lives outside src/) -->
<script>let body = '';</script>
<!-- ruleid: mcsa-no-raw-html-svelte-bind -->
<div contenteditable="true" bind:innerHTML={body}></div>
<!-- ok: mcsa-no-raw-html-svelte-bind -->
<div contenteditable="true" bind:textContent={body}></div>
