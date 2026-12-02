const express = require("express");
const pool = require("../config/database");

const router = express.Router();

function requireSalesPermission(rightCode) {
  return async function authorizeSalesRequest(req, res, next) {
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
            message: `You do not have permission to perform this sales action (${rightCode}).`,
          });
        }
      }

      req.salesAccount = account;
      return next();
    } catch (error) {
      console.error("Sales authorization error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to verify your sales permissions.",
      });
    }
  };
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

router.get("/", requireSalesPermission("sales.view"), async (req, res) => {
  try {
    const search =
      typeof req.query.q === "string" ? req.query.q.trim() : "";
    const values = [];
    let searchCondition = "";

    if (search) {
      values.push(`%${search}%`);
      searchCondition = `WHERE (
        sales.transno ILIKE $1
        OR COALESCE(customer.custname, '') ILIKE $1
        OR sales.custno ILIKE $1
        OR sales.empno ILIKE $1
        OR COALESCE(employee.firstname, '') ILIKE $1
        OR COALESCE(employee.lastname, '') ILIKE $1
        OR (COALESCE(employee.firstname, '') || ' ' || COALESCE(employee.lastname, '')) ILIKE $1
      )`;
    }

    const result = await pool.query(
      `SELECT sales.transno, sales.salesdate, sales.custno, customer.custname,
              sales.empno, employee.firstname, employee.lastname
       FROM public.sales AS sales
       JOIN public.customer AS customer ON customer.custno = sales.custno
       JOIN public.employee AS employee ON employee.empno = sales.empno
       ${searchCondition}
       ORDER BY sales.salesdate DESC NULLS LAST, sales.transno DESC`,
      values
    );

    return res.json({
      status: "success",
      sales: result.rows,
    });
  } catch (error) {
    console.error("Sales list error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve sales transactions.",
    });
  }
});

router.get(
  "/options",
  requireSalesPermission("sales.add"),
  async (req, res) => {
    try {
      const [customers, employees] = await Promise.all([
        pool.query(
          `SELECT custno, custname
           FROM public.customer
           WHERE is_deleted = FALSE
           ORDER BY custname, custno`
        ),
        pool.query(
          `SELECT empno, firstname, lastname
           FROM public.employee
           WHERE sepdate IS NULL
           ORDER BY lastname, firstname, empno`
        ),
      ]);

      return res.json({
        status: "success",
        customers: customers.rows,
        employees: employees.rows,
      });
    } catch (error) {
      console.error("Sales form options error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve customer and salesperson options.",
      });
    }
  }
);

router.post("/", requireSalesPermission("sales.add"), async (req, res) => {
  const salesDate =
    typeof req.body?.salesDate === "string" ? req.body.salesDate.trim() : "";
  const custNo =
    typeof req.body?.custNo === "string"
      ? req.body.custNo.trim().toUpperCase()
      : "";
  const empNo =
    typeof req.body?.empNo === "string"
      ? req.body.empNo.trim().toUpperCase()
      : "";

  if (!isValidDate(salesDate) || !/^[A-Z0-9]{1,5}$/.test(custNo) || !/^[A-Z0-9]{1,5}$/.test(empNo)) {
    return res.status(400).json({
      status: "error",
      message: "Enter a valid sales date, customer, and salesperson.",
    });
  }

  let client;
  let transactionOpen = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionOpen = true;

    const [customer, employee] = await Promise.all([
      client.query(
        `SELECT 1
         FROM public.customer
         WHERE custno = $1 AND is_deleted = FALSE`,
        [custNo]
      ),
      client.query(
        `SELECT 1
         FROM public.employee
         WHERE empno = $1 AND sepdate IS NULL`,
        [empNo]
      ),
    ]);

    if (customer.rowCount === 0 || employee.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return res.status(400).json({
        status: "error",
        message: "Select an active customer and salesperson.",
      });
    }

    const result = await client.query(
      `INSERT INTO public.sales (salesdate, custno, empno)
       VALUES ($1, $2, $3)
       RETURNING transno, salesdate, custno, empno`,
      [salesDate, custNo, empNo]
    );

    await client.query("COMMIT");
    transactionOpen = false;

    return res.status(201).json({
      status: "success",
      message: `Sale ${result.rows[0].transno} created successfully.`,
      sale: result.rows[0],
    });
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Sales transaction rollback error:", rollbackError);
      }
    }

    if (error.code === "23505") {
      return res.status(409).json({
        status: "error",
        message: "The generated transaction number already exists. Please try again.",
      });
    }

    if (error.code === "23503") {
      return res.status(400).json({
        status: "error",
        message: "The selected customer or salesperson is no longer available.",
      });
    }

    if (error.code === "22001") {
      return res.status(409).json({
        status: "error",
        message: "A sale field exceeds the database limit.",
      });
    }

    if (error.code === "2200H") {
      return res.status(409).json({
        status: "error",
        message: "The transaction number range is exhausted. Contact an administrator.",
      });
    }

    console.error("Create sale error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to create the sale.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

module.exports = router;
