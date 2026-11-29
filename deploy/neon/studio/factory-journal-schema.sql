-- Additive migration for the dedicated xartists-studio database.
-- Never run at service startup; validate on disposable PostgreSQL first.
BEGIN;
CREATE TABLE public.xartists_factory_lots (
 id UUID PRIMARY KEY,
 wallet TEXT NOT NULL CHECK (wallet ~ '^erd1[0-9a-z]{58}$'),
 collection TEXT NOT NULL CHECK (collection ~ '^[A-Z0-9]{3,10}-[a-f0-9]{6}$'),
 archive_root TEXT NOT NULL CHECK (archive_root ~ '^bafyrei[a-z2-7]{53}$'),
 plan_sha256 TEXT NOT NULL CHECK (plan_sha256 ~ '^[a-f0-9]{64}$'),
 quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10000),
 royalties_bps INTEGER NOT NULL CHECK (royalties_bps BETWEEN 0 AND 1000),
 revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
 next_edition INTEGER NOT NULL DEFAULT 1 CHECK (next_edition >= 1 AND next_edition <= quantity + 1),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(wallet,collection,archive_root)
);
CREATE TABLE public.xartists_factory_editions (
 lot_id UUID NOT NULL REFERENCES public.xartists_factory_lots(id),
 edition INTEGER NOT NULL CHECK (edition BETWEEN 1 AND 10000),
 tx_data TEXT NOT NULL CHECK (length(tx_data) BETWEEN 15 AND 8192 AND tx_data LIKE 'ESDTNFTCreate@%'),
 PRIMARY KEY(lot_id,edition)
);
CREATE TABLE public.xartists_factory_attempts (
 lot_id UUID NOT NULL,
 edition INTEGER NOT NULL,
 attempt INTEGER NOT NULL CHECK (attempt BETWEEN 1 AND 100),
 started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 tx_hash TEXT UNIQUE CHECK (tx_hash ~ '^[a-f0-9]{64}$'),
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','transaction_confirmed','transaction_failed')),
 CHECK (status='pending' OR tx_hash IS NOT NULL),
 FOREIGN KEY (lot_id,edition) REFERENCES public.xartists_factory_editions(lot_id,edition),
 PRIMARY KEY(lot_id,edition,attempt)
);
CREATE UNIQUE INDEX xartists_factory_one_pending_per_lot ON public.xartists_factory_attempts(lot_id) WHERE status='pending';
CREATE UNIQUE INDEX xartists_factory_one_confirmation_per_edition ON public.xartists_factory_attempts(lot_id,edition) WHERE status='transaction_confirmed';
REVOKE ALL ON public.xartists_factory_lots,public.xartists_factory_editions,public.xartists_factory_attempts FROM PUBLIC;
COMMIT;
