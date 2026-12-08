const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const express = require("express");

const permissions = new Map([
  ["sales-viewer", new Set(["sales.view"])],
  ["sales-creator", new Set(["sales.add"])],
  ["sales-user", new Set(["sales.view", "sales.add"])],
  ["sales-deleter", new Set(["sales.view", "sales.delete"])],
  ["sales-restorer", new Set(["sales.view", "sales.restore"])],
  ["details-viewer", new Set(["sale_details.view"])],
  ["details-manager", new Set([
    "sale_details.view",
    "sale_details.add",
    "sale_details.edit",
    "sale_details.delete",
  ])],
  ["payment-viewer", new Set(["payment.view"])],
  ["payment-recorder", new Set(["payment.view", "payment.add"])],
  ["payment-add-only", new Set(["payment.add"])],
]);
let duplicateTransactionNumber = false;
let exhaustedTransactionNumbers = false;
let connectionCount = 0;
let detailRows = [];
let noHistoricalPrice = false;
let currentUnitPrice = 12.5;
let currentPriceEffectiveDate = "2026-01-01";
let nextSaleDetailId = 1;
let paymentRows = [];
let paymentSalesTotal = 100;
let paymentSaleDate = "2026-12-02";
let paymentToday = "2026-12-07";
let activeSaleDateQuery = "";
let incompletePaymentBalance = false;
let nextReceiptNumber = 159;
let saleIsDeleted = false;

function getPaymentBalance(transno) {
  const received = paymentRows
    .filter((payment) => payment.transno === transno)
    .reduce((total, payment) => total + Number(payment.amount), 0);
  return {
    transno,
    salesdate: "2026-12-02",
    custno: "C0001",
    custname: "Acme",
    sales_total: paymentSalesTotal,
    sales_total_is_complete: !incompletePaymentBalance,
    payment_count: paymentRows.filter((payment) => payment.transno === transno).length,
    payments_received: incompletePaymentBalance ? null : received,
    outstanding_balance: incompletePaymentBalance ? null : paymentSalesTotal - received,
    balance_is_complete: !incompletePaymentBalance,
  };
}

