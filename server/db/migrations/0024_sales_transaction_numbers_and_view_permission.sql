-- S4-DEV-01: Add sales list access and database-generated transaction numbers.

INSERT INTO public.rights (right_code, module_id, description)
SELECT 'sales.view', module_id, 'View Sales'
FROM public.module
WHERE module_code = 'sales'
ON CONFLICT (right_code) DO NOTHING;

CREATE SEQUENCE IF NOT EXISTS public.sales_transno_seq
    MINVALUE 1
    MAXVALUE 999999;

ALTER SEQUENCE public.sales_transno_seq
    MAXVALUE 999999;

WITH current_number AS (
    SELECT COALESCE(MAX(SUBSTRING(transno FROM 3)::BIGINT), 0) AS value
    FROM public.sales
    WHERE transno ~ '^TR[0-9]{6}$'
)
SELECT setval(
    'public.sales_transno_seq',
    GREATEST(1, LEAST(current_number.value, 999999)),
    current_number.value > 0
)
FROM current_number;

ALTER TABLE public.sales
ALTER COLUMN transno
SET DEFAULT ('TR' || LPAD(NEXTVAL('public.sales_transno_seq')::TEXT, 6, '0'));
