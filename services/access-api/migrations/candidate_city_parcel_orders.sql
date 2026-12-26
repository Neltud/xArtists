-- CANDIDATE ONLY. No runtime application or production activation.
-- Server authenticates the wallet, reserves a parcel atomically, fixes price
-- and receiver, validates fresh finalized mainnet receipt, and then separately
-- reconciles NFT ownership. Never use a client-supplied receipt as a sale.
CREATE TABLE IF NOT EXISTS city_parcel_orders_candidate (
 order_id text PRIMARY KEY, parcel_id text NOT NULL CHECK (parcel_id IN ('parcel-free-1','parcel-free-2','parcel-free-3')),
 buyer_wallet text NOT NULL, receiver_wallet text NOT NULL,
 amount_atomic numeric(41,0) NOT NULL CHECK(amount_atomic>0),
 issued_at timestamptz NOT NULL, expires_at timestamptz NOT NULL CHECK(expires_at>issued_at),
 receipt_hash char(64) UNIQUE,
 status text NOT NULL CHECK(status IN ('reserved','receipt_candidate','delivered','expired','manual_review'))
);
CREATE UNIQUE INDEX IF NOT EXISTS city_parcel_candidate_active_unique
 ON city_parcel_orders_candidate(parcel_id) WHERE status IN ('reserved','receipt_candidate','delivered','manual_review');
CREATE TABLE IF NOT EXISTS city_parcel_titles_candidate (
 parcel_id text PRIMARY KEY, order_id text UNIQUE NOT NULL REFERENCES city_parcel_orders_candidate(order_id),
 owner_wallet text NOT NULL, title_nft_identifier text UNIQUE NOT NULL, verified_at timestamptz NOT NULL
);
-- An actual title is only recorded after independent verification of the on-chain
-- NFT owner and collection, in a DB transaction. A late/mismatched payment goes
-- to manual review; no automatic second sale, refund, mint or entitlement.
