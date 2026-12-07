# MCSA shared vault (branch `kb/vault`)

Shared context for every MCSA session, local or cloud. Read the relevant file here instead of re-reading ledgers or long histories.

| Path | What |
|---|---|
| `graph/graph.json` | Code-only knowledge graph of `build/evidence` (Graphify, local AST, no LLM). Query it instead of grepping: `uv tool install graphifyy` (or `pip install graphifyy`), then `graphify query "<question>" --graph graph/graph.json`, `graphify explain "<name>" --graph …`, `graphify path "A" "B" --graph …`. |
| `handoffs/NEXT-AGENT.md` | **Any agent (Claude, Gemini, other) taking over: start here.** Kept current. |
| `handoffs/*.md` | One-page handoffs per workstream (crisis-security, integration-ci, screens, website-look, session-b, supervisor). Start here. |
| `docs/mcsa-workflow-v2.md` | Operating manual: unit loop, lock rule, tools. |
| `docs/mcsa-efficiency-plan.md` | Current queue, including Priority 0. |
| `skills/engineering-principles.md` | CS principles tied to failures this build paid for; use when planning and before a gate. |

From a cloud session: `git fetch origin kb/vault && git worktree add ../vault origin/kb/vault` (or `git show origin/kb/vault:<path>`).
On the operator's laptop: the same files live in `C:\Users\nqobi\Projects\mcsa-vault` (graph + Obsidian notes) and `C:\Users\nqobi\Projects\mcsa-handoffs`.

The graph is regenerated after each daily merge by the Integration workstream (`graphify extract <worktree> --code-only`). Its date is in the commit message.

Operator decisions, 28 Nov (word for word): Dec 1 goal is "a fully working app"; the full quality gate runs on "Crisis/consent/security only" until then; work moves to "fresh cloud sessions with context", with every session able to access this vault.
