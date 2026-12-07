-- S4-DEV-03: Support authorized payment recording against sales transactions.
-- Payment rows remain in the existing payment table; no payment schema is
-- replaced. Generate receipt numbers in the established OR000001 format.

INSERT INTO public.rights (right_code, module_id, description)
SELECT v.right_code, module.module_id, v.description
FROM (
    VALUES
        ('payment.view', 'View Payments'),
        ('payment.add', 'Record Payment')
) AS v(right_code, description)
JOIN public.module AS module ON module.module_code = 'sales'
ON CONFLICT (right_code) DO NOTHING;

CREATE SEQUENCE IF NOT EXISTS public.payment_orno_seq
    MINVALUE 1
    MAXVALUE 999999;

ALTER SEQUENCE public.payment_orno_seq
    MAXVALUE 999999;

WITH current_number AS (
    SELECT COALESCE(MAX(SUBSTRING(orno FROM 3)::BIGINT), 0) AS value
    FROM public.payment
    WHERE orno ~ '^OR[0-9]{6}$'
)
SELECT setval(
    'public.payment_orno_seq',
    GREATEST(1, LEAST(current_number.value, 999999)),
    current_number.value > 0
)
FROM current_number;

ALTER TABLE public.payment
    ALTER COLUMN orno
    SET DEFAULT ('OR' || LPAD(NEXTVAL('public.payment_orno_seq')::TEXT, 6, '0'));
