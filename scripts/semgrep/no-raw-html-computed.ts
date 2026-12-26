// semgrep --test fixture for mcsa-no-raw-html-dom-computed (never imported by the app)
export function render(el: HTMLElement, text: string, key: string) {
  // ruleid: mcsa-no-raw-html-dom-computed
  (el as unknown as Record<string, string>)['innerHTML'] = text;
  // ruleid: mcsa-no-raw-html-dom-computed
  (el as unknown as Record<string, string>)["outerHTML"] = text;
  // ruleid: mcsa-no-raw-html-dom-computed
  (el as unknown as Record<string, string>)['innerHTML'] += text;
  // ok: mcsa-no-raw-html-dom-computed
  (el as unknown as Record<string, string>)['textContent'] = text;
  // ok: mcsa-no-raw-html-dom-computed
  (el as unknown as Record<string, string>)[key] = text;
}
