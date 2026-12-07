-- Preserve the unit price and effective date used when each sale line is added.
-- The migration runner wraps this file in a transaction. If an existing line
-- has no usable historical price, raise an error so operators can reconcile it
-- explicitly before retrying instead of silently changing historical totals.

ALTER TABLE public.salesdetail
    ADD COLUMN sale_detail_id BIGINT GENERATED ALWAYS AS IDENTITY,
    ADD COLUMN unitprice NUMERIC(10, 2),
    ADD COLUMN price_effdate DATE;

WITH resolved_prices AS (
    SELECT
        detail.sale_detail_id,
        historical_price.unitprice,
        historical_price.effdate
    FROM public.salesdetail AS detail
    JOIN public.sales AS sale
        ON sale.transno = detail.transno
    LEFT JOIN LATERAL (
        SELECT price.unitprice, price.effdate
        FROM public.pricehist AS price
        WHERE price.prodcode = detail.prodcode
          AND price.effdate <= sale.salesdate
          AND price.is_deleted = FALSE
        ORDER BY price.effdate DESC
        LIMIT 1
    ) AS historical_price ON TRUE
)
UPDATE public.salesdetail AS detail
SET
    unitprice = resolved_prices.unitprice,
    price_effdate = resolved_prices.effdate
FROM resolved_prices
WHERE resolved_prices.sale_detail_id = detail.sale_detail_id;

DO $$
DECLARE
    invalid_line_count BIGINT;
    sample_lines TEXT;
BEGIN
    SELECT COUNT(*)
    INTO invalid_line_count
    FROM public.salesdetail
    WHERE unitprice IS NULL
       OR unitprice <= 0
       OR price_effdate IS NULL;

    IF invalid_line_count > 0 THEN
        SELECT string_agg(
            format('%s/%s', transno, prodcode),
            ', '
            ORDER BY transno, prodcode
        )
        INTO sample_lines
        FROM (
            SELECT transno, prodcode
            FROM public.salesdetail
            WHERE unitprice IS NULL
               OR unitprice <= 0
               OR price_effdate IS NULL
            ORDER BY transno, prodcode
            LIMIT 10
        ) AS invalid_lines;

        RAISE EXCEPTION
            'Cannot snapshot prices for % salesdetail row(s); missing, null, or invalid active price history. Sample transno/prodcode: %. Reconcile price history or sales dates, then rerun migration 0030.',
            invalid_line_count,
            sample_lines;
    END IF;
END
$$;

ALTER TABLE public.salesdetail
    ALTER COLUMN unitprice SET NOT NULL,
    ALTER COLUMN price_effdate SET NOT NULL,
    ADD CONSTRAINT salesdetail_unitprice_positive
        CHECK (unitprice > 0);

DO $$
DECLARE
    old_primary_key TEXT;
BEGIN
    SELECT constraint_row.conname
    INTO old_primary_key
    FROM pg_constraint AS constraint_row
    WHERE constraint_row.conrelid = 'public.salesdetail'::regclass
      AND constraint_row.contype = 'p';

    IF old_primary_key IS NULL THEN
        RAISE EXCEPTION 'Cannot find the existing salesdetail primary key.';
    END IF;

    EXECUTE format(
        'ALTER TABLE public.salesdetail DROP CONSTRAINT %I',
        old_primary_key
    );
END
$$;

ALTER TABLE public.salesdetail
    ADD CONSTRAINT salesdetail_pkey PRIMARY KEY (sale_detail_id);

-- Replaces the transno-leading index previously provided by the composite PK;
-- keep sale lookups and the ON DELETE RESTRICT FK efficient.
CREATE INDEX IF NOT EXISTS idx_salesdetail_transno
    ON public.salesdetail (transno);

-- The line view now reads the immutable snapshot. Keep its existing columns in
-- place and append the new line identifier for backward-compatible consumers.
CREATE OR REPLACE VIEW public.vw_sales_line_amounts
WITH (security_invoker = true)
AS
SELECT
    sale.transno,
    sale.salesdate,
    sale.custno,
    customer.custname,
    sale.empno,
    CONCAT_WS(
        ' ',
        NULLIF(employee.firstname, ''),
        NULLIF(employee.lastname, '')
    ) AS salesperson_name,
    detail.prodcode,
    product.description AS product_description,
    detail.quantity,
    detail.price_effdate,
    detail.unitprice,
    CASE
        WHEN detail.unitprice IS NOT NULL AND detail.quantity IS NOT NULL
            THEN ROUND(detail.quantity * detail.unitprice, 2)
        ELSE NULL
    END AS line_amount,
    detail.sale_detail_id
FROM public.sales AS sale
JOIN public.salesdetail AS detail
    ON detail.transno = sale.transno
JOIN public.product AS product
    ON product.prodcode = detail.prodcode
LEFT JOIN public.customer AS customer
    ON customer.custno = sale.custno
LEFT JOIN public.employee AS employee
    ON employee.empno = sale.empno;

-- Totals count and sum each independently identified line, including multiple
-- entries for one product at different snapshots. The output shape is stable
-- for payment balances, reports, and existing API consumers.
CREATE OR REPLACE VIEW public.vw_sales_totals
WITH (security_invoker = true)
AS
WITH line_totals AS (
    SELECT
        transno,
        COUNT(*) AS line_item_count,
        COUNT(*) FILTER (
            WHERE unitprice IS NULL
        ) AS unpriced_line_count,
        COUNT(*) FILTER (
            WHERE quantity IS NULL
        ) AS missing_quantity_line_count,
        SUM(line_amount) AS calculated_total
    FROM public.vw_sales_line_amounts
    GROUP BY transno
)
SELECT
    sale.transno,
    sale.salesdate,
    sale.custno,
    customer.custname,
    sale.empno,
    CONCAT_WS(
        ' ',
        NULLIF(employee.firstname, ''),
        NULLIF(employee.lastname, '')
    ) AS salesperson_name,
    COALESCE(line_totals.line_item_count, 0) AS line_item_count,
    COALESCE(line_totals.unpriced_line_count, 0) AS unpriced_line_count,
    COALESCE(line_totals.missing_quantity_line_count, 0) AS missing_quantity_line_count,
    CASE
        WHEN COALESCE(line_totals.unpriced_line_count, 0) > 0
          OR COALESCE(line_totals.missing_quantity_line_count, 0) > 0
            THEN NULL
        ELSE COALESCE(line_totals.calculated_total, 0::NUMERIC)
    END AS sales_total,
    (
        COALESCE(line_totals.unpriced_line_count, 0) = 0
        AND COALESCE(line_totals.missing_quantity_line_count, 0) = 0
    ) AS total_is_complete
FROM public.sales AS sale
LEFT JOIN line_totals
    ON line_totals.transno = sale.transno
LEFT JOIN public.customer AS customer
    ON customer.custno = sale.custno
LEFT JOIN public.employee AS employee
    ON employee.empno = sale.empno;
