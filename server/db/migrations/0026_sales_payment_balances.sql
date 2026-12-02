-- S4-DBA-02: Calculate receivable balances without multiplying sale lines by
-- payment records. Payment rows are aggregated once per transaction first.

CREATE INDEX IF NOT EXISTS idx_payment_transno
    ON public.payment (transno);

CREATE OR REPLACE VIEW public.vw_sales_transaction_balances
WITH (security_invoker = true)
AS
WITH payment_totals AS (
    SELECT
        p.transno,
        COUNT(*) AS payment_count,
        COUNT(*) FILTER (WHERE p.amount IS NULL) AS missing_amount_count,
        SUM(p.amount) AS calculated_payments
    FROM public.payment AS p
    GROUP BY p.transno
)
SELECT
    sales.transno,
    sales.salesdate,
    sales.custno,
    sales.custname,
    sales.empno,
    sales.salesperson_name,
    sales.line_item_count,
    sales.sales_total,
    sales.total_is_complete AS sales_total_is_complete,
    COALESCE(payments.payment_count, 0) AS payment_count,
    COALESCE(payments.missing_amount_count, 0) AS missing_payment_amount_count,
    CASE
        WHEN COALESCE(payments.missing_amount_count, 0) > 0
            THEN NULL
        ELSE COALESCE(payments.calculated_payments, 0::NUMERIC)
    END AS payments_received,
    CASE
        WHEN NOT sales.total_is_complete
          OR COALESCE(payments.missing_amount_count, 0) > 0
            THEN NULL
        ELSE sales.sales_total - COALESCE(payments.calculated_payments, 0::NUMERIC)
    END AS outstanding_balance,
    (
        sales.total_is_complete
        AND COALESCE(payments.missing_amount_count, 0) = 0
    ) AS balance_is_complete
FROM public.vw_sales_totals AS sales
LEFT JOIN payment_totals AS payments
    ON payments.transno = sales.transno;

CREATE OR REPLACE VIEW public.vw_customer_balances
WITH (security_invoker = true)
AS
WITH customer_totals AS (
    SELECT
        balances.custno,
        COUNT(*) AS transaction_count,
        COUNT(*) FILTER (WHERE NOT balances.sales_total_is_complete)
            AS incomplete_sales_count,
        COUNT(*) FILTER (WHERE balances.missing_payment_amount_count > 0)
            AS incomplete_payment_count,
        SUM(balances.sales_total) AS calculated_sales,
        SUM(balances.payments_received) AS calculated_payments,
        SUM(balances.outstanding_balance) AS calculated_balance
    FROM public.vw_sales_transaction_balances AS balances
    GROUP BY balances.custno
)
SELECT
    customer.custno,
    customer.custname,
    COALESCE(totals.transaction_count, 0) AS transaction_count,
    COALESCE(totals.incomplete_sales_count, 0) AS incomplete_sales_count,
    COALESCE(totals.incomplete_payment_count, 0) AS incomplete_payment_count,
    CASE
        WHEN COALESCE(totals.incomplete_sales_count, 0) > 0
            THEN NULL
        ELSE COALESCE(totals.calculated_sales, 0::NUMERIC)
    END AS total_sales,
    CASE
        WHEN COALESCE(totals.incomplete_payment_count, 0) > 0
            THEN NULL
        ELSE COALESCE(totals.calculated_payments, 0::NUMERIC)
    END AS total_payments_received,
    CASE
        WHEN COALESCE(totals.incomplete_sales_count, 0) > 0
          OR COALESCE(totals.incomplete_payment_count, 0) > 0
            THEN NULL
        ELSE COALESCE(totals.calculated_balance, 0::NUMERIC)
    END AS outstanding_balance,
    (
        COALESCE(totals.incomplete_sales_count, 0) = 0
        AND COALESCE(totals.incomplete_payment_count, 0) = 0
    ) AS balance_is_complete
FROM public.customer AS customer
LEFT JOIN customer_totals AS totals
    ON totals.custno = customer.custno;
