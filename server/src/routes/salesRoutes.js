const express = require("express");
const pool = require("../config/database");

const router = express.Router();

function requireSalesPermission(rightCode) {
  const rightCodes = Array.isArray(rightCode) ? rightCode : [rightCode];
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
             AND right_code = ANY($2::VARCHAR[])
             AND is_deleted = FALSE
           LIMIT 1`,
          [account.userid, rightCodes]
        );

        if (permissionResult.rowCount === 0) {
          return res.status(403).json({
            status: "error",
            message: `You do not have permission to perform this sales action (${rightCodes.join(" or ")}).`,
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

function normalizeTransactionNumber(value) {
  return typeof value === "string" && /^TR\d{6}$/i.test(value)
    ? value.toUpperCase()
    : null;
}

function normalizeProductCode(value) {
  return typeof value === "string" && /^[A-Z0-9]{1,6}$/i.test(value)
    ? value.toUpperCase()
    : null;
}

function normalizeSaleDetailId(value) {
  return typeof value === "string" && /^[1-9]\d*$/.test(value)
    ? value
    : null;
}

function parseQuantity(value) {
  const raw = typeof value === "number" ? String(value) : value;
  if (typeof raw !== "string" || !/^\d{1,8}(?:\.\d{1,2})?$/.test(raw.trim())) {
    return null;
  }

  const quantity = Number(raw);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
}

function parsePaymentCents(value) {
  const raw = typeof value === "number" ? String(value) : value;
  if (typeof raw !== "string" || !/^\d{1,8}(?:\.\d{1,2})?$/.test(raw.trim())) {
    return null;
  }

  const [whole, fraction = ""] = raw.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function decimalToCents(value) {
  if (value === null || value === undefined) return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

async function loadActiveSale(client, transNo) {
  const result = await client.query(
    `SELECT sales.salesdate::TEXT AS salesdate
     FROM public.sales AS sales
     WHERE sales.transno = $1
       AND COALESCE((to_jsonb(sales)->>'is_deleted')::BOOLEAN, FALSE) = FALSE
     FOR UPDATE`,
    [transNo]
  );
  return result.rows[0] || null;
}

async function resolveHistoricalPrice(client, productCode, salesDate) {
  const result = await client.query(
    `SELECT ph.unitprice, ph.effdate
     FROM public.pricehist AS ph
     WHERE ph.prodcode = $1
       AND ph.effdate <= $2
       AND ph.is_deleted = FALSE
     ORDER BY ph.effdate DESC
     LIMIT 1`,
    [productCode, salesDate]
  );
  return result.rows[0] || null;
}

function sendTransactionError(res, error, defaultMessage) {
  if (error.code === "23505") {
    return res.status(409).json({
      status: "error",
      message: "The sale item could not be uniquely saved. Please retry.",
    });
  }
  if (error.code === "23503") {
    return res.status(400).json({
      status: "error",
      message: "The selected product is no longer available.",
    });
  }
  if (error.code === "23514" || error.code === "22003" || error.code === "22P02") {
    return res.status(400).json({
      status: "error",
      message: "Enter a valid quantity for the sale item.",
    });
  }

  console.error("Sales detail transaction error:", error);
  return res.status(500).json({
    status: "error",
    message: defaultMessage,
  });
}

router.get("/", requireSalesPermission("sales.view"), async (req, res) => {
  try {
    const search =
      typeof req.query.q === "string" ? req.query.q.trim() : "";
    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim().toLowerCase()
        : "active";

    if (!["active", "deleted"].includes(status)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid sales status. Use active or deleted.",
      });
    }

    const values = [status === "deleted"];
    const conditions = ["sales.is_deleted = $1"];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(
        sales.transno ILIKE $2
        OR COALESCE(customer.custname, '') ILIKE $2
        OR sales.custno ILIKE $2
        OR sales.empno ILIKE $2
        OR COALESCE(employee.firstname, '') ILIKE $2
        OR COALESCE(employee.lastname, '') ILIKE $2
        OR (COALESCE(employee.firstname, '') || ' ' || COALESCE(employee.lastname, '')) ILIKE $2
      )`);
    }

    const result = await pool.query(
      `SELECT sales.transno, sales.salesdate::TEXT AS salesdate,
              sales.custno, customer.custname,
              sales.empno, employee.firstname, employee.lastname,
              sales.is_deleted, sales.deleted_at, sales.deleted_by,
              sales.restored_at, sales.restored_by
       FROM public.sales AS sales
       JOIN public.customer AS customer ON customer.custno = sales.custno
       JOIN public.employee AS employee ON employee.empno = sales.empno
       WHERE ${conditions.join(" AND ")}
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

router.delete(
  "/:transno",
  requireSalesPermission("sales.delete"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    if (!transNo) {
      return res.status(400).json({
        status: "error",
        message: "Invalid transaction number.",
      });
    }

    try {
      const result = await pool.query(
        `UPDATE public.sales
         SET is_deleted = TRUE,
             deleted_at = NOW(),
             deleted_by = $2
         WHERE transno = $1
           AND is_deleted = FALSE
         RETURNING transno, is_deleted, deleted_at, deleted_by`,
        [transNo, req.session.user.userid]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          status: "error",
          message: "Active sale not found.",
        });
      }

      return res.json({
        status: "success",
        message: `Sale ${transNo} moved to deleted records. Its details and payments were preserved.`,
        sale: result.rows[0],
      });
    } catch (error) {
      console.error("Sale soft delete error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to delete the sale.",
      });
    }
  }
);

router.patch(
  "/:transno/restore",
  requireSalesPermission("sales.restore"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    if (!transNo) {
      return res.status(400).json({
        status: "error",
        message: "Invalid transaction number.",
      });
    }

    try {
      const result = await pool.query(
        `UPDATE public.sales
         SET is_deleted = FALSE,
             restored_at = NOW(),
             restored_by = $2
         WHERE transno = $1
           AND is_deleted = TRUE
         RETURNING transno, is_deleted, deleted_at, deleted_by,
                   restored_at, restored_by`,
        [transNo, req.session.user.userid]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          status: "error",
          message: "Deleted sale not found.",
        });
      }

      return res.json({
        status: "success",
        message: `Sale ${transNo} restored successfully.`,
        sale: result.rows[0],
      });
    } catch (error) {
      console.error("Sale restore error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to restore the sale.",
      });
    }
  }
);

router.get(
  "/balances/transactions",
  requireSalesPermission(["payment.view", "payment.add"]),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          balances.transno,
          balances.salesdate::TEXT AS salesdate,
          balances.custno,
          balances.custname,
          balances.sales_total,
          balances.sales_total_is_complete,
          balances.payment_count,
          balances.missing_payment_amount_count,
          balances.payments_received,
          balances.outstanding_balance,
          balances.balance_is_complete,
          CASE
            WHEN NOT balances.balance_is_complete THEN 'incomplete'
            WHEN balances.outstanding_balance > 0 THEN 'outstanding'
            WHEN balances.outstanding_balance < 0 THEN 'credit'
            ELSE 'paid'
          END AS balance_status
        FROM public.vw_sales_transaction_balances AS balances
        JOIN public.sales AS sales ON sales.transno = balances.transno
        WHERE COALESCE(
                (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                FALSE
              ) = FALSE
        ORDER BY balances.salesdate DESC NULLS LAST, balances.transno DESC
      `);

      return res.json({
        status: "success",
        transactions: result.rows,
      });
    } catch (error) {
      console.error("Transaction balances error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve transaction balances.",
      });
    }
  }
);