const database = {
  async query(sql, values = []) {
    if (sql.includes("FROM public.app_user")) {
      if (values[0] === "inactive") return { rows: [], rowCount: 0 };
      return {
        rows: [{
          userid: values[0],
          role_name: values[0] === "superadmin" ? "Superadmin" : "User",
        }],
        rowCount: 1,
      };
    }

    if (sql.includes("FROM public.user_permission")) {
      const requestedRights = Array.isArray(values[1]) ? values[1] : [values[1]];
      const allowed = requestedRights.some((right) => (
        permissions.get(values[0])?.has(right) || false
      ));
      return { rows: allowed ? [{ allowed: 1 }] : [], rowCount: allowed ? 1 : 0 };
    }

    if (sql.includes("UPDATE public.sales")) {
      if (sql.includes("SET is_deleted = TRUE")) {
        if (saleIsDeleted) return { rows: [], rowCount: 0 };
        saleIsDeleted = true;
        return {
          rows: [{
            transno: values[0],
            is_deleted: true,
            deleted_at: "2026-12-08T10:00:00.000Z",
            deleted_by: values[1],
          }],
          rowCount: 1,
        };
      }

      if (!saleIsDeleted) return { rows: [], rowCount: 0 };
      saleIsDeleted = false;
      return {
        rows: [{
          transno: values[0],
          is_deleted: false,
          deleted_at: "2026-12-08T10:00:00.000Z",
          deleted_by: 7,
          restored_at: "2026-12-08T11:00:00.000Z",
          restored_by: values[1],
        }],
        rowCount: 1,
      };
    }

    if (
      sql.includes("SELECT sales.transno, sales.salesdate::TEXT AS salesdate")
      && sql.includes("sales.custno, customer.custname")
    ) {
      return {
        rows: values[0]
          ? [{ transno: "TR000002", is_deleted: true, deleted_at: "2026-12-08T10:00:00.000Z" }]
          : [{ transno: "TR000001", is_deleted: false, deleted_at: null }],
        rowCount: 1,
      };
    }

    if (
      sql.includes("SELECT sales.transno, sales.salesdate::TEXT AS salesdate")
      && sql.includes("sales.custno, customer.custname")
    ) {
      return {
        rows: [{
          transno: "TR000001",
          salesdate: "2026-12-02",
          custno: "C0001",
          custname: "Acme",
          empno: "00001",
          firstname: "Sam",
          lastname: "Seller",
        }],
        rowCount: 1,
      };
    }

    if (sql.includes("AS balance_status")) {
      const currentBalance = getPaymentBalance("TR000001");
      const currentStatus = !currentBalance.balance_is_complete
        ? "incomplete"
        : currentBalance.outstanding_balance > 0
          ? "outstanding"
          : currentBalance.outstanding_balance < 0
            ? "credit"
            : "paid";
      return {
        rows: [
          {
            ...currentBalance,
            missing_payment_amount_count: 0,
            balance_status: currentStatus,
          },
          {
            ...getPaymentBalance("TR000002"),
            sales_total: 100,
            payments_received: 100,
            outstanding_balance: 0,
            missing_payment_amount_count: 0,
            balance_status: "paid",
          },
          {
            ...getPaymentBalance("TR000003"),
            sales_total: null,
            payments_received: 0,
            outstanding_balance: null,
            sales_total_is_complete: false,
            balance_is_complete: false,
            missing_payment_amount_count: 0,
            balance_status: "incomplete",
          },
        ],
        rowCount: 3,
      };
    }

    if (sql.includes("WITH transaction_balances AS")) {
      return {
        rows: [
          {
            custno: "C0001",
            custname: "Acme",
            is_deleted: false,
            transaction_count: 2,
            sales_total: 200,
            payments_received: 125,
            outstanding_balance: 75,
            balance_is_complete: true,
            incomplete_transaction_count: 0,
          },
        ],
        rowCount: 1,
      };
    }

    if (sql.includes("FROM public.vw_sales_totals")) {
      return {
        rows: [{
          transno: values[0],
          salesdate: "2026-12-02",
          custno: "C0001",
          custname: "Acme",
          empno: "00001",
          salesperson_name: "Sam Seller",
          line_item_count: detailRows.length,
          sales_total: detailRows.reduce(
            (total, detail) => total + Number((detail.quantity * detail.unitprice).toFixed(2)),
            0,
          ),
          total_is_complete: true,
        }],
        rowCount: 1,
      };
    }

    if (sql.includes("FROM public.vw_sales_transaction_balances AS balances")) {
      return {
        rows: values[0] === "TR000001" ? [getPaymentBalance(values[0])] : [],
        rowCount: values[0] === "TR000001" ? 1 : 0,
      };
    }

    if (sql.includes("FROM public.payment")) {
      const rows = paymentRows
        .filter((payment) => payment.transno === values[0])
        .sort((left, right) => right.paydate.localeCompare(left.paydate))
        .map((payment) => ({ ...payment }));
      return { rows, rowCount: rows.length };
    }

    if (sql.includes("FROM public.vw_sales_line_amounts")) {
      return {
        rows: detailRows.map((detail) => ({
          ...detail,
          product_description: "Demo Product",
          line_amount: Number((detail.quantity * detail.unitprice).toFixed(2)),
        })),
        rowCount: detailRows.length,
      };
    }

    if (sql.includes("LEFT JOIN public.vw_active_products")) {
      return {
        rows: values[0] === "TR000001"
          ? [{
            transno: "TR000001",
            salesdate: "2026-12-02",
            prodcode: "D90001",
            description: "Demo Product",
            unit: "pc",
            unitprice: 12.5,
            price_effdate: "2026-01-01",
          }]
          : [],
        rowCount: values[0] === "TR000001" ? 1 : 0,
      };
    }

    if (sql.includes("FROM public.customer") && sql.includes("ORDER BY custname")) {
      return { rows: [{ custno: "C0001", custname: "Acme" }], rowCount: 1 };
    }

    if (sql.includes("FROM public.employee") && sql.includes("ORDER BY lastname")) {
      return {
        rows: [{ empno: "00001", firstname: "Sam", lastname: "Seller" }],
        rowCount: 1,
      };
    }

    throw new Error(`Unexpected database query in sales route test: ${sql}`);
  },

  async connect() {
    connectionCount += 1;
    return {
      async query(sql, values = []) {
        if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
          return { rows: [], rowCount: 0 };
        }

        if (sql.includes("FROM public.sales") && sql.includes("FOR UPDATE")) {
          activeSaleDateQuery = sql;
          return values[0] === "TR000001" && !saleIsDeleted
            ? { rows: [{ salesdate: paymentSaleDate }], rowCount: 1 }
            : { rows: [], rowCount: 0 };
        }

        if (sql.includes("FROM public.vw_sales_transaction_balances")) {
          return {
            rows: values[0] === "TR000001"
              ? [{
                ...getPaymentBalance(values[0]),
                today: paymentToday,
              }]
              : [],
            rowCount: values[0] === "TR000001" ? 1 : 0,
          };
        }

        if (sql.includes("INSERT INTO public.payment")) {
          const payment = {
            orno: `OR${String(nextReceiptNumber++).padStart(6, "0")}`,
            paydate: values[0],
            amount: values[1],
            transno: values[2],
          };
          paymentRows.push(payment);
          return { rows: [payment], rowCount: 1 };
        }

        if (sql.includes("FROM public.product")) {
          return values[0] === "D90001"
            ? { rows: [{ found: true }], rowCount: 1 }
            : { rows: [], rowCount: 0 };
        }

        if (sql.includes("FROM public.pricehist")) {
          return !noHistoricalPrice && values[0] === "D90001"
            ? {
              rows: [{
                unitprice: currentUnitPrice,
                effdate: currentPriceEffectiveDate,
              }],
              rowCount: 1,
            }
            : { rows: [], rowCount: 0 };
        }

        if (sql.includes("INSERT INTO public.salesdetail")) {
          const detail = {
            transno: values[0],
            sale_detail_id: String(nextSaleDetailId++),
            prodcode: values[1],
            quantity: values[2],
            unitprice: values[3],
            price_effdate: values[4],
          };
          detailRows.push(detail);
          return { rows: [detail], rowCount: 1 };
        }

        if (sql.includes("UPDATE public.salesdetail")) {
          const detail = detailRows.find((row) => (
            row.transno === values[0] && row.sale_detail_id === values[1]
          ));
          if (!detail) return { rows: [], rowCount: 0 };
          detail.quantity = values[2];
          return { rows: [detail], rowCount: 1 };
        }

        if (sql.includes("DELETE FROM public.salesdetail")) {
          const index = detailRows.findIndex((row) => (
            row.transno === values[0] && row.sale_detail_id === values[1]
          ));
          if (index < 0) return { rows: [], rowCount: 0 };
          const [detail] = detailRows.splice(index, 1);
          return { rows: [detail], rowCount: 1 };
        }

        if (sql.includes("FROM public.customer")) {
          return { rows: [{ found: true }], rowCount: values[0] === "C9999" ? 0 : 1 };
        }

        if (sql.includes("FROM public.employee")) {
          return { rows: [{ found: true }], rowCount: values[0] === "99999" ? 0 : 1 };
        }

        if (sql.includes("INSERT INTO public.sales")) {
          if (exhaustedTransactionNumbers) {
            exhaustedTransactionNumbers = false;
            const error = new Error("sequence limit exceeded");
            error.code = "2200H";
            throw error;
          }

          if (duplicateTransactionNumber) {
            duplicateTransactionNumber = false;
            const error = new Error("duplicate key");
            error.code = "23505";
            throw error;
          }

          return {
            rows: [{
              transno: "TR000999",
              salesdate: values[0],
              custno: values[1],
              empno: values[2],
            }],
            rowCount: 1,
          };
        }

        throw new Error(`Unexpected transaction query in sales route test: ${sql}`);
      },
      release() {},
    };
  },
};

