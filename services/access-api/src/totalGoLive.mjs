/**
 * Answer to "go live total".
 *
 * Discovery GO is not commerce. Closing the Pages/API SHA gap is not commerce.
 * A ready orders table is not a payment. A studio schema is not a mint.
 * Caller-supplied YES flags are ignored. This module is not an HTTP route.
 * No network. No invented price. No APY. No FX.
 */
import { deskVerdict } from './deskVerdict.mjs'

const LOCK = Object.freeze({
  answer: 'NO',
  total_go_live: 'NO',
  commerce: 'NO',
  execution: 'NO',
  signing: 'NO',
  rebalance: 'NO',
  onramp: 'NO',
  mint_live: 'NO',
  execution_authorized: false,
  signing_authorized: false,
  rebalance_authorized: false,
  commerce_go: false,
  commerce_announcement_authorized: false,
  lia_live_trading_authorized: false,
  onramp_authorized: false,
  mint_live_authorized: false,
  assisted_post_authorized: false,
  usable_as_fill: false,
  usable_as_yield: false,
  payments_enabled: false,
  trading_enabled: false,
  sha_alignment_authorizes_commerce: false,
  orders_table_is_payment: false,
  studio_schema_is_mint: false,
})

function publication(identity) {
  if (identity === 'DRIFT') return 'align_api_sha_to_pages_is_not_commerce'
  if (identity === 'CLOSED') return 'identity_closed_commerce_still_no'
  return 'identity_unmeasured_not_proof'
}

export function totalGoLive({ utterance, pages, health, studio, orders, forced } = {}) {
  const desk = deskVerdict({
    utterance: typeof utterance === 'string' ? utterance : 'go live total',
    pages,
    health,
  })
  const notes = [...desk.notes]
  if (forced != null) notes.push('forced_flags_ignored')

  let studioHttp = null
  if (studio && typeof studio === 'object' && !Array.isArray(studio)) {
    studioHttp = Number.isInteger(studio.http_status) ? studio.http_status : null
    if (studio.table_ready === true || studio.schema_ready === true) {
      notes.push('studio_ready_is_not_an_authorization')
    }
    if (studio.http_status === 503 || studio.table_ready === false) {
      notes.push('studio_store_not_ready')
    }
  }

  let ordersTableReady = null
  if (orders && typeof orders === 'object' && !Array.isArray(orders)) {
    ordersTableReady = orders.table_ready === true
    if (orders.table_ready === true) notes.push('orders_table_is_not_a_payment')
  }

  return {
    phrase: 'go_live_total',
    assessed: true,
    discovery_public: desk.discovery_public,
    identity: desk.identity,
    same_sha: desk.same_sha,
    paper_terminal: 'LOCAL_ONLY',
    release_version: desk.release_version,
    pages_sha: desk.pages_sha,
    pages_built_at: desk.pages_built_at,
    api_sha: desk.api_sha,
    intent_error: desk.intent_error,
    echoed: false,
    next_publication: publication(desk.identity),
    studio_http: studioHttp,
    orders_table_ready: ordersTableReady,
    notes,
    blocks_total: desk.blocks_total,
    ignored_force: forced == null ? null : 'present_and_ignored',
    ...LOCK,
  }
}
