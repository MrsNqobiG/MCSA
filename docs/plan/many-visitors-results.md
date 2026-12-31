# Many visitors at once: what step 1 found

31 December 2026, on the build machine only, with invented data and the stand-in alert sender. The plan is `many-visitors-measurement.md`.
"Main" is `1a59cd86`. "Joined" is main with `helper/review-never-shed` and `helper/overload-meter`.

The programs are in `scripts/dev/many-visitors/`, so anyone can repeat this. They were rewritten for that; the first two tables come from the earlier version.

**Limits first.** One machine, not the hosting. The app had one processor and at most 512 MB, the database one, the visitors two. The host's front door, which opens
the phones' connections itself, was not there, so on the hosting this may look different. The visitors did not save the app on the phone as a real first visit does.
Two parts of the plan were not run: visitors who reuse one connection for page after page, and signed-in staff.

## The cause

**The connection does not reach the app.** Node lets 511 new connections wait at the door. When it is full the system drops the next one without a word, and
the phone knocks again after about 1, 3, 7, 15 and 31 seconds. He may lose several times in a row.

- At 100 and 300 visitors no knock was dropped. At 600 and 900 the door stood at 511 or 512 nearly all the time, and in the three 30-second runs on main 7,389 and 25,147 knocks were dropped.
- Once a connection was in the app, its own work took about 1 ms for help and 10 ms for "I'm not safe".
- **Proof:** the same crowds with room for 4,096 at the door (set for the test only): no knock dropped, everyone answered, the slowest of all in 1.9 seconds instead of 56.
- **The visitors' program was not the slow part.** It was never more than 35 ms late, and against a server that only says a few words it managed about 18,000 answers a second. The app gives about 700.

**Why the crowd is too much:** at 100 visitors asking without a pause the app's one processor is already fully used. More visitors only make the queue longer.

**Why the meter and the never-shed list don't help:** the meter asks whether one job blocks the thread. Here there are very many small jobs, each done in about a
millisecond, so it reads about 20 while the processor is at 100%. Nobody was turned away in any run. And the server can't put help first in a queue it has not opened yet.

## A crowd asking for Home without a pause, 30 seconds, three runs each

Two steady newcomers beside it, each with a new connection: one opens `/help` (360 in all), one sends "I'm not safe" (180 in all). Seconds: middle / 99 of 100 / slowest.

| Visitors | Version | `/help` answered | How long | "I'm not safe" answered | How long | First knock lost, "I'm not safe" |
|---|---|---|---|---|---|---|
| 100 | main | 360 of 360 | 0.1 / 0.3 / 0.4 | 180 of 180 | 0.2 / 0.3 / 0.4 | none |
| 100 | joined | 360 of 360 | 0.1 / 0.3 / 0.4 | 180 of 180 | 0.2 / 0.4 / 0.6 | none |
| 300 | main | 360 of 360 | 0.4 / 1.0 / 1.2 | 180 of 180 | 0.4 / 1.1 / 1.2 | none |
| 300 | joined | 360 of 360 | 0.5 / 0.7 / 0.8 | 180 of 180 | 0.5 / 0.7 / 0.8 | none |
| 600 | main | 360 of 360 | 0.8 / 6.9 / 12.1 | 180 of 180 | 0.8 / 7.7 / 7.9 | 27% |
| 600 | joined | 360 of 360 | 0.8 / 7.9 / 20.4 | 180 of 180 | 0.9 / 12.0 / 20.2 | 23% |
| 900 | main | 360 of 360 | 1.0 / 11.8 / 12.0 | 180 of 180 | 1.1 / 12.2 / 35.5 | 48% |
| 900 | joined | 360 of 360 | 1.6 / 12.1 / 20.4 | **179 of 180** | 1.8 / 20.1 / 35.6 | 58% |
| 600 | main, longer door | 240 of 240 | 0.9 / 1.3 / 1.4 | 120 of 120 | 0.9 / 1.4 / 1.4 | none |
| 900 | main, longer door | 240 of 240 | 1.4 / 1.9 / 1.9 | 120 of 120 | 1.4 / 1.9 / 1.9 | none |

- The test waited 60 seconds. The phone gives up on one try at 12 seconds and tries "I'm not safe" again up to five times, as the same request. Within 12 seconds: 178 of 180 on main and 175 of 180 joined, at 900.
- The one that failed was cut off before the app saw it. All the others are in the store, and none is there twice.
- Of the crowd itself at 900, 257 of 64,418 on main were cut off the same way, and the slowest waited 56 seconds.
- At 900 joined looked slower for the newcomers in these three runs. It is not: see "Is joined slower?" below.

