# The shared heavy-work lock (builds, Playwright, vitest, DB resets: one session at a time on this laptop).
# L313 incident (20 Nov): a session checked ownership by PREFIX ("session A"), which another session's lock text
# ("session A (WS6)…") also matched, so it ran a DB reset and tests during that session's final regression.
# Ownership here is an EXACT, unique token written into the lock; a lock without that token is never "ours".
# Usage:  . scripts/dev/heavy-lock.sh; lock_acquire "<who, what>" <max_seconds> && { <heavy work>; lock_release; }
# MCSA_LOCK may point elsewhere (tests use a temporary file).
LOCKFILE="${MCSA_LOCK:-/c/Users/nqobi/Projects/mcsa-heavy.lock}"
lock_acquire() {
  LOCK_TOKEN="tok-$$-$(date +%s)-$RANDOM$RANDOM"
  local what="$1" max="${2:-600}" waited=0
  while [ "$waited" -le "$max" ]; do
    if ( set -o noclobber; printf '%s, %s [%s]\n' "$what" "$(date +%H:%M)" "$LOCK_TOKEN" > "$LOCKFILE" ) 2>/dev/null; then
      if lock_held; then echo "ACQUIRED $(date +%H:%M)"; return 0; fi
    fi
    [ "$waited" -ge "$max" ] && break
    sleep 5; waited=$((waited + 5))
  done
  LOCK_TOKEN=""
  echo "NOT ACQUIRED after ${max}s: $(cat "$LOCKFILE" 2>/dev/null)"; return 1
}
lock_held() { [ -n "$LOCK_TOKEN" ] && grep -qF "[$LOCK_TOKEN]" "$LOCKFILE" 2>/dev/null; }
lock_release() {
  if lock_held; then rm -f "$LOCKFILE"; echo "released $(date +%H:%M)"; LOCK_TOKEN=""; return 0; fi
  echo "not ours, left alone: $(cat "$LOCKFILE" 2>/dev/null)"; return 1
}
