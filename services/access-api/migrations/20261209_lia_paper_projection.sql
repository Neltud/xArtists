-- Additive operator-reviewed migration; not applied automatically.
-- No funds, wallet delegation or execution authorizations.
BEGIN;
CREATE TABLE IF NOT EXISTS public.xa_lia_paper_projections (
  account_id uuid PRIMARY KEY REFERENCES public.xa_user_accounts(id) ON DELETE CASCADE,
  revision bigint NOT NULL CHECK (revision > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'
    AND snapshot->>'mode' = 'paper_reference'
    AND snapshot->'paper_only' = 'true'::jsonb
    AND snapshot->'actionable' = 'false'::jsonb),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.xa_lia_paper_projections FROM PUBLIC;
COMMIT;
