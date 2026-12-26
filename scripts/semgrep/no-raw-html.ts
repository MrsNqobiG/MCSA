// semgrep --test fixture for mcsa-no-raw-html-dom (never imported by the app)
export function render(el: HTMLElement, text: string) {
  // ruleid: mcsa-no-raw-html-dom
  el.innerHTML = text;
  // ruleid: mcsa-no-raw-html-dom
  el.outerHTML = text;
  // ruleid: mcsa-no-raw-html-dom
  el.insertAdjacentHTML('beforeend', text);
  // ruleid: mcsa-no-raw-html-dom
  document.write(text);
  // ruleid: mcsa-no-raw-html-dom
  document.writeln(text);
  // ruleid: mcsa-no-raw-html-dom
  el.innerHTML += text;
  // ruleid: mcsa-no-raw-html-dom
  el.outerHTML += text;
  // ruleid: mcsa-no-raw-html-dom
  (el as HTMLIFrameElement).srcdoc = text;
  // ruleid: mcsa-no-raw-html-dom
  (el as unknown as { setHTMLUnsafe: (h: string) => void }).setHTMLUnsafe(text);
  // ruleid: mcsa-no-raw-html-dom
  document.createRange().createContextualFragment(text);
  // ruleid: mcsa-no-raw-html-dom
  el.setAttribute('srcdoc', text);
  // ruleid: mcsa-no-raw-html-dom
  el.setAttribute('innerHTML', text);
  // ruleid: mcsa-no-raw-html-dom
  Object.assign(el, { innerHTML: text });
  // ruleid: mcsa-no-raw-html-dom
  Object.assign(el, { outerHTML: text });
  // ok: mcsa-no-raw-html-dom
  el.setAttribute('title', text);
  // ok: mcsa-no-raw-html-dom
  el.textContent = text;
  // ok: mcsa-no-raw-html-dom
  const s = el.innerHTML;
  return s;
}
