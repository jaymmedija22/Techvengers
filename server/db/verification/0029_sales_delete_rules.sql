-- Verify sales deletion rules without retaining changes to application data.
-- Run with psql --set ON_ERROR_STOP=1 --file this-file.sql --dbname <test-db>.
BEGIN;

CREATE TEMP TABLE sales_delete_test_parent (
    transno VARCHAR(8) PRIMARY KEY,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    CHECK (
        (is_deleted = FALSE AND deleted_at IS NULL)
        OR (is_deleted = TRUE AND deleted_at IS NOT NULL)
    )
);

CREATE TEMP TABLE sales_delete_test_detail (
    transno VARCHAR(8) NOT NULL
        REFERENCES sales_delete_test_parent (transno) ON DELETE RESTRICT
);

CREATE TEMP TABLE sales_delete_test_payment (
    transno VARCHAR(8) NOT NULL
        REFERENCES sales_delete_test_parent (transno) ON DELETE RESTRICT
);

DO $$
DECLARE
    v_sale_with_detail VARCHAR(8);
    v_sale_with_payment VARCHAR(8);
    v_detail_count BIGINT;
    v_payment_count BIGINT;
    v_original_is_deleted BOOLEAN;
    v_original_deleted_at TIMESTAMPTZ;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.salesdetail'::regclass
          AND conname = 'fk_salesdetail_sales_delete_restrict'
          AND contype = 'f'
          AND confdeltype = 'r'
    ) THEN
        RAISE EXCEPTION 'Sale-detail foreign key is not ON DELETE RESTRICT';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.payment'::regclass
          AND conname = 'fk_payment_sales_delete_restrict'
          AND contype = 'f'
          AND confdeltype = 'r'
    ) THEN
        RAISE EXCEPTION 'Payment foreign key is not ON DELETE RESTRICT';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.salesdetail AS detail
        LEFT JOIN public.sales AS sale ON sale.transno = detail.transno
        WHERE sale.transno IS NULL
    ) THEN
        RAISE EXCEPTION 'Orphaned sale details exist';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.payment AS payment
        LEFT JOIN public.sales AS sale ON sale.transno = payment.transno
        WHERE payment.transno IS NOT NULL
          AND sale.transno IS NULL
    ) THEN
        RAISE EXCEPTION 'Orphaned payments exist';
    END IF;

    SELECT sale.transno
    INTO v_sale_with_detail
    FROM public.sales AS sale
    JOIN public.salesdetail AS detail ON detail.transno = sale.transno
    ORDER BY sale.transno
    LIMIT 1;

    IF v_sale_with_detail IS NULL THEN
        RAISE EXCEPTION 'Verification requires a sale with at least one detail';
    END IF;

    BEGIN
        DELETE FROM public.sales WHERE transno = v_sale_with_detail;
        RAISE EXCEPTION 'Expected sale-detail deletion to be rejected'
            USING ERRCODE = 'P0001';
    EXCEPTION
        WHEN foreign_key_violation THEN
            NULL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM public.sales WHERE transno = v_sale_with_detail
    ) THEN
        RAISE EXCEPTION 'Sale with details was unexpectedly deleted';
    END IF;

    SELECT sale.transno
    INTO v_sale_with_payment
    FROM public.sales AS sale
    JOIN public.payment AS payment ON payment.transno = sale.transno
    ORDER BY sale.transno
    LIMIT 1;

    IF v_sale_with_payment IS NULL THEN
        RAISE EXCEPTION 'Verification requires a sale with at least one payment';
    END IF;

    BEGIN
        DELETE FROM public.sales WHERE transno = v_sale_with_payment;
        RAISE EXCEPTION 'Expected payment deletion to be rejected'
            USING ERRCODE = 'P0001';
    EXCEPTION
        WHEN foreign_key_violation THEN
            NULL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM public.sales WHERE transno = v_sale_with_payment
    ) THEN
        RAISE EXCEPTION 'Sale with payments was unexpectedly deleted';
    END IF;

    SELECT sale.transno, sale.is_deleted, sale.deleted_at
    INTO v_sale_with_detail, v_original_is_deleted, v_original_deleted_at
    FROM public.sales AS sale
    WHERE sale.transno = v_sale_with_detail
    FOR UPDATE;

    SELECT COUNT(*) INTO v_detail_count
    FROM public.salesdetail WHERE transno = v_sale_with_detail;
    SELECT COUNT(*) INTO v_payment_count
    FROM public.payment WHERE transno = v_sale_with_detail;

    UPDATE public.sales
    SET is_deleted = TRUE, deleted_at = COALESCE(v_original_deleted_at, NOW())
    WHERE transno = v_sale_with_detail;

    IF NOT EXISTS (
        SELECT 1
        FROM public.sales
        WHERE transno = v_sale_with_detail
          AND is_deleted = TRUE
          AND deleted_at IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Soft-deleted sale state was not recorded';
    END IF;

    IF (SELECT COUNT(*) FROM public.salesdetail
        WHERE transno = v_sale_with_detail) <> v_detail_count
       OR (SELECT COUNT(*) FROM public.payment
           WHERE transno = v_sale_with_detail) <> v_payment_count THEN
        RAISE EXCEPTION 'Soft deletion changed related sale records';
    END IF;

    UPDATE public.sales
    SET is_deleted = v_original_is_deleted,
        deleted_at = v_original_deleted_at
    WHERE transno = v_sale_with_detail;

    IF (SELECT COUNT(*) FROM public.salesdetail
        WHERE transno = v_sale_with_detail) <> v_detail_count
       OR (SELECT COUNT(*) FROM public.payment
           WHERE transno = v_sale_with_detail) <> v_payment_count THEN
        RAISE EXCEPTION 'Restoring the sale changed related sale records';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.sales
        WHERE transno = v_sale_with_detail
          AND (
              is_deleted IS DISTINCT FROM v_original_is_deleted
              OR deleted_at IS DISTINCT FROM v_original_deleted_at
          )
    ) THEN
        RAISE EXCEPTION 'Restoring the sale did not restore its original state';
    END IF;

    INSERT INTO sales_delete_test_parent (transno)
    VALUES ('TEST0001'), ('TEST0002'), ('TEST0003');
    INSERT INTO sales_delete_test_detail (transno) VALUES ('TEST0001');
    INSERT INTO sales_delete_test_payment (transno) VALUES ('TEST0002');

    BEGIN
        DELETE FROM sales_delete_test_parent WHERE transno = 'TEST0001';
        RAISE EXCEPTION 'Expected test sale-detail deletion to be rejected'
            USING ERRCODE = 'P0001';
    EXCEPTION
        WHEN foreign_key_violation THEN
            NULL;
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sales_delete_test_parent
        WHERE transno = 'TEST0001'
    ) THEN
        RAISE EXCEPTION 'Test sale with details was unexpectedly deleted';
    END IF;

    BEGIN
        DELETE FROM sales_delete_test_parent WHERE transno = 'TEST0002';
        RAISE EXCEPTION 'Expected test payment deletion to be rejected'
            USING ERRCODE = 'P0001';
    EXCEPTION
        WHEN foreign_key_violation THEN
            NULL;
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM sales_delete_test_parent
        WHERE transno = 'TEST0002'
    ) THEN
        RAISE EXCEPTION 'Test sale with payment was unexpectedly deleted';
    END IF;

    UPDATE sales_delete_test_parent
    SET is_deleted = TRUE, deleted_at = NOW()
    WHERE transno IN ('TEST0001', 'TEST0002');
    UPDATE sales_delete_test_parent
    SET is_deleted = FALSE, deleted_at = NULL
    WHERE transno IN ('TEST0001', 'TEST0002');

    IF (SELECT COUNT(*) FROM sales_delete_test_detail
        WHERE transno = 'TEST0001') <> 1
       OR (SELECT COUNT(*) FROM sales_delete_test_payment
           WHERE transno = 'TEST0002') <> 1 THEN
        RAISE EXCEPTION 'Test soft delete/restore changed child records';
    END IF;

    DELETE FROM sales_delete_test_parent WHERE transno = 'TEST0003';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Unreferenced sale could not be deleted';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM sales_delete_test_parent
        WHERE transno = 'TEST0003'
    ) THEN
        RAISE EXCEPTION 'Unreferenced test sale was not deleted';
    END IF;
END;
$$;

ROLLBACK;