const databaseModule = require.resolve("../src/config/database");
require.cache[databaseModule] = {
  id: databaseModule,
  filename: databaseModule,
  loaded: true,
  exports: database,
};

const salesRoutes = require("../src/routes/salesRoutes");
const app = express();
app.use(express.json());
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.session = { user: { userid: req.headers["x-user-id"] } };
  }
  next();
});
app.use("/api/sales", salesRoutes);

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("sales list requires an authenticated user and sales.view", async () => {
  const anonymous = await fetch(`${baseUrl}/api/sales`);
  const forbidden = await fetch(`${baseUrl}/api/sales`, {
    headers: { "x-user-id": "sales-creator" },
  });
  assert.equal(anonymous.status, 401);
  assert.equal(forbidden.status, 403);
});

test("sales list defaults to active transactions and supports deleted records", async () => {
  const activeResponse = await fetch(`${baseUrl}/api/sales`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const activeData = await activeResponse.json();
  const deletedResponse = await fetch(`${baseUrl}/api/sales?status=deleted`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const deletedData = await deletedResponse.json();
  const invalidResponse = await fetch(`${baseUrl}/api/sales?status=all`, {
    headers: { "x-user-id": "sales-viewer" },
  });

  assert.equal(activeResponse.status, 200);
  assert.equal(activeData.sales[0].is_deleted, false);
  assert.equal(deletedResponse.status, 200);
  assert.equal(deletedData.sales[0].is_deleted, true);
  assert.ok(deletedData.sales[0].deleted_at);
  assert.equal(invalidResponse.status, 400);
});

test("soft deleting a sale requires sales.delete and preserves child records", async () => {
  saleIsDeleted = false;
  const anonymous = await fetch(`${baseUrl}/api/sales/TR000001`, {
    method: "DELETE",
  });
  const forbidden = await fetch(`${baseUrl}/api/sales/TR000001`, {
    method: "DELETE",
    headers: { "x-user-id": "sales-viewer" },
  });
  const response = await fetch(`${baseUrl}/api/sales/TR000001`, {
    method: "DELETE",
    headers: { "x-user-id": "sales-deleter" },
  });
  const data = await response.json();

  assert.equal(anonymous.status, 401);
  assert.equal(forbidden.status, 403);
  assert.equal(response.status, 200);
  assert.equal(data.sale.is_deleted, true);
  assert.ok(data.sale.deleted_at);
  assert.equal(data.sale.deleted_by, "sales-deleter");
  assert.match(data.message, /details and payments were preserved/);

  const addDetailToDeletedSale = await fetch(
    `${baseUrl}/api/sales/TR000001/details`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "details-manager",
      },
      body: JSON.stringify({ prodCode: "D90001", quantity: 1 }),
    }
  );
  const addPaymentToDeletedSale = await fetch(
    `${baseUrl}/api/sales/TR000001/payments`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "payment-recorder",
      },
      body: JSON.stringify({ payDate: "2026-12-03", amount: "10.00" }),
    }
  );
  assert.equal(addDetailToDeletedSale.status, 404);
  assert.equal(addPaymentToDeletedSale.status, 404);
});

