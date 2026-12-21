// GC15: the small copy of a face for Landing's wall (34 px on screen). Made by tools/gen-wall-faces.mjs; the full pictures
// stay for the screens that show them larger. tests/unit/landing-faces.test.ts holds the two in step.
const WALL = /^\/avatars\/(?:parts\/)?(a\d+|k-[a-z]+-\d+)\.png$/;

/** @param {string} src @returns {string} */
export const wallSrc = (src) => src.replace(WALL, '/avatars/wall/$1.webp');