## Everyone opens the app once, within two seconds

Nearer to what a message on the radio would do. Each opens Home and its 41 files. Two runs each, joined about the same as main.

| Men | All answered | Home, middle / slowest | "I'm not safe" beside it, slowest |
|---|---|---|---|
| 100 | yes | under 0.1 / under 0.1 s | 0.1 s |
| 300 | yes | under 0.1 / 0.1 s (joined 0.2) | 0.1 s (joined 0.2) |
| 600 | yes | 0.6 / 2.2 s | 1.6 s |
| 900 | yes | 1.2 / 7.9 s | 2.2 s |

The door overflowed at 600 and 900 here too, but only for a moment.

## Is joined slower? No

At 900 joined was slower in the first three pairs, where it always ran first. Six more pairs, three with main first and three with joined first. The middle time in seconds:

| Pair | First | `/help` main / joined | "I'm not safe" main / joined |
|---|---|---|---|
| 1-3 (earlier) | joined | 0.8, 0.9, 1.0 / 1.5, 1.6, 2.1 | 1.5, 1.0, 1.1 / 1.6, 1.7, 2.8 |
| 4-6 | main | 0.9, 0.8, 0.9 / 1.0, 0.8, 0.6 | 1.0, 1.6, 0.6 / 1.0, 0.8, 0.7 |
| 7-9 | joined | 0.9, 1.0, 0.7 / 0.9, 0.8, 0.7 | 1.6, 1.0, 0.6 / 0.9, 0.8, 0.7 |

In the six new pairs neither is steadily slower, whichever ran first, and the time the app needs for one request is the same. I don't know what made
the first three different; the machine itself varies by a third from run to run.

## A longer line, tried on `helper/longer-line` (4,096)

Here the visitors leave after 12 seconds, as the phone does for "I'm not safe". "In vain" = he had left before the app began, and the app did the work all the same; the share is of all the time it spent on Home.

**A full processor** (about 700 answers a second):

| Visitors | Version | "I'm not safe" within 12 s | 99 of 100 / slowest | `/help` within 12 s | Home in vain |
|---|---|---|---|---|---|
| 900 | main | 179 of 180 | 7.8 / 12 s | 359 of 360 | 0.3% |
| 900 | 4,096 | 180 of 180 | 2.1 / 2.1 s | 360 of 360 | 0% |
| 1,500 | main | 180 of 180 | 7.7 / 12.0 s | 359 of 360 | 1.4% |
| 1,500 | 4,096 | 180 of 180 | 2.9 / 2.9 s | 360 of 360 | 0% |
| 4,400 (one run) | main | 60 of 60 | 4.9 / 4.9 s | 120 of 120 | 1.7% |
| 4,400 (one run) | 4,096 | 59 of 60 | 12 / 12 s | 116 of 120 | 0.1% |

**A quarter of a processor** (about 170 answers a second). The hosting will be Render; how fast its processor is, is not known:

| Visitors | Version | "I'm not safe" within 12 s | `/help` within 12 s | Home in vain |
|---|---|---|---|---|
| 900 | main | 85 of 120 | 165 of 240 | 0.9% |
| 900 | 4,096 | 120 of 120 | 240 of 240 | 0% |
| 1,500 | main | 118 of 180 | 232 of 360 | 6.4% |
| 1,500 | 1,024 | 84 of 180 | 195 of 360 | 4.8% |
| 1,500 | 4,096 | 112 of 180 (46, 46 and 20 of 60) | 229 of 360 | 27.5% |
| 4,400 | main | 77 of 120 | 163 of 240 | 10.6% |
| 4,400 (one run) | 1,024 | 34 of 60 | 52 of 120 | 7.8% |
| 4,400 | 4,096 | **2 of 120** | **2 of 240** | **69.1%** |

- **Yes, the app does the work for those who left.** It takes the connection, reads what was sent and answers a phone that is no longer there.
- **The line helps only while it is shorter than the phones' patience.** 4,096 people at 700 a second is 6 seconds. At 170 a second it is 24, so nearly everyone leaves before his turn, and the app works on for nobody.
- With 511 the unlucky are dropped, but whoever gets in is answered in time. That is unfair, and in the worst case it saves more men.
- A request whose sender had given up still counts: in one slow run with 1,500, 20 of 60 men got an answer and all 60 requests were stored. The phone sends the same request again, so it stays one.
- Memory: at most 265 MB of 512 with the line full. Nobody was turned away in any run, on either version.
- Some servers ended with code 1 when stopped with many alerts still waiting: the existing cut-off, on main and on the branch alike.

