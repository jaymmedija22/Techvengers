-- S4-DBA-05: Protect sales transactions with details or payments.
-- Soft deletion changes sales metadata only; it never cascades to child rows.

ALTER TABLE public.sales
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.sales
    DROP CONSTRAINT IF EXISTS sales_deleted_at_consistency,
    ADD CONSTRAINT sales_deleted_at_consistency
        CHECK (
            (is_deleted = FALSE AND deleted_at IS NULL)
            OR (is_deleted = TRUE AND deleted_at IS NOT NULL)
        );

-- PostgreSQL's original default NO ACTION behavior already rejected parent
-- deletion when children existed. Make that immediate protection explicit.
ALTER TABLE public.salesdetail
    DROP CONSTRAINT IF EXISTS salesdetail_transno_fkey,
    DROP CONSTRAINT IF EXISTS fk_salesdetail_sales_delete_restrict,
    ADD CONSTRAINT fk_salesdetail_sales_delete_restrict
        FOREIGN KEY (transno)
        REFERENCES public.sales (transno)
        ON DELETE RESTRICT;

ALTER TABLE public.payment
    DROP CONSTRAINT IF EXISTS payment_transno_fkey,
    DROP CONSTRAINT IF EXISTS fk_payment_sales_delete_restrict,
    ADD CONSTRAINT fk_payment_sales_delete_restrict
        FOREIGN KEY (transno)
        REFERENCES public.sales (transno)
        ON DELETE RESTRICT;
