const express = require("express");
const pool = require("../config/database");

const router = express.Router();

function requireReportPermission(rightCode) {
  return async function authorizeReportRequest(req, res, next) {
    if (!req.session?.user?.userid) {
      return res.status(401).json({
        status: "error",
        message: "You must be logged in.",
      });
    }

    try {
      const accountResult = await pool.query(
        `SELECT u.userid, r.role_name
         FROM public.app_user AS u
         JOIN public.role AS r ON r.role_id = u.role_id
         WHERE u.userid = $1
           AND u.isblocked = FALSE
           AND LOWER(u.status) = 'active'`,
        [req.session.user.userid]
      );
      const account = accountResult.rows[0];

      if (!account) {
        return res.status(401).json({
          status: "error",
          message: "Your account is inactive or unavailable.",
        });
      }

      if (account.role_name !== "Superadmin") {
        const permissionResult = await pool.query(
          `SELECT 1
           FROM public.user_permission
           WHERE user_id = $1
             AND right_code = $2
             AND is_deleted = FALSE
           LIMIT 1`,
          [account.userid, rightCode]
        );

        if (permissionResult.rowCount === 0) {
          return res.status(403).json({
            status: "error",
            message: `You do not have permission to view this report (${rightCode}).`,
          });
        }
      }

      return next();
    } catch (error) {
      console.error("Report authorization error:", error);

      return res.status(500).json({
        status: "error",
        message: "Unable to verify your report permissions.",
      });
    }
  };
}

router.get(
  "/product-master-list",
  requireReportPermission("reports.product_master_list"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT
           product.prodcode,
           product.description,
           product.unit,
           product.is_deleted,
           current_price.effdate::text AS price_effdate,
           current_price.unitprice::text AS unitprice
         FROM public.product AS product
         LEFT JOIN LATERAL (
           SELECT price.effdate, price.unitprice
           FROM public.pricehist AS price
           WHERE price.prodcode = product.prodcode
             AND price.effdate <= CURRENT_DATE
             AND price.is_deleted = FALSE
           ORDER BY price.effdate DESC
           LIMIT 1
         ) AS current_price ON TRUE
         ORDER BY product.prodcode`
      );

      return res.json({
        status: "success",
        report: "product-master-list",
        rows: result.rows,
      });
    } catch (error) {
      console.error("Product master report error:", error);

      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve the Product Master List report.",
      });
    }
  }
);

router.get(
  "/active-employees",
  requireReportPermission("reports.active_employees"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT
           employee.empno,
           employee.firstname,
           employee.lastname,
           employee.gender,
           employee.birthdate::text AS birthdate,
           employee.hiredate::text AS hiredate,
           employee.sepdate::text AS sepdate
         FROM public.employee AS employee
         WHERE employee.sepdate IS NULL
         ORDER BY employee.lastname, employee.firstname, employee.empno`
      );

      return res.json({
        status: "success",
        report: "active-employees",
        rows: result.rows,
      });
    } catch (error) {
      console.error("Active employees report error:", error);

      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve the Active Employees report.",
      });
    }
  }
);

router.get(
  "/all-employees",
  requireReportPermission("reports.all_employees"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT
           employee.empno,
           employee.firstname,
           employee.lastname,
           employee.gender,
           employee.birthdate::text AS birthdate,
           employee.hiredate::text AS hiredate,
           employee.sepdate::text AS sepdate,
           (employee.sepdate IS NULL) AS is_active
         FROM public.employee AS employee
         ORDER BY employee.lastname, employee.firstname, employee.empno`
      );

      return res.json({
        status: "success",
        report: "all-employees",
        rows: result.rows,
      });
    } catch (error) {
      console.error("All employees report error:", error);

      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve the All Employees report.",
      });
    }
  }
);

router.get(
  "/employee-job-history",
  requireReportPermission("reports.employee_job_history"),
  async (req, res) => {
    const rawEmpno = req.query.empno;
    const empno =
      typeof rawEmpno === "string" ? rawEmpno.trim().toUpperCase() : "";

    if (rawEmpno !== undefined && !/^[A-Z0-9]{1,5}$/.test(empno)) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid employee number.",
      });
    }

    try {
      const result = await pool.query(
        `SELECT
           employee.empno,
           employee.firstname,
           employee.lastname,
           history.effdate::text AS effdate,
           history.jobcode,
           job.jobdesc,
           history.deptcode,
           department.deptname,
           history.salary::text AS salary
         FROM public.jobhistory AS history
         JOIN public.employee AS employee
           ON employee.empno = history.empno
         LEFT JOIN public.job AS job
           ON job.jobcode = history.jobcode
         LEFT JOIN public.department AS department
           ON department.deptcode = history.deptcode
         WHERE $1::varchar IS NULL OR history.empno = $1
         ORDER BY employee.empno, history.effdate, history.jobcode, history.deptcode`,
        [empno || null]
      );

      return res.json({
        status: "success",
        report: "employee-job-history",
        rows: result.rows,
      });
    } catch (error) {
      console.error("Employee job history report error:", error);

      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve the Employee Job History report.",
      });
    }
  }
);

module.exports = router;
