/**
 * Legacy Stripe card checkout for Genesis NFT packs is retired.
 * EUR service subscriptions use their own separately gated billing path.
 * API configuration and a publishable key do not certify a payment or mint.
 */

import type { PackId } from '../config/agentPacks'

export type StripeCheckoutSessionRequest = {
  pack_id: PackId
  buyer_address: string
  success_url?: string
  cancel_url?: string
  currency?: 'eur' | 'usd'
}

export type StripeCheckoutSessionResponse = {
  id?: string
  url?: string
  status?: string
}

export function getAccessApiBase(): string {
  return ((import.meta.env.VITE_ACCESS_API_BASE as string | undefined) || '').replace(/\/$/, '')
}

export function getStripePublishableKey(): string | undefined {
  const k = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined
  return k?.trim() || undefined
}

export function isStripeConfigured(): boolean {
  // Legacy pack checkout is closed independently of backend configuration.
  return false
}

/** Optional per-pack Payment Links from Stripe Dashboard — not used for checkout (fail-closed). */
export function getStripePaymentLink(packId: PackId): string | undefined {
  const map: Record<PackId, string | undefined> = {
    pulse: import.meta.env.VITE_STRIPE_PAYMENT_LINK_PULSE as string | undefined,
    yield: import.meta.env.VITE_STRIPE_PAYMENT_LINK_YIELD as string | undefined,
    sentinel: import.meta.env.VITE_STRIPE_PAYMENT_LINK_SENTINEL as string | undefined,
  }
  const url = map[packId]?.trim()
  return url || undefined
}

export function buildPackSuccessUrl(packId?: PackId, origin = window.location.origin): string {
  const base = import.meta.env.BASE_URL || '/'
  const q = new URLSearchParams({ paid: '1' })
  if (packId) q.set('pack', packId)
  return `${origin}${base}#/my-packs?${q.toString()}`
}

export function buildPackCancelUrl(origin = window.location.origin): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${origin}${base}#/my-packs?cancelled=1`
}

/** Legacy contract kept for callers, but never sends a checkout request. */
export async function createStripeCheckoutSession(
  _body: StripeCheckoutSessionRequest
): Promise<StripeCheckoutSessionResponse> {
  throw new Error('stripe_legacy_pack_checkout_disabled')
}

/** Legacy contract kept for callers, but never redirects. */
export async function startStripeCardPayment(_opts: {
  packId: PackId
  buyerAddress: string
}): Promise<'redirect' | 'unavailable'> {
  return 'unavailable'
}
