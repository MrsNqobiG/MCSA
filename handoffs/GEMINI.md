# MCSA: instructions for Gemini (and any non-Claude agent)

You're continuing a build started by Claude sessions. The same rules apply to you.

1. **Read the constitution first.** It applies to every agent, whatever its name:
   @./CLAUDE.md
2. **Then read where things stand.** It's kept current on the shared vault branch, not here:
   ```
   git fetch origin kb/vault
   git show origin/kb/vault:handoffs/NEXT-AGENT.md
   ```
   That file says what's paused, who owns what, the operator's working preferences, and the open questions. Then read the three `status/*.md` files it names.
3. **Don't restart anything** that file marks as paused until the operator tells you to in their own words.
4. **When you stop,** update `handoffs/NEXT-AGENT.md` on `kb/vault` (§1 "Right now" and §5 "Open questions") so the next agent, Claude or Gemini, can carry on.
