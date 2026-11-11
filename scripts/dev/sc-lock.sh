# Session C's heavy-lock helper (10 Nov), the same protocol as sb-lock.sh: take the lock only by atomic create, refuse if
# port 4173 is busy, and release only a lock that says "session C". Usage: . sc-lock.sh; sc_take "<what>"; ...; sc_release
LOCK=/c/Users/nqobi/Projects/mcsa-heavy.lock
sc_take() {
  while :; do
    if ( set -C; echo "session C, $1, $(date +%H:%M)" > "$LOCK" ) 2>/dev/null; then
      if netstat -ano 2>/dev/null | grep -q ":4173 .*LISTENING"; then rm -f "$LOCK"; sleep 15; continue; fi
      return 0
    fi
    sleep 15
  done
}
sc_release() { head -c 9 "$LOCK" 2>/dev/null | grep -q "session C" && rm -f "$LOCK"; return 0; }
