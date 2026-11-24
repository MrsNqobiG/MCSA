# The shared heavy-work lock (builds, Playwright, vitest, DB resets: one session at a time on this laptop).
# L313 incident (20 Nov): a session checked ownership by PREFIX ("session A"), which another session's lock text
# ("session A (WS6)…") also matched, so it ran a DB reset and tests during that session's final regression.
# Ownership here is an EXACT, unique token written into the lock; a lock without that token is never "ours".
# L636 (23 Nov, session C, twice): a session restart killed the holder before its trap ran, and the lock sat orphaned
# for up to 64 minutes. The lock now records the holder's PID and start time. A waiter that finds the holder PID gone
# REPORTS it (a loud STALE line, logged once) and keeps waiting; it NEVER removes the lock itself. L636 gate (23 Nov):
# auto-removal raced (two waiters could rename away a new holder's live lock) and, on Windows, a dead shell's children
# (vitest, a DB reset) keep running, so "PID gone" is not "work stopped". Removal stays a deliberate act by the owner
# or the supervisor: lock_force_release "<exact token>" after checking nothing of theirs is still running.
# Acquire and release in the SAME shell (one script or one command): the PID recorded is that shell's.
# Usage:  . scripts/dev/heavy-lock.sh; lock_acquire "<who, what>" <max_seconds> && { <heavy work>; lock_release; }
# MCSA_LOCK may point elsewhere (tests use a temporary file); MCSA_LOCK_LOG is the stale-removal log (default: <lock>.log);
# MCSA_LOCK_NETSTAT may name a stand-in for netstat (tests only). The port check never silences a report (L640).
LOCKFILE="${MCSA_LOCK:-/c/Users/nqobi/Projects/mcsa-heavy.lock}"
LOCKLOG="${MCSA_LOCK_LOG:-$LOCKFILE.log}"

lock_log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOCKLOG" 2>/dev/null; }

# 0 when the lock file names a holder PID that is no longer running. A lock with no pid= (old format) is never stale.
# L640 (gate): the port is NOT a condition here: a dead holder's own test server keeps it listening, and silencing the
# only report would hide exactly the orphan this guard exists for. It is reported as information instead.
lock_stale() {
  local line pid
  line=$(cat "$LOCKFILE" 2>/dev/null) || return 1
  pid=$(printf '%s' "$line" | sed -n 's/.* pid=\([0-9][0-9]*\).*/\1/p')
  [ -n "$pid" ] || return 1
  kill -0 "$pid" 2>/dev/null && return 1
  return 0
}
lock_port_busy() { ${MCSA_LOCK_NETSTAT:-netstat} -ano 2>/dev/null | grep -q ":4173 .*LISTENING"; }

# L640 (gate): an old-format lock (no pid=, written by an older helper) cannot be judged: say so once, never "STALE".
LOCK_OLD_SEEN=$'\001none'
lock_report_old_format() {
  local line
  line=$(cat "$LOCKFILE" 2>/dev/null) || return 1
  case "$line" in *" pid="*) return 1 ;; esac
  [ "$line" = "$LOCK_OLD_SEEN" ] && return 0
  LOCK_OLD_SEEN="$line"
  # L643: an EMPTY lock (its writer died mid-write) names no holder at all: say that, plainly, once
  if [ -z "$line" ]; then echo "NOTE: the lock file is empty, so it names no holder. Check nothing heavy is running, then remove it by hand."; lock_log "EMPTY lock seen by pid $$"; return 0; fi
  echo "NOTE: this lock has no pid= (an older heavy-lock.sh wrote it), so whether its holder is alive cannot be judged: $line"
}

# Report (never remove) a lock whose holder PID is gone: once per lock line per waiter, to stdout and the log.
LOCK_STALE_SEEN=$'\001none' # L643: a sentinel, so an empty lock line is never "already seen"
lock_report_stale() {
  local line
  line=$(cat "$LOCKFILE" 2>/dev/null) || return 1
  [ "$line" = "$LOCK_STALE_SEEN" ] && return 0
  lock_stale || return 1
  LOCK_STALE_SEEN="$line"
  local port=""
  lock_port_busy && port=" Port 4173 is still listening: the holder's test server may still be running."
  lock_log "STALE lock seen by pid $$ (holder pid gone; NOT removed): $line$port"
  echo "STALE LOCK (holder pid gone; not removed automatically): $line$port"
  echo "  The owner, or the supervisor after checking nothing of theirs still runs: lock_force_release \"<its exact token>\""
}

# Deliberate removal of a lock by its exact token (the owner after a restart, or the supervisor). Logged.
# L643/L644: check the token in the live file (a wrong token touches nothing); then rename to a private copy and check
# again there, so a lock created by someone else meanwhile is never the one removed. Not fully atomic across both
# steps: a shared mkdir gate around acquire and force-release would be (open, ledger L644).
lock_force_release() {
  local tok="$1" mine="$LOCKFILE.rel.$$"
  [ -n "$tok" ] || { echo "no token given, left alone: $(cat "$LOCKFILE" 2>/dev/null)"; return 1; }
  # L644 (gate BLOCKER on L643): check the token in the LIVE file first. A wrong token never moves anything, so a live
  # holder's lock is never taken out of place by a typo.
  grep -qF "[$tok]" "$LOCKFILE" 2>/dev/null || { echo "token not in the lock, left alone: $(cat "$LOCKFILE" 2>/dev/null)"; return 1; }
  mv "$LOCKFILE" "$mine" 2>/dev/null || { echo "no lock to release"; return 1; }
  if grep -qF "[$tok]" "$mine" 2>/dev/null; then
    lock_log "FORCE-RELEASED by pid $$ (token $tok): $(cat "$mine")"; rm -f "$mine"; echo "force-released $tok"; return 0
  fi
  # the lock changed between the check and the move (rare): put it back whole (a hard link appears with its full content
  # and fails if a newer lock exists), and say plainly what happened
  if ln "$mine" "$LOCKFILE" 2>/dev/null; then rm -f "$mine"; echo "the lock changed underneath; put back untouched: $(cat "$LOCKFILE" 2>/dev/null)"
  else lock_log "FORCE-RELEASE put-back refused by pid $$ (a newer lock exists); the old lock is kept at $mine"
    echo "the lock changed underneath and a newer lock now exists ($(cat "$LOCKFILE" 2>/dev/null)). The lock you moved is kept at $mine: check BOTH holders."; fi
  return 1
}

lock_acquire() {
  LOCK_TOKEN="tok-$$-$(date +%s)-$RANDOM$RANDOM"
  local what="$1" max="${2:-600}" waited=0
  while [ "$waited" -le "$max" ]; do
    if ( set -o noclobber; printf '%s, %s [%s] pid=%s start=%s\n' "$what" "$(date +%H:%M)" "$LOCK_TOKEN" "$$" "$(date +%s)" > "$LOCKFILE" ) 2>/dev/null; then
      if lock_held; then echo "ACQUIRED $(date +%H:%M)"; return 0; fi
    fi
    lock_report_stale || lock_report_old_format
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
