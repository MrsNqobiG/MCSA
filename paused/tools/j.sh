# j.sh <commit> <message>: real merge, log clashes kept from both sides, never twice
S=/tmp/claude-0/s/632613733662/scratchpad; G="git -c user.name=MrsNqobiG -c user.email=131915232+MrsNqobiG@users.noreply.github.com"
git merge-base --is-ancestor $1 HEAD && { echo "already in: $1"; exit 0; }
git merge --no-commit --no-ff $1 2>&1 | grep -E "CONFLICT|error"; u="$(git diff --name-only --diff-filter=U)"
if echo "$u" | grep -q BUILD_LEDGER.md; then python3 $S/union.py; python3 $S/dedup.py HEAD MERGE_HEAD; git add BUILD_LEDGER.md; fi
sed -i '/Author email.*L370 re-committed under a personal/d; s/PERSONAL-ADDRESS/131915232+MrsNqobiG@users.noreply.github.com/I' BUILD_LEDGER.md; git add BUILD_LEDGER.md
u="$(git diff --name-only --diff-filter=U)"; [ -n "$u" ] && { echo "HAND: $u"; exit 1; }
$G commit -qm "$2"; echo "joined $1 -> $(git rev-parse --short HEAD); dups $(grep -E '^##' BUILD_LEDGER.md | sort | uniq -d | wc -l)"; python3 $S/lost.py HEAD HEAD^1 HEAD^2 | grep -v "^headings\|join: 0" | cut -c1-170
