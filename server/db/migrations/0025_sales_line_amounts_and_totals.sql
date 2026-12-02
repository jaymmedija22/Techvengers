-- S4-DBA-01: Resolve sale-line prices and calculate transaction totals.
-- Prices are selected from active price history as of the sales date.

CREATE OR REPLACE VIEW public.vw_sales_line_amounts
WITH (security_invoker = true)
AS
SELECT
    s.transno,
    s.salesdate,
    s.custno,
    c.custname,
    s.empno,
    CONCAT_WS(
        ' ',
        NULLIF(e.firstname, ''),
        NULLIF(e.lastname, '')
    ) AS salesperson_name,
    sd.prodcode,
    p.description AS product_description,
    sd.quantity,
    price.effdate AS price_effdate,
    price.unitprice,
    CASE
        WHEN price.unitprice IS NOT NULL AND sd.quantity IS NOT NULL
            THEN ROUND(sd.quantity * price.unitprice, 2)
        ELSE NULL
    END AS line_amount
FROM public.sales AS s
JOIN public.salesdetail AS sd
    ON sd.transno = s.transno
JOIN public.product AS p
    ON p.prodcode = sd.prodcode
LEFT JOIN public.customer AS c
    ON c.custno = s.custno
LEFT JOIN public.employee AS e
    ON e.empno = s.empno
LEFT JOIN LATERAL (
    SELECT
        ph.effdate,
        ph.unitprice
    FROM public.pricehist AS ph
    WHERE ph.prodcode = sd.prodcode
      AND ph.effdate <= s.salesdate
      AND ph.is_deleted = FALSE
    ORDER BY ph.effdate DESC
    LIMIT 1
) AS price ON TRUE;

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
    s.transno,
    s.salesdate,
    s.custno,
    c.custname,
    s.empno,
    CONCAT_WS(
        ' ',
        NULLIF(e.firstname, ''),
        NULLIF(e.lastname, '')
    ) AS salesperson_name,
    COALESCE(lt.line_item_count, 0) AS line_item_count,
    COALESCE(lt.unpriced_line_count, 0) AS unpriced_line_count,
    COALESCE(lt.missing_quantity_line_count, 0) AS missing_quantity_line_count,
    CASE
        WHEN COALESCE(lt.unpriced_line_count, 0) > 0
          OR COALESCE(lt.missing_quantity_line_count, 0) > 0
            THEN NULL
        ELSE COALESCE(lt.calculated_total, 0::NUMERIC)
    END AS sales_total,
    (
        COALESCE(lt.unpriced_line_count, 0) = 0
        AND COALESCE(lt.missing_quantity_line_count, 0) = 0
    ) AS total_is_complete
FROM public.sales AS s
LEFT JOIN line_totals AS lt
    ON lt.transno = s.transno
LEFT JOIN public.customer AS c
    ON c.custno = s.custno
LEFT JOIN public.employee AS e
    ON e.empno = s.empno;