test("restoring a sale requires sales.restore and records actor and timestamp", async () => {
  saleIsDeleted = true;
  const anonymous = await fetch(`${baseUrl}/api/sales/TR000001/restore`, {
    method: "PATCH",
  });
  const forbidden = await fetch(`${baseUrl}/api/sales/TR000001/restore`, {
    method: "PATCH",
    headers: { "x-user-id": "sales-deleter" },
  });
  const response = await fetch(`${baseUrl}/api/sales/TR000001/restore`, {
    method: "PATCH",
    headers: { "x-user-id": "sales-restorer" },
  });
  const data = await response.json();

  assert.equal(anonymous.status, 401);
  assert.equal(forbidden.status, 403);
  assert.equal(response.status, 200);
  assert.equal(data.sale.is_deleted, false);
  assert.ok(data.sale.deleted_at);
  assert.ok(data.sale.restored_at);
  assert.equal(data.sale.restored_by, "sales-restorer");
});

test("transaction balances require payment access and identify outstanding, paid, and incomplete sales", async () => {
  const anonymous = await fetch(`${baseUrl}/api/sales/balances/transactions`);
  const denied = await fetch(`${baseUrl}/api/sales/balances/transactions`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const response = await fetch(`${baseUrl}/api/sales/balances/transactions`, {
    headers: { "x-user-id": "payment-viewer" },
  });
  const data = await response.json();

  assert.equal(anonymous.status, 401);
  assert.equal(denied.status, 403);
  assert.equal(response.status, 200);
  assert.equal(data.transactions[0].outstanding_balance, 100);
  assert.equal(data.transactions[0].balance_status, "outstanding");
  assert.equal(data.transactions[1].outstanding_balance, 0);
  assert.equal(data.transactions[1].balance_status, "paid");
  assert.equal(data.transactions[2].balance_is_complete, false);
  assert.equal(data.transactions[2].balance_status, "incomplete");
});

test("customer balances require payment access and return combined transaction balances", async () => {
  const anonymous = await fetch(`${baseUrl}/api/sales/balances/customers`);
  const denied = await fetch(`${baseUrl}/api/sales/balances/customers`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const response = await fetch(`${baseUrl}/api/sales/balances/customers`, {
    headers: { "x-user-id": "payment-viewer" },
  });
  const data = await response.json();

  assert.equal(anonymous.status, 401);
  assert.equal(denied.status, 403);
  assert.equal(response.status, 200);
  assert.equal(data.customers[0].transaction_count, 2);
  assert.equal(data.customers[0].sales_total, 200);
  assert.equal(data.customers[0].payments_received, 125);
  assert.equal(data.customers[0].outstanding_balance, 75);
  assert.equal(data.customers[0].balance_is_complete, true);
});

test("sale details require sale_details.view and return historical prices and totals", async () => {
    detailRows = [];
    const anonymous = await fetch(`${baseUrl}/api/sales/TR000001/details`);
    const denied = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      headers: { "x-user-id": "sales-viewer" },
    });
    const response = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      headers: { "x-user-id": "details-viewer" },
    });
    const data = await response.json();

    assert.equal(anonymous.status, 401);
    assert.equal(denied.status, 403);
    assert.equal(response.status, 200);
    assert.equal(data.sale.transno, "TR000001");
    assert.deepEqual(data.details, []);
  });