router.get(
  "/balances/customers",
  requireSalesPermission(["payment.view", "payment.add"]),
  async (req, res) => {
    try {
      const result = await pool.query(`
        WITH transaction_balances AS (
          SELECT balances.*
          FROM public.vw_sales_transaction_balances AS balances
          JOIN public.sales AS sales ON sales.transno = balances.transno
          WHERE COALESCE(
                  (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                  FALSE
                ) = FALSE
        ),
        customer_totals AS (
          SELECT
            custno,
            COUNT(*)::INT AS transaction_count,
            COUNT(*) FILTER (
              WHERE NOT sales_total_is_complete
            )::INT AS incomplete_sales_count,
            COUNT(*) FILTER (
              WHERE missing_payment_amount_count > 0
            )::INT AS incomplete_payment_count,
            COUNT(*) FILTER (
              WHERE NOT balance_is_complete
            )::INT AS incomplete_balance_count,
            SUM(sales_total) FILTER (
              WHERE sales_total_is_complete
            ) AS calculated_sales_total,
            SUM(payments_received) FILTER (
              WHERE missing_payment_amount_count = 0
            ) AS calculated_payments_received,
            SUM(outstanding_balance) FILTER (
              WHERE balance_is_complete
            ) AS calculated_outstanding_balance
          FROM transaction_balances
          GROUP BY custno
        )
        SELECT
          customer.custno,
          customer.custname,
          customer.is_deleted,
          COALESCE(totals.transaction_count, 0) AS transaction_count,
          CASE
            WHEN COALESCE(totals.incomplete_sales_count, 0) > 0 THEN NULL
            ELSE COALESCE(totals.calculated_sales_total, 0::NUMERIC)
          END AS sales_total,
          CASE
            WHEN COALESCE(totals.incomplete_payment_count, 0) > 0 THEN NULL
            ELSE COALESCE(totals.calculated_payments_received, 0::NUMERIC)
          END AS payments_received,
          CASE
            WHEN COALESCE(totals.incomplete_balance_count, 0) > 0 THEN NULL
            ELSE COALESCE(totals.calculated_outstanding_balance, 0::NUMERIC)
          END AS outstanding_balance,
          (
            COALESCE(totals.incomplete_balance_count, 0) = 0
          ) AS balance_is_complete,
          COALESCE(totals.incomplete_balance_count, 0) AS incomplete_transaction_count
        FROM public.customer AS customer
        LEFT JOIN customer_totals AS totals ON totals.custno = customer.custno
        ORDER BY customer.custname, customer.custno
      `);

      return res.json({
        status: "success",
        customers: result.rows,
      });
    } catch (error) {
      console.error("Customer balances error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve customer balances.",
      });
    }
  }
);

