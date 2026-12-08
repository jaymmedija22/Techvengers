-- Record the actor and timestamps for sales soft deletion and restoration.
ALTER TABLE public.sales
    ADD COLUMN IF NOT EXISTS deleted_by INTEGER
        REFERENCES public.app_user (userid) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS restored_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS restored_by INTEGER
        REFERENCES public.app_user (userid) ON DELETE SET NULL;

-- Keep the last deletion metadata when a sale is restored.
ALTER TABLE public.sales
    DROP CONSTRAINT IF EXISTS sales_deleted_at_consistency,
    ADD CONSTRAINT sales_deleted_at_consistency
        CHECK (is_deleted = FALSE OR deleted_at IS NOT NULL);

INSERT INTO public.rights (right_code, module_id, description)
SELECT 'sales.restore', module.module_id, 'Restore Sale'
FROM public.module AS module
WHERE module.module_code = 'sales'
ON CONFLICT (right_code) DO NOTHING;
