const express = require("express");
const pool = require("../config/database");

const router = express.Router();
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
}

function parsePositiveInteger(value, fallback) {
  if (value === undefined || value === "") return fallback;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

async function requireSuperadmin(req, res, next) {
  if (!req.session?.user?.userid) {
    return res.status(401).json({
      status: "error",
      message: "You must be logged in.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT role.role_name
       FROM public.app_user AS app_user
       JOIN public.role AS role ON role.role_id = app_user.role_id
       WHERE app_user.userid = $1
         AND app_user.isblocked = FALSE
         AND LOWER(app_user.status) = 'active'`,
      [req.session.user.userid]
    );
    const account = result.rows[0];

    if (!account) {
      return res.status(401).json({
        status: "error",
        message: "Your account is inactive or unavailable.",
      });
    }

    if (account.role_name !== "Superadmin") {
      return res.status(403).json({
        status: "error",
        message: "Only Superadmins can view the audit log.",
      });
    }

    return next();
  } catch (error) {
    console.error("Audit log authorization error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to verify your audit log access.",
    });
  }
}

router.use(requireSuperadmin);

router.get("/options", async (req, res) => {
  try {
    const [users, actions, modules] = await Promise.all([
      pool.query(
        `SELECT DISTINCT
           actor.userid AS user_id,
           CONCAT_WS(' ', NULLIF(actor.firstname, ''), NULLIF(actor.lastname, '')) AS full_name,
           actor.email
         FROM public.audit_log AS log
         JOIN public.app_user AS actor ON actor.userid = log.actor_user_id
         ORDER BY full_name, actor.email, actor.userid`
      ),
      pool.query(
        `SELECT DISTINCT action
         FROM public.audit_log
         ORDER BY action`
      ),
      pool.query(
        `SELECT DISTINCT module.module_code, module.module_name
         FROM public.audit_log AS log
         JOIN public.rights AS right_entry ON right_entry.right_code = log.right_code
         JOIN public.module AS module ON module.module_id = right_entry.module_id
         ORDER BY module.module_name, module.module_code`
      ),
    ]);

    return res.json({
      status: "success",
      options: {
        users: users.rows,
        actions: actions.rows.map((row) => row.action),
        modules: modules.rows,
      },
    });
  } catch (error) {
    console.error("Audit log options error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve audit log filters.",
    });
  }
});

router.get("/", async (req, res) => {
  const page = parsePositiveInteger(req.query.page, 1);
  const pageSize = parsePositiveInteger(req.query.pageSize, DEFAULT_PAGE_SIZE);
  const actorUserId = req.query.userId === undefined || req.query.userId === ""
    ? null
    : parsePositiveInteger(req.query.userId, null);
  const action = typeof req.query.action === "string" ? req.query.action.trim() : "";
  const moduleCode = typeof req.query.module === "string" ? req.query.module.trim() : "";
  const search = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const startDate = typeof req.query.startDate === "string" ? req.query.startDate : "";
  const endDate = typeof req.query.endDate === "string" ? req.query.endDate : "";

  if (
    page === null ||
    pageSize === null ||
    pageSize > MAX_PAGE_SIZE ||
    page > Math.floor(Number.MAX_SAFE_INTEGER / pageSize) ||
    (req.query.userId !== undefined && req.query.userId !== "" && actorUserId === null) ||
    (req.query.startDate !== undefined && typeof req.query.startDate !== "string") ||
    (req.query.endDate !== undefined && typeof req.query.endDate !== "string") ||
    (req.query.action !== undefined && typeof req.query.action !== "string") ||
    action.length > 50 ||
    (req.query.module !== undefined && typeof req.query.module !== "string") ||
    moduleCode.length > 50 ||
    search.length > 120 ||
    (startDate && !isValidDate(startDate)) ||
    (endDate && !isValidDate(endDate)) ||
    (startDate && endDate && startDate > endDate)
  ) {
    return res.status(400).json({
      status: "error",
      message: "One or more audit log filters are invalid.",
    });
  }

  const fromTimestamp = startDate
    ? new Date(`${startDate}T00:00:00.000Z`).toISOString()
    : null;
  const toTimestamp = endDate
    ? new Date(new Date(`${endDate}T00:00:00.000Z`).getTime() + 86_400_000).toISOString()
    : null;
  const filterValues = [
    actorUserId,
    action || null,
    moduleCode || null,
    fromTimestamp,
    toTimestamp,
    search ? `%${search}%` : null,
  ];
  const whereClause = `
    WHERE ($1::INTEGER IS NULL OR log.actor_user_id = $1::INTEGER)
      AND ($2::TEXT IS NULL OR log.action = $2::TEXT)
      AND ($3::TEXT IS NULL OR module.module_code = $3::TEXT)
      AND ($4::TIMESTAMPTZ IS NULL OR log.changed_at >= $4::TIMESTAMPTZ)
      AND ($5::TIMESTAMPTZ IS NULL OR log.changed_at < $5::TIMESTAMPTZ)
      AND (
        $6::TEXT IS NULL
        OR CONCAT_WS(
          ' ',
          log.action,
          log.right_code,
          right_entry.description,
          module.module_code,
          module.module_name,
          actor.firstname,
          actor.lastname,
          actor.email,
          target.firstname,
          target.lastname,
          target.email,
          log.target_user_id::TEXT
        ) ILIKE $6::TEXT
      )
  `;
  const fromClause = `
    FROM public.audit_log AS log
    LEFT JOIN public.app_user AS actor ON actor.userid = log.actor_user_id
    LEFT JOIN public.app_user AS target ON target.userid = log.target_user_id
    LEFT JOIN public.rights AS right_entry ON right_entry.right_code = log.right_code
    LEFT JOIN public.module AS module ON module.module_id = right_entry.module_id
  `;

  try {
    const [countResult, rowsResult] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::INTEGER AS total ${fromClause} ${whereClause}`,
        filterValues
      ),
      pool.query(
        `SELECT
           log.audit_log_id,
           log.changed_at,
           log.actor_user_id,
           CONCAT_WS(' ', NULLIF(actor.firstname, ''), NULLIF(actor.lastname, '')) AS actor_name,
           actor.email AS actor_email,
           log.action AS action_type,
           log.right_code,
           right_entry.description AS action_description,
           module.module_code,
           module.module_name,
           log.target_user_id AS affected_record_id,
           CONCAT_WS(' ', NULLIF(target.firstname, ''), NULLIF(target.lastname, '')) AS affected_user_name,
           target.email AS affected_user_email
         ${fromClause}
         ${whereClause}
         ORDER BY log.changed_at DESC, log.audit_log_id DESC
         LIMIT $7 OFFSET $8`,
        [...filterValues, pageSize, (page - 1) * pageSize]
      ),
    ]);
    const total = countResult.rows[0].total;

    return res.json({
      status: "success",
      entries: rowsResult.rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Audit log retrieval error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve audit log entries.",
    });
  }
});

module.exports = router;
