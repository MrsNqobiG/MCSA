/** L1019: Home's photo and the app's ~37 code files were asked for with the same priority, so a 4 kB photo waited behind
 *  all of them and now and then missed the first drawing of the page. On Home, and only there, the code files now give way
 *  to what he sees. The same files are still fetched at once; nothing is added, dropped or put off until later.
 *  The help screens (/help, ?screen=crisis and the others) have no photo to wait for and are left as they are. */
export function photoFirst(url: URL): boolean {
  return url.pathname === '/' && (url.searchParams.get('screen') ?? 'home') === 'home';
}
/** Only our own link tags: text a man wrote has its `<` escaped, so it can never match. */
export function codeGivesWay(html: string): string {
  return html.replace(/<link href="[^"<>]*" rel="modulepreload">/g, (l) => l.slice(0, -1) + ' fetchpriority="low">');
}
