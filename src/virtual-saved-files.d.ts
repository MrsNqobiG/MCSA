// tools/vite/saved-files.mjs: build-relative scripts and styles the service worker saves
declare module 'virtual:saved-files' {
  const files: string[];
  export default files;
  /** G63: the ones Home needs, with what it loads later */
  export const first: string[];
  /** L1125: then the ones the page for writing instead of calling needs */
  export const write: string[];
}
