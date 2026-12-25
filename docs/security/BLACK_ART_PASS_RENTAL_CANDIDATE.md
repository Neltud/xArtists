# Black Art Pass — eligibility candidate for gallery wall and advertising rentals

State: **read-only / default OFF / no reservation or payment authority**.

## Canonical pass

The main commit `2aed1245db40003a453fc2da0aa3f3483685b5c0` identifies the BlackArtPass (ArtPassSFT) as the exact MultiversX mainnet identifier `ASFT-a6273a-01`, collection `ASFT-a6273a`, nonce 1, in `apps/frontend/src/components/market/FeaturedArtGallery.tsx` and `apps/frontend/src/lib/verifiedMarketplaceBuy.mjs`. An arbitrary nonce in the collection is not assumed to be the same pass. No individual wallet was looked up to build or test this candidate.

## Eligibility request (not a booking)

`POST /v1/rental/eligibility`, JSON object containing exactly one placement:

```json
{"placement":"gallery_wall"}
```

or `"advertising"`. The existing wallet login session must be obtained through the signed SIWX challenge and the Access API issuer; the request uses its existing bearer token. No wallet address, token ID, balance, price, date, advertising text or claimed ownership is accepted from the request. An email-only session or legacy unsigned SAMPLE token cannot pass this gate.

The server checks the issuer, signature/expiry, wallet-proof flag and checksum, then reads the fixed official mainnet account NFT endpoint for that authenticated address and the exact pass ID. It accepts a matching collection and strictly positive decimal-string balance, rejects conflicting optional fields, and never relies on a frontend list, pasted transaction or cached positive result. Missing/zero holdings deny access; timeout, throttling, malformed or unavailable evidence fails closed. The API is an account indexer, not final settlement proof.

A successful response means only **eligible to request** a placement. It includes `draft.status=not_reserved`, `recheck_required=true`, and `reservation_created/rental_active/payment_enabled/executable=false`. There is no slot ID, availability promise, amount, order, persistent claim, new wallet signature request, or lease. Use the same verified wallet and recheck ownership against current state if a later service actually processes a booking.

The server route is default OFF behind `BLACK_ART_PASS_RENTAL_ELIGIBILITY_ENABLED=1`; this document does not set that variable or deploy the service. Its read-only checks require SIWX and the existing valid wallet session signing configuration.

## Before actual rentals

The existing `venueRental.ts` catalogue and `useVenueRentTx.ts` paper/contract code-hash gates do not implement authoritative rental inventory or a holder-only contract policy. Do not equate this candidate with enforcement of any historical contract. A production rental must have approved wall/advertisement inventory and rights, server-owned prices and availability, atomic non-overlapping reservation/expiry, current ownership recheck, and audited wallet/payment/settlement gates. Those are outside this candidate. No existing checkout or contract was enabled.
