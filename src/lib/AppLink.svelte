<!-- J5: the way back from a staff page to the app. Settings holds "Your places", so a staff member is one tap from his
     other desks. A plain link: it grants nothing (the app and every page check the session themselves). -->
<p class="app-link"><a href="/?screen=settings" data-sveltekit-reload data-app-link>Back to the app</a></p>

<style>
  .app-link { margin: 24px 0 8px; }
  .app-link a { display: inline-block; min-height: 48px; padding: 12px 0; }
</style>
