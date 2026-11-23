# The shared heavy-work lock (builds, Playwright, vitest, DB resets: one session at a time on this laptop).
# L313 incident (20 Nov): a session checked ownership by PREFIX ("session A"), which another session's lock text
# ("session A (WS6)…") also matched, so it ran a DB reset and tests during that session's final regression.
# Ownership here is an EXACT, unique token written into the lock; a lock without that token is never "ours".
# L636 (23 Nov, session C, twice): a session restart killed the holder before its trap ran, and the lock sat orphaned
# for up to 64 minutes. The lock now records the holder's PID and start time; a waiter treats a lock as STALE only when
# that PID is gone (and nothing is serving the e2e port), removes it by atomic rename, and logs that it did so.
# Acquire and release in the SAME shell (one script or one command): the PID recorded is that shell's.
# Usage:  . scripts/dev/heavy-lock.sh; lock_acquire "<who, what>" <max_seconds> && { <heavy work>; lock_release; }
# MCSA_LOCK may point elsewhere (tests use a temporary file); MCSA_LOCK_LOG is the stale-removal log (default: <lock>.log);
# MCSA_LOCK_PORT_CHECK= (empty) turns off the port-4173 check (tests only).
LOCKFILE="${MCSA_LOCK:-/c/Users/nqobi/Projects/mcsa-heavy.lock}"
LOCKLOG="${MCSA_LOCK_LOG:-$LOCKFILE.log}"

lock_log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOCKLOG" 2>/dev/null; }

# 0 when the lock file names a holder PID that is no longer running. A lock with no pid= (old format) is never stale.
lock_stale() {
  local line pid
  line=$(cat "$LOCKFILE" 2>/dev/null) || return 1
  pid=$(printf '%s' "$line" | sed -n 's/.* pid=\([0-9][0-9]*\).*/\1/p')
  [ -n "$pid" ] || return 1
  kill -0 "$pid" 2>/dev/null && return 1
  # the holder shell is gone, but a server it started may still be serving tests: then it is not stale
  if [ -n "${MCSA_LOCK_PORT_CHECK-1}" ] && netstat -ano 2>/dev/null | grep -q ":4173 .*LISTENING"; then return 1; fi
  return 0
}

# Remove a stale lock: atomic rename first, so two waiters (or a new holder) can never lose a live lock.
lock_clear_stale() {
  local line side="$LOCKFILE.stale.$$"
  line=$(cat "$LOCKFILE" 2>/dev/null) || return 1
  lock_stale || return 1
  mv "$LOCKFILE" "$side" 2>/dev/null || return 1
  if [ "$(cat "$side" 2>/dev/null)" = "$line" ]; then
    rm -f "$side"; lock_log "STALE lock removed by pid $$ (holder pid gone): $line"; echo "stale lock removed: $line"; return 0
  fi
  # it changed between the read and the rename (a new holder): put it back untouched, never over a newer one
  mv -n "$side" "$LOCKFILE" 2>/dev/null; rm -f "$side"; return 1
}

lock_acquire() {
  LOCK_TOKEN="tok-$$-$(date +%s)-$RANDOM$RANDOM"
  local what="$1" max="${2:-600}" waited=0
  while [ "$waited" -le "$max" ]; do
    if ( set -o noclobber; printf '%s, %s [%s] pid=%s start=%s\n' "$what" "$(date +%H:%M)" "$LOCK_TOKEN" "$$" "$(date +%s)" > "$LOCKFILE" ) 2>/dev/null; then
      if lock_held; then echo "ACQUIRED $(date +%H:%M)"; return 0; fi
    fi
    lock_clear_stale && continue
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
