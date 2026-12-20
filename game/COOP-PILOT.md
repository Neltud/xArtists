# ART HUNTER: private co-op pilot (not deployed)

## First playable slice

- One invite-only shared plaza, using two ordinary browser sessions, with no wallet, chat, PvP, transferable rewards or payments.
- A room server owns player identity, movement, collision, disconnect cleanup and rate limits. The client sends inputs, not authoritative positions, XP, equipment or credit balances.
- Keep existing solo play available without the server; display « Connecté » only on acknowledged join. Close the connection when leaving the room, clear departed players, and restore only the authenticated player's session on reconnect.
- The Arcade's solo collection is device-local and has no value outside the game. Never import its browser storage into multiplayer progression, a wallet or the NFT market.
- Before adding synchronized simulated equipment, earn and spend game credits in one server transaction and check the item unlock, cost and ownership server-side. Do not mix this ledger with the NFT Marketplace.

## Release gate

Verify two mobile-sized independent sessions entering, moving, leaving and reconnecting; inspect server position and room isolation, second-player removal, network loss and solo fallback. Include rate-limits, auth, log privacy, rollback and health checks before exposing any endpoint publicly. The separate museum lab client is not an ART HUNTER server.
