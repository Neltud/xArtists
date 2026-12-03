# Culture City — game lab
Original urban open-world game about culture, creativity and technology. No GTA assets, names or maps are reused.

## Prototype 01
Run Vite from `apps/frontend` and visit `/game/`. The public game files live in `apps/frontend/public/game/` and are copied into the canonical Pages build. Keyboard arrows/ZQSD/WASD and touch controls; E interacts, F enters/exits the vehicle. Three original educational quests grant 100 local XP each. Local browser storage is not authoritative. No wallet, token, payment or external asset required.

## Next milestone
- Third-person 3D vertical slice, original violet visual identity, one walkable district and a driveable vehicle.
- Authoritative multiplayer room server, server-side collision and XP validation, input rate limits, reconnect and abuse controls.
- xOrus quest guide using reviewed, attributed culture content; isolate generated content from rewards and wallet operations.
- Optional MultiversX ownership verification after sign-in; keep gameplay free of on-chain transactions and avoid redeemable local XP.
- Integrate Creator Studio for user-created art with rights checks, moderation and opt-in NFT mint.

## Akash deployment plan (not deployed)
Use a pinned container image for the game room service, expose only the HTTPS/WebSocket gateway, initially one replica with an external backed-up database. Begin sizing at 1 CPU, 1 GiB memory, 1 GiB ephemeral storage; benchmark before selecting a provider. Set the actual SDL price cap after checking bids and obtain budget approval before leasing. Never publish wallet keys, private database credentials, or AI provider keys. GPU inference is a separate optional service, not required for gameplay. See https://akash.network/docs/developers/deployment/akash-sdl/ and advanced features for WebSockets and persistent storage.

## Release gate
Real browser desktop/mobile smoke test, accessibility checks, CI, review deployment routing and rollback. For multiplayer add load tests, authentication, backup restore, rate limits and provider health checks. This prototype does not constitute a 3D or multiplayer release.