test("sale detail options return active products priced on the transaction date", async () => {
    const response = await fetch(`${baseUrl}/api/sales/TR000001/details/options`, {
      headers: { "x-user-id": "details-manager" },
    });
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.products[0].unitprice, 12.5);
    assert.equal(data.products[0].price_effdate, "2026-01-01");
  });

test("sale detail add, edit, and delete enforce permissions and keep parent association", async () => {
    detailRows = [];
    currentUnitPrice = 12.5;
    currentPriceEffectiveDate = "2026-01-01";
    const denied = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "details-viewer",
      },
      body: JSON.stringify({ prodCode: "D90001", quantity: 2 }),
    });
    assert.equal(denied.status, 403);

    const add = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "details-manager",
      },
      body: JSON.stringify({ prodCode: "d90001", quantity: "2.50" }),
    });
    const added = await add.json();
    assert.equal(add.status, 201);
    assert.equal(added.detail.transno, "TR000001");
    assert.ok(added.detail.sale_detail_id);
    assert.equal(added.detail.prodcode, "D90001");
    assert.equal(added.detail.unitprice, 12.5);

    const edit = await fetch(`${baseUrl}/api/sales/TR000001/details/${added.detail.sale_detail_id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "details-manager",
      },
      body: JSON.stringify({ quantity: "4" }),
    });
    const edited = await edit.json();
    assert.equal(edit.status, 200);
    assert.equal(edited.detail.quantity, 4);
    assert.equal(edited.detail.transno, "TR000001");
    assert.equal(edited.detail.unitprice, 12.5);

    const refreshedDetails = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      headers: { "x-user-id": "details-manager" },
    });
    const refreshed = await refreshedDetails.json();
    assert.equal(refreshed.details[0].line_amount, 50);
    assert.equal(refreshed.sale.sales_total, 50);

    const deniedRemove = await fetch(`${baseUrl}/api/sales/TR000001/details/${added.detail.sale_detail_id}`, {
      method: "DELETE",
      headers: { "x-user-id": "details-viewer" },
    });
    assert.equal(deniedRemove.status, 403);

    const remove = await fetch(`${baseUrl}/api/sales/TR000001/details/${added.detail.sale_detail_id}`, {
      method: "DELETE",
      headers: { "x-user-id": "details-manager" },
    });
    assert.equal(remove.status, 200);
    assert.deepEqual(detailRows, []);
  });

test("sale detail mutations reject invalid quantities, missing parents, and missing prices", async () => {
    detailRows = [];
    const headers = {
      "Content-Type": "application/json",
      "x-user-id": "details-manager",
    };
    const connectionsBeforeInvalidQuantity = connectionCount;
    const invalidQuantity = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prodCode: "D90001", quantity: 0 }),
    });
    assert.equal(invalidQuantity.status, 400);
    assert.equal(connectionCount, connectionsBeforeInvalidQuantity);

    const missingParent = await fetch(`${baseUrl}/api/sales/TR999999/details`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prodCode: "D90001", quantity: 1 }),
    });
    assert.equal(missingParent.status, 404);

    const add = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prodCode: "D90001", quantity: 1 }),
    });
    assert.equal(add.status, 201);

    noHistoricalPrice = true;
    const noPrice = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prodCode: "D90001", quantity: 1 }),
    });
    noHistoricalPrice = false;
    assert.equal(noPrice.status, 400);
  detailRows = [];
});

test("the same product can be added as separate price snapshots and totals use each snapshot", async () => {
  detailRows = [];
  currentUnitPrice = 150;
  currentPriceEffectiveDate = "2026-01-01";
  const headers = {
    "Content-Type": "application/json",
    "x-user-id": "details-manager",
  };

  const originalResponse = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
    method: "POST",
    headers,
    body: JSON.stringify({ prodCode: "D90001", quantity: 2 }),
  });
  const original = await originalResponse.json();
  assert.equal(originalResponse.status, 201);
  assert.equal(original.detail.unitprice, 150);

  currentUnitPrice = 120;
  currentPriceEffectiveDate = "2026-06-01";
  const secondResponse = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
    method: "POST",
    headers,
    body: JSON.stringify({ prodCode: "D90001", quantity: 3 }),
  });
  const second = await secondResponse.json();
  assert.equal(secondResponse.status, 201);
  assert.notEqual(second.detail.sale_detail_id, original.detail.sale_detail_id);
  assert.equal(second.detail.unitprice, 120);
  assert.equal(detailRows.length, 2);

  const editResponse = await fetch(
    `${baseUrl}/api/sales/TR000001/details/${original.detail.sale_detail_id}`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ quantity: "4" }),
    },
  );
  const edited = await editResponse.json();
  assert.equal(editResponse.status, 200);
  assert.equal(edited.detail.unitprice, 150);
  assert.equal(edited.detail.price_effdate, "2026-01-01");

  const detailsResponse = await fetch(`${baseUrl}/api/sales/TR000001/details`, {
    headers: { "x-user-id": "details-manager" },
  });
  const details = await detailsResponse.json();
  assert.deepEqual(
    details.details.map(({ sale_detail_id, unitprice, line_amount }) => ({
      sale_detail_id,
      unitprice,
      line_amount,
    })),
    [
      {
        sale_detail_id: original.detail.sale_detail_id,
        unitprice: 150,
        line_amount: 600,
      },
      {
        sale_detail_id: second.detail.sale_detail_id,
        unitprice: 120,
        line_amount: 360,
      },
    ],
  );
  assert.equal(details.sale.line_item_count, 2);
  assert.equal(details.sale.sales_total, 960);

  const removeOriginalResponse = await fetch(
    `${baseUrl}/api/sales/TR000001/details/${original.detail.sale_detail_id}`,
    { method: "DELETE", headers: { "x-user-id": "details-manager" } },
  );
  assert.equal(removeOriginalResponse.status, 200);
  assert.deepEqual(detailRows.map((detail) => detail.sale_detail_id), [
    second.detail.sale_detail_id,
  ]);
});

test("sales list returns transactions and supports parameterized search", async () => {
  const response = await fetch(`${baseUrl}/api/sales?q=Acme%25`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.sales[0].transno, "TR000001");
});

test("sale options require sales.add and return active customer and employee choices", async () => {
  const response = await fetch(`${baseUrl}/api/sales/options`, {
    headers: { "x-user-id": "sales-creator" },
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.customers[0].custno, "C0001");
  assert.equal(data.employees[0].empno, "00001");

  const denied = await fetch(`${baseUrl}/api/sales/options`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  assert.equal(denied.status, 403);
});

test("sale creation requires sales.add", async () => {
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-viewer",
    },
    body: JSON.stringify({
      salesDate: "2026-12-02",
      custNo: "C0001",
      empNo: "00001",
    }),
  });

  assert.equal(response.status, 403);
});

test("sale creation validates required fields before opening a database transaction", async () => {
  const before = connectionCount;
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-user",
    },
    body: JSON.stringify({
      salesDate: "2026-02-30",
      custNo: "C0001",
      empNo: "00001",
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(connectionCount, before);
});

test("sale creation rejects customer or salesperson records that are no longer active", async () => {
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-user",
    },
    body: JSON.stringify({
      salesDate: "2026-12-02",
      custNo: "C9999",
      empNo: "00001",
    }),
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.match(data.message, /active customer and salesperson/);
});

test("sale creation uses a database-generated transaction number", async () => {
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-user",
    },
    body: JSON.stringify({
      salesDate: "2026-12-02",
      custNo: "c0001",
      empNo: "00001",
    }),
  });
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.sale.transno, "TR000999");
  assert.equal(data.sale.custno, "C0001");
});

test("sale creation rejects a generated transaction number conflict", async () => {
  duplicateTransactionNumber = true;
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-user",
    },
    body: JSON.stringify({
      salesDate: "2026-12-02",
      custNo: "C0001",
      empNo: "00001",
    }),
  });

  assert.equal(response.status, 409);
});

test("sale creation reports when the transaction number range is exhausted", async () => {
  exhaustedTransactionNumbers = true;
  const response = await fetch(`${baseUrl}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "sales-user",
    },
    body: JSON.stringify({
      salesDate: "2026-12-02",
      custNo: "C0001",
      empNo: "00001",
    }),
  });
  const data = await response.json();

  assert.equal(response.status, 409);
  assert.match(data.message, /range is exhausted/);
});

