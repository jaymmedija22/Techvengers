const express = require("express");
const pool = require("../config/database");
const {
  DEFAULT_TOP_N,
  MAX_TOP_N,
  isValidDate,
  parseTopN,
  rankTopCustomers,
  rankTopProducts,
  rankTopSales,
} = require("../reports/salesReportCalculations");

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

function getSalesReportFilters(req, res) {
  const { startDate, endDate, topN: rawTopN } = req.query;
  const topN = rawTopN === undefined ? DEFAULT_TOP_N : parseTopN(rawTopN);

  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    res.status(400).json({
      status: "error",
      message: "Enter valid startDate and endDate values in YYYY-MM-DD format.",
    });
    return null;
  }

  if (endDate < startDate) {
    res.status(400).json({
      status: "error",
      message: "The end date must be on or after the start date.",
    });
    return null;
  }

  if (topN === null) {
    res.status(400).json({
      status: "error",
      message: `Top N must be a whole number between 1 and ${MAX_TOP_N}.`,
    });
    return null;
  }

  return { startDate, endDate, topN };
}

async function loadSalesReportLines(startDate, endDate) {
  const result = await pool.query(
    `SELECT
       lines.transno,
       lines.salesdate::text AS salesdate,
       lines.custno,
       lines.custname,
       lines.empno,
       lines.salesperson_name,
       lines.prodcode,
       lines.product_description,
       lines.quantity::text AS quantity,
       lines.line_amount::text AS line_amount
     FROM public.vw_sales_line_amounts AS lines
     JOIN public.sales AS sale
       ON sale.transno = lines.transno
     JOIN public.salesdetail AS detail
       ON detail.sale_detail_id = lines.sale_detail_id
     WHERE lines.salesdate >= $1::DATE
       AND lines.salesdate < ($2::DATE + INTERVAL '1 day')
       AND COALESCE((to_jsonb(sale)->>'is_deleted')::BOOLEAN, FALSE) = FALSE
       AND COALESCE((to_jsonb(detail)->>'is_deleted')::BOOLEAN, FALSE) = FALSE
     ORDER BY lines.transno, lines.sale_detail_id`,
    [startDate, endDate]
  );
  return result.rows;
}

function createTopSalesReport(reportId, title, permission, calculate) {
  return router.get(
    `/${reportId}`,
    requireReportPermission(permission),
    async (req, res) => {
      const filters = getSalesReportFilters(req, res);
      if (!filters) return;

      try {
        const lines = await loadSalesReportLines(filters.startDate, filters.endDate);
        const rows = calculate(lines, filters.topN);
        return res.json({
          status: "success",
          report: reportId,
          filters: {
            startDate: filters.startDate,
            endDate: filters.endDate,
            topN: filters.topN,
          },
          rows,
        });
      } catch (error) {
        console.error(`${title} report error:`, error);
        return res.status(500).json({
          status: "error",
          message: `Unable to retrieve the ${title} report.`,
        });
      }
    }
  );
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

createTopSalesReport(
  "top-customers",
  "Top Customers",
  "reports.top_customers",
  rankTopCustomers
);

createTopSalesReport(
  "top-products",
  "Top Products",
  "reports.top_products",
  rankTopProducts
);

createTopSalesReport(
  "top-sales",
  "Top Sales",
  "reports.top_sales",
  rankTopSales
);

module.exports = router;
