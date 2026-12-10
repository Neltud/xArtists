# Personal paper runner — operator only

This is a research-only sequential portfolio model, not custody or autonomous real trading.
Do not place its SQLite file in public web directories or commit it to GitHub.
No wallet identity, signing, deposits, orders, or live execution are supported.

## Run locally

From the repository root, initialize a private SQLite database outside the repo.
The following cost parameters are examples, not estimates of actual network fees.

```bash
python -m lia.brain.personal_paper_runner --db "$HOME/.local/state/xartists/paper.sqlite3" init --capital-mex 8000000 --fee-bps 30 --slip-bps 10 --gas-usd 0.01
python -m lia.brain.personal_paper_runner --db "$HOME/.local/state/xartists/paper.sqlite3" start
python -m lia.brain.personal_paper_runner --db "$HOME/.local/state/xartists/paper.sqlite3" tick
python -m lia.brain.personal_paper_runner --db "$HOME/.local/state/xartists/paper.sqlite3" status
```

Use pause, start, or stop in place of status. Stop freezes the ledger including any open
virtual position; it is not a liquidation. A missed daily sample pauses the session;
review the discontinuity and preserve the original database before starting a new session
with a new path. No synthetic catch-up. Do not copy a running SQLite database without a proper backup.

The runner consumes the latest completed UTC-day reference from CoinGecko. It is not
a real-time quote and its hypothetical fill at that mark is retrospective, not achievable execution.
The model uses lagged relative momentum, one position in EGLD or HTM, no leverage,
an allocation cap of 25% by default, 6% net MEX stop, 12% net MEX take profit,
12% USD portfolio drawdown pause, and locks 70% of positive realized MEX P&L out of
future allocation. Locked MEX is still exposed to MEX price risk. Stops are daily-sampled,
not guaranteed. Two swaps per exposure change and manually supplied gas are assumptions.
The unchanged Guardian default equity floor of USD 50 applies to all entries.
A small MEX pilot can therefore report guardian_equity_floor without opening a position.

SQLite serializes state and event writes; duplicate completed days are ignored.
The local operator must secure file access and backups. This is not a tamper-proof
journal, authenticated user service, or integration into Vellum's deployed pipeline.

## Deployment gates

- Run tests and browser release CI; do not merge on a failed required check.
- Verify provider data and usage rights, exact pool routes and executable quotes.
- Validate a separately authenticated account service and authorization before multi-user use.
- An external scheduler may invoke tick once per day only after operator review;
  this change does not install or activate any scheduler.
- No live flag changes. No real trading until custody, security, legal and Guardian gates
  are separately approved.
