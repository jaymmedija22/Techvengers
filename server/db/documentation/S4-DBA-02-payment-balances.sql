-- S4-DBA-02: Payment balances per transaction and customer
-- Views and the payment lookup index are created by:
-- server/db/migrations/0026_sales_payment_balances.sql
--
-- Business rules:
-- * The current sales schema has no sales soft-delete/status column. Existing
--   sales rows are therefore included. Physically deleted rows are absent
--   from these views; default NO ACTION foreign keys prevent deleting a sale
--   that still has sale-detail or payment child rows.
-- * The payment schema has no soft-delete/status column. Every recorded
--   payment row is included in the balance.
-- * Payment rows are aggregated by transaction before joining sale totals,
--   preventing a transaction with multiple detail lines and payments from
--   multiplying either side of the calculation.
-- * A transaction without payment rows has payments_received = 0 and its
--   outstanding balance equals its complete sales total.
-- * An incomplete sales total or a NULL payment amount yields a NULL balance
--   and a false completeness flag rather than a misleading partial amount.
-- * Customer balance rows include inactive customers and customers without
--   sales, preserving historical receivables and showing zero for no sales.

-- 1. Balance for each sales transaction.
SELECT
    transno,
    salesdate,
    custno,
    custname,
    sales_total,
    sales_total_is_complete,
    payment_count,
    missing_payment_amount_count,
    payments_received,
    outstanding_balance,
    balance_is_complete
FROM public.vw_sales_transaction_balances
ORDER BY salesdate DESC NULLS LAST, transno;

-- 2. Total sales, payments, and outstanding balance per customer.
SELECT
    custno,
    custname,
    transaction_count,
    total_sales,
    total_payments_received,
    outstanding_balance,
    balance_is_complete
FROM public.vw_customer_balances
ORDER BY outstanding_balance DESC NULLS LAST, custname, custno;

-- 3. Transactions that have no recorded payments.
SELECT
    transno,
    custno,
    custname,
    sales_total,
    payments_received,
    outstanding_balance
FROM public.vw_sales_transaction_balances
WHERE payment_count = 0
ORDER BY transno;

-- 4. Transactions with multiple recorded payments.
SELECT
    transno,
    custno,
    custname,
    payment_count,
    sales_total,
    payments_received,
    outstanding_balance
FROM public.vw_sales_transaction_balances
WHERE payment_count > 1
ORDER BY payment_count DESC, transno;

-- 5. Reconcile view amounts with independent sales-detail and payment
-- aggregates. This query should return no rows.
WITH payment_check AS (
    SELECT transno, COUNT(*) AS payment_count, SUM(amount) AS amount
    FROM public.payment
    GROUP BY transno
)
SELECT
    balances.transno,
    balances.payments_received,
    payment_check.amount AS recorded_payments
FROM public.vw_sales_transaction_balances AS balances
LEFT JOIN payment_check
    ON payment_check.transno = balances.transno
WHERE balances.payment_count <> COALESCE(payment_check.payment_count, 0)
   OR balances.payments_received IS DISTINCT FROM
        COALESCE(payment_check.amount, 0::NUMERIC);

-- 6. Inspect the transaction balance query plan.
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM public.vw_sales_transaction_balances
WHERE transno = 'TR000001';
