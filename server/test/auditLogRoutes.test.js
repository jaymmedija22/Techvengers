const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const express = require("express");

const queryCalls = [];
const auditEntries = [{
  audit_log_id: 12,
  changed_at: "2026-12-08T10:30:00.000Z",
  actor_user_id: 1,
  actor_name: "Hope Admin",
  actor_email: "admin@example.com",
  action_type: "GRANTED",
  right_code: "customers.add",
  action_description: "Add Customer",
  module_code: "customers",
  module_name: "Customer Management",
  affected_record_id: 7,
  affected_user_name: "Test User",
  affected_user_email: "test@example.com",
}];

const database = {
  async query(sql, values = []) {
    queryCalls.push({ sql, values });
    if (sql.includes("FROM public.app_user AS app_user")) {
      if (values[0] === "inactive") return { rows: [], rowCount: 0 };
      return {
        rows: [{
          role_name: values[0] === "superadmin" ? "Superadmin" : "Admin",
        }],
        rowCount: 1,
      };
    }

    if (sql.includes("SELECT DISTINCT\n           actor.userid")) {
      return {
        rows: [{
          user_id: 1,
          full_name: "Hope Admin",
          email: "admin@example.com",
        }],
        rowCount: 1,
      };
    }

    if (sql.includes("SELECT DISTINCT action")) {
      return { rows: [{ action: "GRANTED" }, { action: "REVOKED" }], rowCount: 2 };
    }

    if (sql.includes("SELECT DISTINCT module.module_code")) {
      return {
        rows: [{ module_code: "customers", module_name: "Customer Management" }],
        rowCount: 1,
      };
    }

    if (sql.includes("SELECT COUNT(*)::INTEGER AS total")) {
      return { rows: [{ total: 1 }], rowCount: 1 };
    }

    if (sql.includes("log.audit_log_id")) {
      return { rows: auditEntries, rowCount: auditEntries.length };
    }

    throw new Error(`Unexpected audit log query: ${sql}`);
  },
};

const databaseModule = require.resolve("../src/config/database");
require.cache[databaseModule] = {
  id: databaseModule,
  filename: databaseModule,
  loaded: true,
  exports: database,
};

const auditLogRoutes = require("../src/routes/auditLogRoutes");
const app = express();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.session = { user: { userid: req.headers["x-user-id"] } };
  }
  next();
});
app.use("/api/audit-logs", auditLogRoutes);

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

test("audit log API rejects unauthenticated, inactive, and non-Superadmin users", async () => {
  const anonymous = await fetch(`${baseUrl}/api/audit-logs`);
  const inactive = await fetch(`${baseUrl}/api/audit-logs`, {
    headers: { "x-user-id": "inactive" },
  });
  const nonSuperadmin = await fetch(`${baseUrl}/api/audit-logs`, {
    headers: { "x-user-id": "admin" },
  });

  assert.equal(anonymous.status, 401);
  assert.equal(inactive.status, 401);
  assert.equal(nonSuperadmin.status, 403);
});

test("Superadmin can retrieve read-only audit entries and pagination metadata", async () => {
  const response = await fetch(`${baseUrl}/api/audit-logs?page=1&pageSize=10`, {
    headers: { "x-user-id": "superadmin" },
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.entries[0].actor_name, "Hope Admin");
  assert.equal(data.entries[0].action_type, "GRANTED");
  assert.equal(data.entries[0].module_name, "Customer Management");
  assert.equal(data.entries[0].affected_record_id, 7);
  assert.equal(data.pagination.total, 1);
  assert.equal(data.pagination.totalPages, 1);

  const query = queryCalls.find((call) => call.sql.includes("log.audit_log_id"));
  assert.match(query.sql, /ORDER BY log\.changed_at DESC, log\.audit_log_id DESC/);
  assert.match(query.sql, /LIMIT \$7 OFFSET \$8/);
  assert.doesNotMatch(query.sql, /\b(INSERT|UPDATE|DELETE)\b/i);
});

test("audit log filters validate and parameterize user, action, module, dates, and search", async () => {
  queryCalls.length = 0;
  const response = await fetch(
    `${baseUrl}/api/audit-logs?userId=5&action=REVOKED&module=hr&startDate=2026-12-01&endDate=2026-12-08&q=salary`,
    { headers: { "x-user-id": "superadmin" } }
  );
  const data = await response.json();
  const recordQuery = queryCalls.find((call) => call.sql.includes("log.audit_log_id"));

  assert.equal(response.status, 200);
  assert.equal(data.entries.length, 1);
  assert.deepEqual(recordQuery.values, [
    5,
    "REVOKED",
    "hr",
    "2026-12-01T00:00:00.000Z",
    "2026-12-09T00:00:00.000Z",
    "%salary%",
    25,
    0,
  ]);
  assert.match(recordQuery.sql, /log\.actor_user_id = \$1/);
  assert.match(recordQuery.sql, /log\.action = \$2/);
  assert.match(recordQuery.sql, /module\.module_code = \$3/);
  assert.match(recordQuery.sql, /log\.changed_at < \$5::TIMESTAMPTZ/);
  assert.match(recordQuery.sql, /ILIKE \$6::TEXT/);
});

test("audit log filters reject invalid dates, reversed ranges, and invalid pagination", async () => {
  const urls = [
    "/api/audit-logs?startDate=2026-02-30",
    "/api/audit-logs?startDate=2026-12-09&endDate=2026-12-08",
    "/api/audit-logs?page=0",
    "/api/audit-logs?pageSize=101",
    "/api/audit-logs?userId=not-a-number",
  ];

  for (const url of urls) {
    const response = await fetch(`${baseUrl}${url}`, {
      headers: { "x-user-id": "superadmin" },
    });
    assert.equal(response.status, 400, url);
  }
});

test("audit log filter options require Superadmin access", async () => {
  const denied = await fetch(`${baseUrl}/api/audit-logs/options`, {
    headers: { "x-user-id": "admin" },
  });
  const response = await fetch(`${baseUrl}/api/audit-logs/options`, {
    headers: { "x-user-id": "superadmin" },
  });
  const data = await response.json();

  assert.equal(denied.status, 403);
  assert.equal(response.status, 200);
  assert.deepEqual(data.options.actions, ["GRANTED", "REVOKED"]);
  assert.equal(data.options.users[0].user_id, 1);
  assert.equal(data.options.modules[0].module_code, "customers");
});