test("payment history requires payment.view and returns transaction balance details", async () => {
  paymentRows = [{
    orno: "OR000158",
    paydate: "2026-12-03",
    amount: "25.00",
    transno: "TR000001",
  }];
  paymentSalesTotal = 100;
  incompletePaymentBalance = false;

  const anonymous = await fetch(`${baseUrl}/api/sales/TR000001/payments`);
  const denied = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    headers: { "x-user-id": "sales-viewer" },
  });
  const response = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    headers: { "x-user-id": "payment-viewer" },
  });
  const data = await response.json();

  assert.equal(anonymous.status, 401);
  assert.equal(denied.status, 403);
  assert.equal(response.status, 200);
  assert.equal(data.sale.sales_total, 100);
  assert.equal(data.sale.payments_received, 25);
  assert.equal(data.sale.outstanding_balance, 75);
  assert.deepEqual(data.payments.map((payment) => payment.orno), ["OR000158"]);

  const addOnlyView = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    headers: { "x-user-id": "payment-add-only" },
  });
  assert.equal(addOnlyView.status, 200);
});

test("payment recording stores a linked receipt and recalculates the outstanding balance", async () => {
  paymentRows = [];
  paymentSalesTotal = 100;
  incompletePaymentBalance = false;
  nextReceiptNumber = 159;
  const headers = {
    "Content-Type": "application/json",
    "x-user-id": "payment-recorder",
  };

  const response = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ payDate: "2026-12-03", amount: "40.25" }),
  });
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.payment.orno, "OR000159");
  assert.equal(data.payment.transno, "TR000001");
  assert.equal(data.payment.paydate, "2026-12-03");
  assert.equal(Number(data.payment.amount), 40.25);
  assert.equal(Number(data.balance.payments_received), 40.25);
  assert.equal(Number(data.balance.outstanding_balance), 59.75);
  assert.equal(paymentRows.length, 1);

  const updatedBalancesResponse = await fetch(
    `${baseUrl}/api/sales/balances/transactions`,
    { headers: { "x-user-id": "payment-viewer" } },
  );
  const updatedBalances = await updatedBalancesResponse.json();
  assert.equal(updatedBalancesResponse.status, 200);
  assert.equal(updatedBalances.transactions[0].payments_received, 40.25);
  assert.equal(updatedBalances.transactions[0].outstanding_balance, 59.75);

  const cumulativeOverpayment = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ payDate: "2026-12-04", amount: "59.76" }),
  });
  assert.equal(cumulativeOverpayment.status, 400);
  assert.equal(paymentRows.length, 1);
});

