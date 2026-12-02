const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const express = require("express");

const permissions = new Map([
  ["sales-viewer", new Set(["sales.view"])],
  ["sales-creator", new Set(["sales.add"])],
  ["sales-user", new Set(["sales.view", "sales.add"])],
]);
let duplicateTransactionNumber = false;
let exhaustedTransactionNumbers = false;
let connectionCount = 0;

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
      const allowed = permissions.get(values[0])?.has(values[1]) || false;
      return { rows: allowed ? [{ allowed: 1 }] : [], rowCount: allowed ? 1 : 0 };
    }

    if (sql.includes("FROM public.sales AS sales")) {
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
