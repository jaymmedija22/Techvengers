-- S4-DVA-04: Support recent-first audit-log retrieval and module/date filters.

CREATE INDEX IF NOT EXISTS idx_audit_log_changed_at
    ON public.audit_log (changed_at DESC, audit_log_id DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_right_code_changed_at
    ON public.audit_log (right_code, changed_at DESC, audit_log_id DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_actor_changed_at
    ON public.audit_log (actor_user_id, changed_at DESC, audit_log_id DESC);
