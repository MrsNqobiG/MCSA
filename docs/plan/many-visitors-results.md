# Many visitors at once: what step 1 found

31 December 2026, on the build machine only, with invented data and the stand-in alert sender. The plan is `many-visitors-measurement.md`.
"Main" is `1a59cd86`. "Joined" is main with `helper/review-never-shed` and `helper/overload-meter`.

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
- At 900 joined was slower for the newcomers than main in all three runs (middle 1.6 to 2.2 seconds, main 0.8 to 1.1). The two branches turned nobody away here, so I don't know why. Joined always ran first of each pair; it may be that.

## Everyone opens the app once, within two seconds

Nearer to what a message on the radio would do. Each opens Home and its 41 files. Two runs each, joined about the same as main.

| Men | All answered | Home, middle / slowest | "I'm not safe" beside it, slowest |
|---|---|---|---|
| 100 | yes | under 0.1 / under 0.1 s | 0.1 s |
| 300 | yes | under 0.1 / 0.1 s (joined 0.2) | 0.1 s (joined 0.2) |
| 600 | yes | 0.6 / 2.2 s | 1.6 s |
| 900 | yes | 1.2 / 7.9 s | 2.2 s |

The door overflowed at 600 and 900 here too, but only for a moment.

## What this could mean (nothing decided, nothing built)

1. **A longer queue at the door** is the smallest step. It turns lost knocks into a wait in line. It adds no strength: with a crowd that never stops, the line itself grows.
2. **The meter could also look at how busy the processor is**, so that Home is turned away and the line gets shorter for help. That is a new rule for turning people away, so it needs a yes.
3. **Where the app can wait in the line,** the host's front door matters most: whether it reuses connections to the app and how many it holds. ⟦NEEDS-SOURCE: the host's connection limits⟧
4. **More strength:** a second processor or server. It costs money, so it is the operator's.

A man who has opened the app before has the numbers on his phone whatever happens here. The one at risk is on his first visit.
