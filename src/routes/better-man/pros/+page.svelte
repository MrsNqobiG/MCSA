<!-- BM-40 · Better Man: Pros [D] (Screens List §3; Δ180). Rebuilt on review from Gemini batch 14, 19 Dec 2026, to the
     decided layout: one plain line on why men see a pro → Find a pro → Ask an expert a question → Book a session → My pros
     and bookings. Help, Better Man and Tools open the same directory and booking (Δ180); crisis help stays first and alone in
     Help. Removed on review: a list of demo professionals with invented time slots and a "free to you (sponsor pool)"
     claim nobody has confirmed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Pros · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="pros" data-screen-code="BM-40">
  <h1>Pros</h1>
  <p class="lede">Seeing a professional is part of growing, not only for a bad day.</p>
  <div class="acts">
    <a class="lk-btn wide" href="/?screen=experts">Find a pro</a>
    <a class="lk-btn ghost wide" href="/ask-expert">Ask a professional a question</a>
    <a class="lk-btn ghost wide" href="/?screen=book">Book a session</a>
    <a class="lk-btn ghost wide" href="/bookings">My bookings</a>
  </div>
  <p class="links"><a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .pros { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
