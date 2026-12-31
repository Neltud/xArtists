// Research-only quote and recovery model for xArtists. No RPC, wallet, signing or execution.
// All providers, assets, quotes and events are injected synthetic fixtures.
const NETWORKS = new Set(['mvx:T', 'eip155:43113', 'eip155:11155111', 'solana:devnet', 'bitcoin:regtest', 'stellar:testnet']);
const KINDS = new Set(['swap', 'bridge', 'payment']);
const MAX_AGE_MS = 15_000;
const MAX_TTL_MS = 60_000;

function requireTrue(condition, reason) {
  if (!condition) throw new Error(reason);
}
function natural(n) {
  return typeof n === 'bigint' && n >= 0n;
}
function identity(asset) {
  requireTrue(asset && NETWORKS.has(asset.chain), 'unknown network');
  requireTrue(typeof asset.id === 'string' && /^[A-Za-z0-9:_-]{1,120}$/.test(asset.id), 'invalid asset id');
  requireTrue(Number.isInteger(asset.decimals) && asset.decimals >= 0 && asset.decimals <= 18, 'invalid decimals');
  return JSON.stringify([asset.chain, asset.id, asset.decimals]);
}
function account(a) {
  requireTrue(a && NETWORKS.has(a.chain), 'unknown account network');
  // Opaque fixture identifier, never real address validation or proof of ownership.
  requireTrue(typeof a.fixtureId === 'string' && /^mock-[a-z0-9-]{1,60}$/.test(a.fixtureId), 'nonfixture account');
  return JSON.stringify([a.chain, a.fixtureId]);
}
export function evaluatePaperRoute(route, policy, now) {
  requireTrue(route && policy && Number.isSafeInteger(now) && now >= 0, 'bad request');
  requireTrue(route.environment === 'synthetic', 'not synthetic');
  requireTrue(route.kind === 'swap', 'separate workflow required');
  requireTrue(Number.isSafeInteger(route.observedAt) && route.observedAt <= now &&
    now - route.observedAt <= MAX_AGE_MS && route.observedAt >= 0, 'stale or future quote');
  requireTrue(Number.isSafeInteger(route.expiresAt) && route.expiresAt > now &&
    route.expiresAt > route.observedAt &&
    route.expiresAt - route.observedAt <= MAX_TTL_MS, 'invalid expiry');
  requireTrue(natural(route.amountIn) && route.amountIn > 0n &&
    natural(route.minOut) && route.minOut > 0n, 'invalid amount');
  requireTrue(natural(policy.requiredMinOut) && policy.requiredMinOut > 0n && route.minOut >= policy.requiredMinOut, 'minimum below policy');
  requireTrue(identity(route.assetIn) === identity(policy.assetIn) &&
    identity(route.assetOut) === identity(policy.assetOut), 'asset mismatch');
  requireTrue(route.amountIn === policy.amountIn, 'input mismatch');
  requireTrue(account(route.sender) === account(policy.sender) &&
    account(route.receiver) === account(policy.receiver), 'account mismatch');
  requireTrue(route.sender.chain === route.assetIn.chain &&
    route.receiver.chain === route.assetOut.chain, 'account network mismatch');
  requireTrue(Array.isArray(route.legs) && route.legs.length > 0 && route.legs.length <= 6, 'invalid legs');
  requireTrue(Array.isArray(policy.allowedLanes), 'missing lane allowlist');
  let current = route.assetIn;
  let amount = route.amountIn;
  let guaranteed = route.amountIn;
  for (const leg of route.legs) {
    requireTrue(leg && KINDS.has(leg.kind) && leg.kind !== 'payment', 'invalid swap leg');
    requireTrue(identity(current) === identity(leg.assetIn), 'discontinuous assets');
    requireTrue(leg.amountIn === amount, 'discontinuous quote');
    // No implicit cross-chain settlement. A bridge must have a distinct, approved directional lane.
    requireTrue(leg.kind === 'bridge' ? leg.assetIn.chain !== leg.assetOut.chain :
      leg.assetIn.chain === leg.assetOut.chain, 'invalid network transition');
    const lane = JSON.stringify([leg.provider, leg.kind, identity(leg.assetIn), identity(leg.assetOut)]);
    requireTrue(policy.allowedLanes.includes(lane), 'unapproved lane');
    requireTrue(natural(leg.amountOut) && leg.amountOut > 0n &&
      natural(leg.minOut) && leg.minOut > 0n && leg.minOut <= leg.amountOut, 'invalid outputs');
    // Quotes model guaranteed bounds only; a subsequent leg cannot require more than prior minOut.
    requireTrue(leg.amountIn <= guaranteed, 'downstream input exceeds guaranteed amount');
    current = leg.assetOut;
    amount = leg.minOut;
    guaranteed = leg.minOut;
  }
  requireTrue(identity(current) === identity(route.assetOut) && guaranteed >= route.minOut, 'bad final minimum');
  return Object.freeze({ result: 'paper-valid', executable: false, quotedMinimum: route.minOut });
}

export function laneKey(provider, kind, assetIn, assetOut) {
  return JSON.stringify([provider, kind, identity(assetIn), identity(assetOut)]);
}

// Offline asynchronous event/recovery state model. A "finalized" event is a fixture,
// not verified chain evidence. No automatic refunds, retransmissions, or compensation.
export function initialPaperState(intent) {
  requireTrue(typeof intent === 'string' && /^mock-[a-z0-9-]{1,60}$/.test(intent), 'invalid intent');
  return { intent, status: 'awaiting-source', seen: new Map(), applied: 0 };
}
export function applyPaperEvent(state, e) {
  requireTrue(e && e.environment === 'synthetic' && e.intent === state.intent &&
    typeof e.id === 'string' && /^mock-[a-z0-9-]{1,80}$/.test(e.id), 'event mismatch');
  requireTrue(typeof e.type === 'string', 'invalid event');
  if (state.seen.has(e.id)) {
    requireTrue(state.seen.get(e.id) === e.type, 'conflicting event id');
    return state;
  }
  const transitions = {
    'awaiting-source': {'source-finalized': 'awaiting-destination', 'timeout': 'reconcile'},
    'awaiting-destination': {'destination-finalized': 'paper-complete', 'timeout': 'reconcile', 'failed': 'reconcile', 'source-reorg': 'reconcile'},
    'paper-complete': {'source-reorg': 'reconcile', 'destination-reorg': 'reconcile'},
    'reconcile': {}
  };
  // Unknown/out-of-order and terminal events do not advance or mark paid.
  requireTrue(Object.hasOwn(transitions[state.status] || {}, e.type), 'event out of order or unsupported');
  const status = transitions[state.status][e.type];
  return { ...state, status, seen: new Map([...state.seen, [e.id, e.type]]),
    applied: state.applied + (status === 'paper-complete' ? 1 : 0) };
}
