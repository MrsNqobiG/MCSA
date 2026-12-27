// tools/vite/saved-files.mjs: build-relative scripts and styles the service worker saves
declare module 'virtual:saved-files' {
  const files: string[];
  export default files;
  /** G63: the ones Home needs, with what it loads later */
  export const first: string[];
}
