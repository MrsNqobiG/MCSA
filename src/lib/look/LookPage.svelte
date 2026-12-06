<!-- U2 (UI/UX audit 6 Dec): the shell that gives a native page the website look (theme, faces, controls). Put the page's
     HelpLink BEFORE it, never inside: help stays plain (LOCKED). -->
<script>
  import '$lib/look/look.css';
  let { children } = $props();
</script>

<div class="phone lk lk-page">{@render children()}</div>
