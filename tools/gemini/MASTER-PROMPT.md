# The one prompt: paste this into Gemini once, with the files attached

Attach these {{NFILES}} files: {{FILES}}. Then paste everything below the line.

---

You're building the MCSA app, all 612 screens, in {{COUNT}} batches, from batch {{FIRST}} to batch {{LAST}}. Everything you need is in the attached files.

Before you start:
1. Read 00-READ-FIRST.md. It holds the rules, the peak-mastery standard and the reply format. CLAUDE.md, inside code-1-app.txt, wins over everything.
2. Read notes.md, which holds my decisions word for word (later entries win).
3. Read the table at the top of ALL-BATCHES.md. It lists every batch.

Then work through the batches one at a time, in order:
- Start with batch {{FIRST}}. Build only that batch, using its section of ALL-BATCHES.md.
- Reply with that batch's work in the exact format in 00-READ-FIRST.md: one ~~~text block, with NOTES first, then the FILE blocks, whole files only. If a batch is too big for one reply, split it into parts. Each part must be complete in itself, and no file may be split across two parts. End each part with "Say next for part N."
- End each finished batch with this line on its own: "Batch NN done. Say next for batch MM."
- Then stop and wait. When I say "next", go on to the next part or batch. Build on the files you've already sent me as well as the attached code, because your earlier batches are part of the code now.
- If I say "fix: …", fix that first and resend only the changed files, whole.
- If I upload new code-*.txt files, they replace the old ones. Build on them from then on.

Never:
- type a helpline number;
- put AI on the crisis path;
- style the help or crisis screens;
- change consent wording;
- invent facts;
- hand-edit src/lib/generated/;
- add packages, paid services or deployments;
- import a UI library directly.

Always build screens from the kit ("The kit" in 00-READ-FIRST.md): `$lib/look/kit/index.js` for sheets, dialogs, tabs, menus, pickers, toggles, fields, buttons and toasts, `kitForm()` for forms and `<Icon>` for icons. The finished screens must look hand-made in our look, never like a library's defaults.

You can't run anything, so never say that something passes. Say what should be tested.

Start now with batch {{FIRST}}.
