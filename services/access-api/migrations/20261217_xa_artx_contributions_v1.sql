-- ARTX internal pilot schema. Review and apply only to an approved disposable database.
-- Not a payment ledger, no token amounts, no automatic approval or issuance.
BEGIN;
CREATE TABLE xa_artx_contributions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES xa_user_accounts(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('artwork','exhibition','education','translation','accessibility','curation')),
  evidence_digest TEXT NOT NULL UNIQUE CHECK (evidence_digest ~ '^[0-9a-f]{64}$'),
  rights_digest TEXT NOT NULL CHECK (rights_digest ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  review_state TEXT NOT NULL DEFAULT 'pending' CHECK (review_state IN ('pending','verified','rejected')),
  reviewer_id UUID REFERENCES xa_user_accounts(id) ON DELETE RESTRICT,
  review_digest TEXT CHECK (review_digest ~ '^[0-9a-f]{64}$'),
  reviewed_at TIMESTAMPTZ,
  CHECK (reviewer_id IS NULL OR reviewer_id <> account_id),
  CHECK ((review_state = 'pending' AND reviewer_id IS NULL AND review_digest IS NULL AND reviewed_at IS NULL)
    OR (review_state IN ('verified','rejected') AND reviewer_id IS NOT NULL AND review_digest IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE INDEX xa_artx_contributions_account_idx ON xa_artx_contributions(account_id,created_at DESC,id);
COMMIT;