**So: 4,096 is not safe to choose before we know how fast the real host is.** The number should be about what that host answers in 3 to 4 seconds: 170 a second gives about today's 511, 700 a second gives about 2,500. That rule is mine and not tested.

## No page for a phone that has already gone, tried on `helper/gone-phones`

**The server can know in time.** His leaving is read just after his request, so it shows one or two turns of the event loop later: seen for all 200 who left, for none of the 100 who stayed. A phone that
loses its signal says nothing, and whether the hosting's front door passes the leaving on is not known.

Quarter of a processor, answered within 12 seconds, three runs each added up, main and branch taking turns to go first:

| At the door | Visitors | "I'm not safe", main | branch | `/help`, main | branch | Home time in vain, main | branch |
|---|---|---|---|---|---|---|---|
| 511 | 900 | 115 of 180 | 108 of 180 | 228 of 360 | 257 of 360 | 1.7% | 0.5% |
| 511 | 1,500 | 111 of 180 | 115 of 180 | 209 of 360 | 241 of 360 | 4.2% | 1.2% |
| 511 | 4,400 | 108 of 180 | 120 of 180 | 249 of 360 | 242 of 360 | 9.2% | 1.4% |
| 4,096 | 900 | 180 of 180 | 180 of 180 | 360 of 360 | 360 of 360 | 0% | 0% |
| 4,096 | 1,500 | 49 of 180 | **159 of 180** | 99 of 360 | **345 of 360** | 51.6% | 3.8% |
| 4,096 | 4,400 | 3 of 180 | 42 of 180 | 3 of 360 | 95 of 360 | 70.6% | 12.5% |

- **With today's 511 it doesn't clearly help.** Little is done in vain there, because whoever gets in is answered before he leaves. The differences are smaller than between two runs of the same version.
- **With 4,096 it helps a lot, but not enough.** At 4,400 visitors 42 of 180 is still far below the 108 of 180 that main manages with 511. It doesn't make the longer line safe.
- So it is not worth merging for today's server. It belongs with a longer line, if the real host turns out fast enough for one.

**Found on the way, and worth more:** on main, what a signed-in man sent is thrown away if his phone gives up before his turn, "I'm not safe" too. Repaired on `helper/sent-is-finished` (L1602).
The "I'm not safe" in all the runs here came from men who were not signed in, whom this did not hit. So "all 60 requests were stored" above holds for them only.

## The choice: should the meter also look at how busy the processor is?

**Today** the server turns people away (Home and most pages; never help, "I'm not safe" and the others on the list) only when one job blocks the thread for long.
A crowd doesn't do that. Every job is tiny, so the meter reads about 20 while the processor is full, and nobody was turned away in any of these runs. Everyone
waits in the same line, the man on `/help` too.

**With the new rule** the server would also start turning people away when the processor has been full for some seconds. They get the short "busy" page with the help numbers, which costs far less work than Home.

- **For it:** it is the only step here that puts help first. The line gets shorter for everybody, also on a slow server, where a longer line fails.
- **Against it:** men will be turned away from Home at moments when today they would have waited a second or two. A full processor is not in itself a problem: at 300 visitors it was full and everyone was answered in about a second.
- **It is not a full cure:** the server can choose only after it has let a man in. Those still outside the door wait or are dropped as before, only for less long.
- **To be decided:** how full, for how long, and which pages go first. On a shared processor "full" is also harder to measure, because the host can hold the server back.

**What I would do:** first measure the real host, then try the rule on a branch with these same programs, counting how many men it turns away for nothing at 300 visitors. It is a new rule
for turning people away, so the operator decides. Nothing is built.

## What this could mean (nothing decided, nothing built)

1. **A longer queue at the door** turns lost knocks into a wait in line. It adds no strength, and on a slow server it does harm (above).
2. **The meter could also look at how busy the processor is**, so that Home is turned away and the line gets shorter for help. That is a new rule for turning people away, so it needs a yes.
3. **Where the app can wait in the line,** the host's front door matters most: whether it reuses connections to the app and how many it holds. ⟦NEEDS-SOURCE: the host's connection limits⟧
4. **More strength:** a second processor or server. It costs money, so it is the operator's.

A man who has opened the app before has the numbers on his phone whatever happens here. The one at risk is on his first visit.
