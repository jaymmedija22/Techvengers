-- Parameters:
--   $1 actor user ID (integer, nullable)
--   $2 action (text, nullable)
--   $3 module code (text, nullable)
--   $4 inclusive start timestamp (timestamptz, nullable)
--   $5 exclusive end timestamp (timestamptz, nullable)
--   $6 sort direction: 'ASC' or 'DESC' (text, nullable; defaults to DESC)
--
-- The current audit_log schema records permission grants/revocations only.
-- Previous and updated values are not stored and are returned as NULL.
SELECT
    log.audit_log_id,
    log.changed_at,
    log.actor_user_id,
    actor.firstname AS actor_first_name,
    actor.lastname AS actor_last_name,
    actor.email AS actor_email,
    log.action AS action_type,
    log.right_code,
    right_entry.description AS action_description,
    module.module_code,
    module.module_name,
    log.target_user_id AS affected_record_id,
    target.firstname AS affected_user_first_name,
    target.lastname AS affected_user_last_name,
    target.email AS affected_user_email,
    NULL::jsonb AS previous_values,
    NULL::jsonb AS updated_values
FROM public.audit_log AS log
LEFT JOIN public.app_user AS actor
    ON actor.userid = log.actor_user_id
LEFT JOIN public.app_user AS target
    ON target.userid = log.target_user_id
LEFT JOIN public.rights AS right_entry
    ON right_entry.right_code = log.right_code
LEFT JOIN public.module AS module
    ON module.module_id = right_entry.module_id
WHERE ($1::integer IS NULL OR log.actor_user_id = $1::integer)
  AND ($2::text IS NULL OR log.action = $2::text)
  AND ($3::text IS NULL OR module.module_code = $3::text)
  AND ($4::timestamptz IS NULL OR log.changed_at >= $4::timestamptz)
  AND ($5::timestamptz IS NULL OR log.changed_at < $5::timestamptz)
ORDER BY
    CASE WHEN UPPER(COALESCE($6::text, 'DESC')) = 'ASC'
        THEN log.changed_at END ASC,
    CASE WHEN UPPER(COALESCE($6::text, 'DESC')) <> 'ASC'
        THEN log.changed_at END DESC,
    CASE WHEN UPPER(COALESCE($6::text, 'DESC')) = 'ASC'
        THEN log.audit_log_id END ASC,
    CASE WHEN UPPER(COALESCE($6::text, 'DESC')) <> 'ASC'
        THEN log.audit_log_id END DESC;