router.get("/stats", requireSalesPermission("sales.view"), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (
          SELECT COUNT(*)::int
          FROM public.vw_sales_transaction_balances AS balances
          JOIN public.sales AS sales ON sales.transno = balances.transno
          WHERE COALESCE(
                  (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                  FALSE
                ) = FALSE
            AND balances.balance_is_complete
            AND balances.outstanding_balance > 0
        ) AS open_orders,
        (
          SELECT COALESCE(SUM(totals.sales_total), 0)::numeric(14, 2)
          FROM public.vw_sales_totals AS totals
          JOIN public.sales AS sales ON sales.transno = totals.transno
          WHERE sales.salesdate >= date_trunc('month', CURRENT_DATE)::date
            AND sales.salesdate <
                (date_trunc('month', CURRENT_DATE) + interval '1 month')::date
            AND COALESCE(
                  (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                  FALSE
                ) = FALSE
            AND totals.total_is_complete
        ) AS revenue_mtd,
        (
          SELECT COUNT(*)::int
          FROM public.sales AS sales
          WHERE COALESCE(
                  (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                  FALSE
                ) = FALSE
        ) AS non_deleted_transactions,
        (
          SELECT COALESCE(SUM(totals.sales_total), 0)::numeric(16, 2)
          FROM public.vw_sales_totals AS totals
          JOIN public.sales AS sales ON sales.transno = totals.transno
          WHERE sales.salesdate >= DATE '2010-01-01'
            AND COALESCE(
                  (to_jsonb(sales)->>'is_deleted')::BOOLEAN,
                  FALSE
                ) = FALSE
            AND totals.total_is_complete
        ) AS revenue_all_time
    `);

    return res.json({
      status: "success",
      stats: result.rows[0],
    });
  } catch (error) {
    console.error("Sales stats error:", error);
    return res.status(500).json({
      status: "error",
      message: "Unable to retrieve sales totals.",
    });
  }
});

router.get(
  "/:transno/details/options",
  requireSalesPermission("sale_details.add"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    if (!transNo) {
      return res.status(400).json({ status: "error", message: "Invalid transaction number." });
    }

    try {
      const result = await pool.query(
        `SELECT sales.transno, sales.salesdate::TEXT AS salesdate,
                product.prodcode,
                product.description, product.unit, price.unitprice,
                price.effdate AS price_effdate
         FROM public.sales AS sales
         LEFT JOIN public.vw_active_products AS product ON TRUE
         LEFT JOIN LATERAL (
           SELECT ph.unitprice, ph.effdate
           FROM public.pricehist AS ph
           WHERE ph.prodcode = product.prodcode
             AND ph.effdate <= sales.salesdate
             AND ph.is_deleted = FALSE
           ORDER BY ph.effdate DESC
           LIMIT 1
         ) AS price ON TRUE
         WHERE sales.transno = $1
           AND COALESCE((to_jsonb(sales)->>'is_deleted')::BOOLEAN, FALSE) = FALSE
         ORDER BY product.prodcode`,
        [transNo]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      return res.json({
        status: "success",
        products: result.rows.filter((product) => product.prodcode),
      });
    } catch (error) {
      console.error("Sale detail product options error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve products and historical prices for this sale.",
      });
    }
  }
);

router.get(
  "/:transno/details",
  requireSalesPermission("sale_details.view"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    if (!transNo) {
      return res.status(400).json({ status: "error", message: "Invalid transaction number." });
    }

    try {
      const saleResult = await pool.query(
        `SELECT totals.transno, totals.salesdate::TEXT AS salesdate,
                totals.custno,
                totals.custname, totals.empno, totals.salesperson_name,
                totals.line_item_count, totals.sales_total,
                totals.total_is_complete
         FROM public.vw_sales_totals AS totals
         JOIN public.sales AS sales ON sales.transno = totals.transno
         WHERE totals.transno = $1
           AND COALESCE((to_jsonb(sales)->>'is_deleted')::BOOLEAN, FALSE) = FALSE`,
        [transNo]
      );

      if (saleResult.rowCount === 0) {
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const linesResult = await pool.query(
        `SELECT transno, sale_detail_id, prodcode, product_description, quantity,
                price_effdate, unitprice, line_amount
         FROM public.vw_sales_line_amounts
         WHERE transno = $1
         ORDER BY sale_detail_id`,
        [transNo]
      );

      return res.json({
        status: "success",
        sale: saleResult.rows[0],
        details: linesResult.rows,
      });
    } catch (error) {
      console.error("Sale details error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve sale details.",
      });
    }
  }
);

router.post(
  "/:transno/details",
  requireSalesPermission("sale_details.add"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    const productCode = normalizeProductCode(req.body?.prodCode);
    const quantity = parseQuantity(req.body?.quantity);

    if (!transNo || !productCode || quantity === null) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid transaction, product, and quantity greater than zero.",
      });
    }

    let client;
    let transactionOpen = false;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionOpen = true;

      const sale = await loadActiveSale(client, transNo);
      if (!sale) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const productResult = await client.query(
        `SELECT 1
         FROM public.product
         WHERE prodcode = $1
           AND is_deleted = FALSE`,
        [productCode]
      );
      if (productResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(400).json({
          status: "error",
          message: "Select an active product.",
        });
      }

      const price = await resolveHistoricalPrice(client, productCode, sale.salesdate);
      if (!price) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(400).json({
          status: "error",
          message: "No active price history exists for this product on the sale date.",
        });
      }

      const result = await client.query(
        `INSERT INTO public.salesdetail
           (transno, prodcode, quantity, unitprice, price_effdate)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING transno, sale_detail_id, prodcode, quantity,
                   unitprice, price_effdate`,
        [transNo, productCode, quantity, price.unitprice, price.effdate]
      );

      await client.query("COMMIT");
      transactionOpen = false;
      return res.status(201).json({
        status: "success",
        message: "Sale item added successfully.",
        detail: result.rows[0],
      });
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Sale detail rollback error:", rollbackError);
        }
      }
      return sendTransactionError(res, error, "Unable to add the sale item.");
    } finally {
      if (client) client.release();
    }
  }
);

router.patch(
  "/:transno/details/:saleDetailId",
  requireSalesPermission("sale_details.edit"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    const saleDetailId = normalizeSaleDetailId(req.params.saleDetailId);
    const quantity = parseQuantity(req.body?.quantity);

    if (!transNo || !saleDetailId || quantity === null) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid transaction, product, and quantity greater than zero.",
      });
    }

    let client;
    let transactionOpen = false;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionOpen = true;

      const sale = await loadActiveSale(client, transNo);
      if (!sale) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const result = await client.query(
        `UPDATE public.salesdetail
         SET quantity = $3
         WHERE transno = $1
           AND sale_detail_id = $2
         RETURNING transno, sale_detail_id, prodcode, quantity,
                   unitprice, price_effdate`,
        [transNo, saleDetailId, quantity]
      );
      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale item was not found.",
        });
      }

      await client.query("COMMIT");
      transactionOpen = false;
      return res.json({
        status: "success",
        message: "Sale item updated successfully.",
        detail: result.rows[0],
      });
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Sale detail rollback error:", rollbackError);
        }
      }
      return sendTransactionError(res, error, "Unable to update the sale item.");
    } finally {
      if (client) client.release();
    }
  }
);

router.delete(
  "/:transno/details/:saleDetailId",
  requireSalesPermission("sale_details.delete"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    const saleDetailId = normalizeSaleDetailId(req.params.saleDetailId);
    if (!transNo || !saleDetailId) {
      return res.status(400).json({ status: "error", message: "Invalid transaction or product." });
    }

    let client;
    let transactionOpen = false;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionOpen = true;

      if (!(await loadActiveSale(client, transNo))) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const result = await client.query(
        `DELETE FROM public.salesdetail
         WHERE transno = $1
           AND sale_detail_id = $2
         RETURNING transno, sale_detail_id`,
        [transNo, saleDetailId]
      );
      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale item was not found.",
        });
      }

      await client.query("COMMIT");
      transactionOpen = false;
      return res.json({
        status: "success",
        message: "Sale item removed successfully.",
      });
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Sale detail rollback error:", rollbackError);
        }
      }
      return sendTransactionError(res, error, "Unable to remove the sale item.");
    } finally {
      if (client) client.release();
    }
  }
);

router.get(
  "/:transno/payments",
  requireSalesPermission(["payment.view", "payment.add"]),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    if (!transNo) {
      return res.status(400).json({ status: "error", message: "Invalid transaction number." });
    }

    try {
      const balanceResult = await pool.query(
        `SELECT balances.transno, balances.salesdate::TEXT AS salesdate,
                balances.custno,
                balances.custname, balances.sales_total,
                balances.sales_total_is_complete, balances.payment_count,
                balances.payments_received, balances.outstanding_balance,
                balances.balance_is_complete
         FROM public.vw_sales_transaction_balances AS balances
         JOIN public.sales AS sales ON sales.transno = balances.transno
         WHERE balances.transno = $1
           AND COALESCE((to_jsonb(sales)->>'is_deleted')::BOOLEAN, FALSE) = FALSE`,
        [transNo]
      );

      if (balanceResult.rowCount === 0) {
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const paymentsResult = await pool.query(
        `SELECT orno, paydate::TEXT AS paydate, amount, transno
         FROM public.payment
         WHERE transno = $1
         ORDER BY paydate DESC NULLS LAST, orno DESC`,
        [transNo]
      );

      return res.json({
        status: "success",
        sale: balanceResult.rows[0],
        payments: paymentsResult.rows,
      });
    } catch (error) {
      console.error("Sale payments error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to retrieve transaction payments.",
      });
    }
  }
);

router.post(
  "/:transno/payments",
  requireSalesPermission("payment.add"),
  async (req, res) => {
    const transNo = normalizeTransactionNumber(req.params.transno);
    const payDate = typeof req.body?.payDate === "string" ? req.body.payDate.trim() : "";
    const amountCents = parsePaymentCents(req.body?.amount);

    if (!transNo || !isValidDate(payDate) || amountCents === null) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid transaction, payment date, and positive amount up to two decimal places.",
      });
    }

    let client;
    let transactionOpen = false;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionOpen = true;

      const sale = await loadActiveSale(client, transNo);
      if (!sale) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(404).json({
          status: "error",
          message: "The sale was not found or is no longer available.",
        });
      }

      const balanceResult = await client.query(
        `SELECT sales_total, sales_total_is_complete,
                payments_received, outstanding_balance, balance_is_complete,
                CURRENT_DATE::TEXT AS today
         FROM public.vw_sales_transaction_balances
         WHERE transno = $1`,
        [transNo]
      );
      const balance = balanceResult.rows[0];
      if (!balance || !balance.balance_is_complete) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(409).json({
          status: "error",
          message: "This transaction has an incomplete sales or payment balance and cannot accept a payment.",
        });
      }

      if (payDate < String(sale.salesdate).slice(0, 10) || payDate > balance.today) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(400).json({
          status: "error",
          message: "Payment date must be on or after the sales date and cannot be in the future.",
        });
      }

      const outstandingCents = decimalToCents(balance.outstanding_balance);
      if (outstandingCents === null || amountCents > outstandingCents) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return res.status(400).json({
          status: "error",
          message: "Payment amount cannot exceed the transaction's outstanding balance.",
        });
      }

      const result = await client.query(
        `INSERT INTO public.payment (paydate, amount, transno)
         VALUES ($1, $2, $3)
         RETURNING orno, paydate::TEXT AS paydate, amount, transno`,
        [payDate, (amountCents / 100).toFixed(2), transNo]
      );
      const updatedBalanceResult = await client.query(
        `SELECT sales_total, sales_total_is_complete,
                payments_received, outstanding_balance, balance_is_complete
         FROM public.vw_sales_transaction_balances
         WHERE transno = $1`,
        [transNo]
      );

      await client.query("COMMIT");
      transactionOpen = false;
      return res.status(201).json({
        status: "success",
        message: `Payment ${result.rows[0].orno} recorded successfully.`,
        payment: result.rows[0],
        balance: updatedBalanceResult.rows[0],
      });
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Payment rollback error:", rollbackError);
        }
      }

      if (error.code === "23505") {
        return res.status(409).json({
          status: "error",
          message: "The receipt number could not be uniquely saved. Please retry.",
        });
      }
      if (error.code === "23503") {
        return res.status(404).json({
          status: "error",
          message: "The sale is no longer available for payment.",
        });
      }
      if (error.code === "22001" || error.code === "22003" || error.code === "22P02") {
        return res.status(400).json({
          status: "error",
          message: "Enter a valid payment amount and date.",
        });
      }

      console.error("Record payment error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to record the payment.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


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
       RETURNING transno, salesdate::TEXT AS salesdate, custno, empno`,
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
