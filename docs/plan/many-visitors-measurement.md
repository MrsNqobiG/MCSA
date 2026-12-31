# Many visitors at once: how to measure it

31 December 2026. **A plan only. Nothing here was run.** Nothing paid, no new machine, and never against the live site.

## What we saw, and what we don't know

While the overload meter was tested (L838, `helper/overload-meter`), a test program kept 900 requests for Home open at once, without a pause, for up to a
minute. The meter stayed near 20 ms (nothing to do), on main and with the repair. Most requests were answered. Some, `/help` among them,
took 55 to 65 seconds or failed at the test's own limit of 60.

That is not proof of a fault in the app:

- The visitors, the server and the database shared one machine with four processors, and all 900 visitors were one program with one thread.
- Every request opened a new connection. A browser reuses its connections.
- It was about 1,000 requests a second on main, far more than 900 men reading pages.

**Best guess, not proven:** new connections were dropped at the door, before the app saw them. Linux sends a lost first knock again after about 1, 3, 7, 15, 31
and 63 seconds, which fits a wait of about a minute beside a server that looks idle. Node keeps at most 511 new connections waiting unless told otherwise.
If that is right, neither the meter nor the never-shed list can help him: the server cannot tell help from Home before the connection is open.

## What each answer would look like

| Where the wait is | What we would see |
|---|---|
| The visitors' program | Its own thread is late; the same visitors are just as slow against a server that only says "ok" |
| The queue at the door | The system's count of dropped connections goes up (`nstat`: `TcpExtListenOverflows`, `TcpExtListenDrops`); connecting is slow, answering is quick; the meter stays low |
| The app's thread | The meter rises, and Home is turned away |
| The database | Pages that ask the store are slow, `/help` is not; requests wait for one of the five connections each store has |

## Step 1: on the build machine, kept apart (free, nothing new)

One machine can't prove what the hosting will do. It can tell these four apart.

1. **Give each its own processors** with `taskset`: the server one, the database one, the visitors two. The planned host gives the app one shared processor
   and 512 MB (`fly.toml`), so one is nearer the truth than four. Hold the server to 512 MB as well. Nothing else runs on the machine meanwhile.
2. **Visitors:** two programs or more, no new dependency. They arrive on a fixed timetable, whether or not the earlier ones were answered. A visitor who
   waits for his answer before asking again hides the worst waits.
3. **For each request write down** when it was due, when the connection opened, when the answer began and ended, and the status. Count from when it was due.
4. **Every second write down** the visitors' own lateness, the server's meter (`/api/health`), its processor time, the queue at the door (`ss -lnt`), the two
   counters above, and the database connections in use.
5. **Runs,** each three times, in mixed order, with a minute of rest between:

| Run | What it settles |
|---|---|
| A. The visitors against a tiny server that only says "ok" | How many the test itself can do. Later runs stay under half of that |
| B. The app, visitors who reuse connections, rising in steps: 10, 50, 100, 200, 400, 900 in the building at once | Where it starts to slow |
| C. The same with a new connection each time | Whether the door is the trouble |
| D. Run C at its worst step, with a longer queue at the door (4,096; set for the test only) | If the waits go away, the guess is right |
| E. The worst step of B, with one steady visitor each on `/help`, `/signin`, `/care`, `/expert` and `/review` | What a man in trouble, and the person who answers him, would feel |

**A run doesn't count** if the visitors' program was ever more than 50 ms late, its processors were over 70% busy, or anything else ran.

**What to report:** the middle wait, the slowest of every 100 and the slowest of all, for help alone and for the rest; every failure; and the step where it
begins. For help there is one line to hold: answered every time. How fast is good enough is for the operator to say. I'd suggest under
2 seconds for 99 of 100.

**Time:** about half a day to write the visitors' program with a test of its own, and about two hours of running.

## Step 2: two machines (only if step 1 leaves a question, or before launch)

Even with its own processors, one machine shares its memory, its system and a network that never leaves the box. The hosting also puts its own front door before
the app, which opens the connections from phones itself and reuses its own to the app. So the door may be no trouble there at all, or a different one.

- **It needs:** a test copy of the app and its database, with invented data only, on the planned size of machine in the planned region; a second machine for the
  visitors on the same network; the operator's yes (CLAUDE.md §12.2, any deployment or paid thing); and the host's rules on load tests, read first. ⟦NEEDS-SOURCE: the host's load-test rules and its connection limits⟧
- **Then:** the same runs, once straight at the app and once through the host's front door.
- **Not the way:** the live site, GitHub's build machines (one job can't reach another's machine), or a phone or laptop on home internet, which measures the line.

## Rules for both steps

Invented accounts only. Alerts to the stand-in sender, never a real phone. No crisis number is called and no request for help is raised by the crowd.
The request limits per visitor stay as they are for one run, since real men behind one mobile network can share an address; that is a finding if they bite.

## If the guess is right

A phone that has opened the app before is already protected for the numbers: `/help` comes from the phone itself (`src/service-worker.ts`). Not protected are a
man on his first visit, "I'm not safe" on its way to a person, and the professional and moderator who answer. So those are what run E must watch.

The first thing to try, in run D, is a longer queue at the door (`backlog`, a start setting, or the host's front door). Nothing is decided here.
