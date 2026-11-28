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
  // ok: mcsa-no-raw-html-dom
  el.textContent = text;
  // ok: mcsa-no-raw-html-dom
  const s = el.innerHTML;
  return s;
}
