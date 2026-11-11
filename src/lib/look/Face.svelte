<!-- R2: a mood face. Each of the five has its own mouth shape, and the word is always beside it (or given to the
     control around it): colour never carries the meaning alone (CLAUDE.md §9; operator 31 Oct, D-38). -->
<script>
  /** @type {{ id: string, color: string, big?: boolean }} */
  let { id, color, big = false } = $props();
  const SHAPES = ['heavy', 'low', 'okay', 'good', 'strong'];
</script>

<span class="lk-face {SHAPES.includes(id) ? id : 'okay'}" class:big style:background={color} aria-hidden="true"><i></i></span>
