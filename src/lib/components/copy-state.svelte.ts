/**
 * L999: ONE "Copied" for every number block on the page. The page shows several blocks; each used to keep its own, so two
 * numbers could both read "Copied" and he couldn't tell which one he had. Written only from a tap, in the browser, so the
 * server never shares it between people. Each block that leaves the page takes its own word with it.
 */
/** key: the row that reads "Copied"; message: the one status line; block: the block that shows it; tap: the newest tap. */
export const copied = $state({ key: '', message: '', block: '', tap: 0 });