test("payment dated today is accepted for a sale dated two days earlier", async () => {
  paymentRows = [];
  paymentSaleDate = "2026-12-06";
  paymentToday = "2026-12-08";

  const response = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "payment-recorder",
    },
    body: JSON.stringify({ payDate: "2026-12-08", amount: "10.00" }),
  });
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.payment.paydate, "2026-12-08");
  assert.match(
    activeSaleDateQuery,
    /sales\.salesdate::TEXT AS salesdate/i
  );
  paymentRows = [];
  paymentSaleDate = "2026-12-02";
  paymentToday = "2026-12-07";
});

test("payment recording enforces permission and validates amount and date", async () => {
  paymentRows = [];
  paymentSalesTotal = 100;
  incompletePaymentBalance = false;
  const anonymous = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payDate: "2026-12-03", amount: "10.00" }),
  });
  const denied = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": "payment-viewer",
    },
    body: JSON.stringify({ payDate: "2026-12-03", amount: "10.00" }),
  });
  assert.equal(anonymous.status, 401);
  assert.equal(denied.status, 403);

  const invalidCases = [
    { payDate: "2026-12-03", amount: "0" },
    { payDate: "2026-12-03", amount: "-1" },
    { payDate: "2026-12-03", amount: "1.001" },
    { payDate: "2026-02-30", amount: "1.00" },
    { payDate: "2026-12-01", amount: "1.00" },
    { payDate: "2026-12-08", amount: "1.00" },
  ];
  for (const body of invalidCases) {
    const response = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "payment-recorder",
      },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 400, JSON.stringify(body));
  }
  assert.deepEqual(paymentRows, []);
});

test("payment recording rejects overpayment, incomplete balances, and missing sales", async () => {
  paymentRows = [];
  paymentSalesTotal = 100;
  incompletePaymentBalance = false;
  const headers = {
    "Content-Type": "application/json",
    "x-user-id": "payment-recorder",
  };

  const overpayment = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ payDate: "2026-12-03", amount: "100.01" }),
  });
  const overpaymentData = await overpayment.json();
  assert.equal(overpayment.status, 400);
  assert.match(overpaymentData.message, /outstanding balance/);

  incompletePaymentBalance = true;
  const incomplete = await fetch(`${baseUrl}/api/sales/TR000001/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ payDate: "2026-12-03", amount: "10.00" }),
  });
  assert.equal(incomplete.status, 409);
  incompletePaymentBalance = false;

  const missingSale = await fetch(`${baseUrl}/api/sales/TR999999/payments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ payDate: "2026-12-03", amount: "10.00" }),
  });
  assert.equal(missingSale.status, 404);
  assert.deepEqual(paymentRows, []);
});
