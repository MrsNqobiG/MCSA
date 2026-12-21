/** The first screen's wall of faces is drawn at 34 px: it gets a small copy of each face (tools/gen-wall-faces.mjs),
 *  never the full-size art (24 faces were 777 KB of a man's data before he had tapped anything). */
/** @param {string} src e.g. /avatars/a1.png @returns {string} e.g. /avatars/wall/a1.webp */
export const wallFace = (src) => src.replace(/^\/avatars\/(?:parts\/)?([\w-]+)\.png$/, '/avatars/wall/$1.webp');
