# Session B's heavy-lock helper (10 Nov, agreed with session A / WS6): take the lock only by atomic create, refuse if
# port 4173 is busy, and release only a lock that says "session B". Usage: . sb-lock.sh; sb_take "<what>"; ...; sb_release
LOCK=/c/Users/nqobi/Projects/mcsa-heavy.lock
sb_take() {
  while :; do
    if ( set -C; echo "session B, $1, $(date +%H:%M)" > "$LOCK" ) 2>/dev/null; then
      if netstat -ano 2>/dev/null | grep -q ":4173 .*LISTENING"; then rm -f "$LOCK"; sleep 15; continue; fi
      return 0
    fi
    sleep 15
  done
}
sb_release() { head -c 9 "$LOCK" 2>/dev/null | grep -q "session B" && rm -f "$LOCK"; return 0; }
