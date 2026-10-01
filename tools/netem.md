# Packet loss on a local test run (Linux / WSL2) — documentation only, never CI

*Ledger L71 (operator slow-network brief, 1 Oct 2026). The slow-network spec (`tests/e2e/slow-network.spec.ts`) throttles latency and bandwidth through Chrome's DevTools Protocol, but **cannot drop packets for web traffic**: the protocol's `packetLoss` setting applies to WebRTC only. Real loss has to come from the operating system. This needs `sudo`, changes the machine's network, and is **not run in CI**.*

The loss models (random loss, correlated loss, Gilbert-Elliott bursts) are described in the `tc-netem(8)` manual page (man7.org). Read it before choosing values. **No loss percentage is recommended here.** Like the network profiles (`config/network-profiles.v0.json`), the values must come from measurement or a cited source.

## Slow and lose only the app's port, not Postgres

The preview server listens on **4173** (`playwright.config.ts`). Postgres listens on 5432 on the same loopback interface; it must not be slowed, or every test slows for the wrong reason.

```
# 1. a priority qdisc on loopback, with netem on one band only
sudo tc qdisc add dev lo root handle 1: prio
sudo tc qdisc add dev lo parent 1:3 handle 30: netem loss <PERCENT>% delay <MS>ms
# 2. send ONLY traffic to or from port 4173 into that band
sudo tc filter add dev lo protocol ip parent 1:0 prio 3 u32 match ip dport 4173 0xffff flowid 1:3
sudo tc filter add dev lo protocol ip parent 1:0 prio 3 u32 match ip sport 4173 0xffff flowid 1:3
# 3. run the spec
PROD=1 npx playwright test tests/e2e/slow-network.spec.ts
# 4. ALWAYS remove it afterwards
sudo tc qdisc del dev lo root
```

## Where this is unreliable — read before trusting a result

- **Loopback is not a phone network.** On `lo`, the port filter shapes both directions of a connection that never leaves the machine. Retransmission behaves differently from a real mobile link, so treat results as indicative only.
- **IPv6.** `localhost` may resolve to `::1`, and the `protocol ip` filters above match IPv4 only. Either point the test at `127.0.0.1`, or add matching `protocol ipv6` filters. Otherwise the loss is silently never applied.
- **WSL2.** `tc` needs the `sch_prio`, `sch_netem` and `cls_u32` kernel modules, which some WSL2 kernels lack. If `tc qdisc add` fails, this route is unavailable on that machine.
- **Check it is actually applied.** Run `tc -s qdisc show dev lo`. The netem line's `dropped` counter must rise during a run; if it stays at 0, nothing was tested.

If the port filter cannot be made to apply reliably on a given machine, **stop and say so** rather than reporting numbers from an unshaped run.
