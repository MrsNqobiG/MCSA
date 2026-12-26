<!-- semgrep --test fixture for mcsa-no-raw-html-svelte (never built: lives outside src/) -->
<script>let body = '';</script>
<!-- ruleid: mcsa-no-raw-html-svelte -->
<p>{@html body}</p>
<!-- ok: mcsa-no-raw-html-svelte -->
<p>{body}</p>
<!-- L903d (gate): Svelte allows whitespace, a newline too, after the brace -->
<!-- ruleid: mcsa-no-raw-html-svelte -->
<p>{ @html body}</p>
<!-- ruleid: mcsa-no-raw-html-svelte -->
<p>{
@html body}</p>
