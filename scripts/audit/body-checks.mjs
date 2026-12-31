/** Does this file check what it was sent against a schema? Date.parse and JSON.parse check nothing. @param {string} text */
export const checksBody = (text) => /(?<!\b(?:Date|JSON))\.(safeParse|parse)\(/.test(text);
