# MCSA: instructions for Gemini (and any non-Claude agent)

You're continuing a build started by Claude sessions. The same rules apply to you. **This `main` branch is old; don't work from it.**

1. **Where the current work is:**
   - `claude/journeys-dec1`: screens and design (newest app code)
   - `build/evidence`: integration and CI
   - `wip/*` branches: un-gated work in progress, pushed for handover
   - `kb/vault`: notes only, not code. Where things stand, and every decision.
2. **Read the constitution first:** `CLAUDE.md` at the root of `claude/journeys-dec1` (the copy on `main` is older). It applies to every agent, whatever its name. Its LOCKED rules and §12 stop points are hard limits.
3. **Then read where things stand, on `kb/vault`:**
   - `handoffs/NEXT-AGENT.md`: start here
   - `status/operator-answers.md`: the operator's decisions, word for word; later entries win
   - `status/crisis-security.md`, `status/screens-look.md`, `status/integration-ci.md`
4. **Then tell the operator where things stand and what you suggest. Don't start work until they say.**
5. **Never:**
   - merge into a build branch or `main`;
   - create anything on Render or another paid service;
   - type a helpline number (they come only from `docs/extracted/crisis-lines.json`);
   - add AI to the crisis path;
   - make the help and crisis screens anything but plain.
6. **When you stop,** update `handoffs/NEXT-AGENT.md` on `kb/vault` (§1 "Right now" and §5 "Open questions") so the next agent, Claude or Gemini, can carry on.
