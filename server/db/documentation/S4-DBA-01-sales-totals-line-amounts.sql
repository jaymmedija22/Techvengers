-- S4-DBA-01: Sales line amounts and transaction totals
-- Implementation views are created by:
-- server/db/migrations/0025_sales_line_amounts_and_totals.sql
-- Updated for snapshots by server/db/migrations/0030_salesdetail_price_snapshots.sql
--
-- New line prices are selected from the latest non-deleted price-history
-- record effective on or before the sales date, then stored on that line.
-- Later price-history edits do not change existing sale lines. Amounts are
-- rounded to two decimals. A transaction total is NULL and total_is_complete
-- is FALSE when any line has no effective price or has a NULL quantity.
--
-- Existing indexes support these lookups:
--   salesdetail PRIMARY KEY (sale_detail_id)
--   idx_salesdetail_transno (transno)
--   idx_salesdetail_prodcode_transno (prodcode, transno)
--   pricehist PRIMARY KEY (effdate, prodcode)
--   idx_pricehist_active_product_effdate (prodcode, effdate DESC)

-- 1. Detail lines, including product, customer, salesperson, price, and amount.
-- Replace the transaction number as needed.
SELECT
    transno,
    salesdate,
    custno,
    custname,
    empno,
    salesperson_name,
    sale_detail_id,
    prodcode,
    product_description,
    quantity,
    price_effdate,
    unitprice,
    line_amount
FROM public.vw_sales_line_amounts
WHERE transno = 'TR000001'
ORDER BY sale_detail_id;

-- 2. Transaction total and completeness status.
SELECT
    transno,
    salesdate,
    custno,
    custname,
    empno,
    salesperson_name,
    line_item_count,
    unpriced_line_count,
    missing_quantity_line_count,
    sales_total,
    total_is_complete
FROM public.vw_sales_totals
WHERE transno = 'TR000001';

-- 3. Transactions with multiple line items.
SELECT
    transno,
    salesdate,
    line_item_count,
    sales_total,
    total_is_complete
FROM public.vw_sales_totals
WHERE line_item_count > 1
ORDER BY salesdate DESC NULLS LAST, transno;

-- 4. Identify transactions that need price or quantity data corrected.
SELECT
    transno,
    salesdate,
    unpriced_line_count,
    missing_quantity_line_count
FROM public.vw_sales_totals
WHERE NOT total_is_complete
ORDER BY salesdate DESC NULLS LAST, transno;

-- 5. Inspect the indexed detail and effective-price lookup plan.
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM public.vw_sales_line_amounts
WHERE transno = 'TR000001';

-- 6. Cross-check each transaction total against its detail-line aggregates.
-- This query should return no rows.
WITH detail_totals AS (
    SELECT
        transno,
        COUNT(*) AS line_item_count,
        COUNT(*) FILTER (WHERE unitprice IS NULL) AS unpriced_line_count,
        COUNT(*) FILTER (WHERE quantity IS NULL) AS missing_quantity_line_count,
        SUM(line_amount) AS calculated_total
    FROM public.vw_sales_line_amounts
    GROUP BY transno
)
SELECT
    totals.transno,
    totals.sales_total,
    detail_totals.calculated_total
FROM public.vw_sales_totals AS totals
LEFT JOIN detail_totals
    ON detail_totals.transno = totals.transno
WHERE totals.line_item_count <> COALESCE(detail_totals.line_item_count, 0)
   OR totals.unpriced_line_count <> COALESCE(detail_totals.unpriced_line_count, 0)
   OR totals.missing_quantity_line_count <>
        COALESCE(detail_totals.missing_quantity_line_count, 0)
   OR totals.sales_total IS DISTINCT FROM CASE
        WHEN COALESCE(detail_totals.unpriced_line_count, 0) > 0
          OR COALESCE(detail_totals.missing_quantity_line_count, 0) > 0
            THEN NULL
        ELSE COALESCE(detail_totals.calculated_total, 0::NUMERIC)
   END;
