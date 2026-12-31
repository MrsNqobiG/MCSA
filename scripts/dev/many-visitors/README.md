# A crowd at the door

The programs behind `docs/plan/many-visitors-results.md`. Run by hand, never in CI. No dependency. Linux only.

- `run.sh` starts the built server of one checkout on this machine, sends the crowd at it, stops it and prints the figures.
- `crowd.mjs` is the visitors, `watch.mjs` listens inside the server, `tiny.mjs` is a server that only says a few words, `read.mjs` prints the figures of one run, or of several together.

```bash
npm run build && bash scripts/dev/many-visitors/run.sh my-run . again 900 30
```

Name, checkout (or `tiny`), how they come, how many, for how many seconds. `again` = each asks for Home, and asks again as soon as he has it or gives up. `once` = each opens
the app once within two seconds, with its files. `BACKLOG=4096` lets that many wait at the door, `SPEED=25` gives the server a quarter of a processor, `PATIENCE=60000` is how
long a visitor waits (12 seconds if you say nothing, as the phone does for "I'm not safe").

It needs a migrated, seeded test database in the usual `PG_URL_*`, and four processors: the server gets number 0, the database 1 (`taskset` it yourself), the visitors 2 and 3.
It raises requests for help in that database. So it refuses a database without "test" in its name, always uses the stand-in alert sender, and `crowd.mjs` refuses any address
but this machine. On a real host, only with the operator's yes: a copy of the app with invented data, its own database, and then
`TARGET=https://… OPERATOR_SAID_YES=1 node crowd.mjs …` from a second machine. Never the live site.

Check each time: "visitors late" stays under 50 ms and the visitors' processors under 70%. If not, the run measured the visitors.
