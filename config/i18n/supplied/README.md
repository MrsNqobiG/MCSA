# Supplied translations

One file per language: `Setswana.json`, `Afrikaans.json` (and `isiZulu.json` / `isiXhosa.json` if a reviewed replacement for the mock-up's strings ever arrives).

**Nobody on the build writes, machine-translates or infers a translation.** A string goes in here only when the operator or a named source supplies it.

```json
{
  "language": "Setswana",
  "strings": [
    {
      "id": "need",
      "value": "<the supplied words, exactly>",
      "source": "<who or what document they came from>",
      "suppliedBy": "<name or initials>",
      "date": "2026-09-23",
      "review": "UNREVIEWED"
    }
  ]
}
```

- `id` is one of the design's five switchable strings: `headline`, `tag`, `enter`, `need`, `help`. (`need` = "I need help now", `help` = "Talk to someone now" — the two crisis strings.)
- `review` is `UNREVIEWED` until a native speaker signs it off, then `REVIEWED` with `reviewedBy` and `reviewedOn` added.
- One source per string. Never blend two sources into one string.
- Setswana means Setswana — not Sesotho, not Sepedi (the same phrase can mean different things across the three).

`node tools/gen-i18n.mjs` validates these files and fails loudly on a missing field; `scripts/audit/i18n-coverage.mjs` fails the build on any translation without a recorded source.
