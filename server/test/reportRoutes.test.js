const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const express = require("express");

const reportPermissions = new Map([
  ["product-viewer", new Set(["reports.product_master_list"])],
  ["active-viewer", new Set(["reports.active_employees"])],
  ["all-viewer", new Set(["reports.all_employees"])],
  ["history-viewer", new Set(["reports.employee_job_history"])],
  [
    "multi-viewer",
    new Set([
      "reports.product_master_list",
      "reports.active_employees",
      "reports.all_employees",
      "reports.employee_job_history",
    ]),
  ],
  ["no-rights", new Set()],
  ["deleted-rights-viewer", new Set(["reports.product_master_list"])],
]);
const accounts = new Map([
  ...[...reportPermissions.keys()].map((userid) => [
    userid,
    { userid, role_name: "User" },
  ]),
  ["root-viewer", { userid: "root-viewer", role_name: "Superadmin" }],
  ["inactive-viewer", null],
  ["deleted-rights-viewer", { userid: "deleted-rights-viewer", role_name: "User" }],
]);
const dataQueryCalls = [];
const database = {
  async query(sql, values = []) {
    if (sql.includes("FROM public.app_user AS u")) {
      const account = accounts.get(values[0]);
      return { rows: account ? [account] : [], rowCount: account ? 1 : 0 };
    }

    if (sql.includes("FROM public.user_permission")) {
      const hasPermission = values[0] !== "deleted-rights-viewer" && reportPermissions
        .get(values[0])
        ?.has(values[1]);
      return {
        rows: hasPermission ? [{ allowed: 1 }] : [],
        rowCount: hasPermission ? 1 : 0,
      };
    }

    dataQueryCalls.push({ sql, values });
    return { rows: [{ fixture: "isolated report fixture" }], rowCount: 1 };
  },
};

const databaseModule = require.resolve("../src/config/database");
require.cache[databaseModule] = {
  id: databaseModule,
  filename: databaseModule,
  loaded: true,
  exports: database,
};

const reportRoutes = require("../src/routes/reportRoutes");
const app = express();
app.use((req, res, next) => {
  const userid = req.headers["x-user-id"];
  if (userid) req.session = { user: { userid } };
  next();
});
app.use("/api/reports", reportRoutes);

const reportSpecs = [
  {
    path: "/product-master-list",
    permission: "reports.product_master_list",
    user: "product-viewer",
    query: /FROM public\.product AS product/,
  },
  {
    path: "/active-employees",
    permission: "reports.active_employees",
    user: "active-viewer",
    query: /employee\.sepdate IS NULL/,
  },
  {
    path: "/all-employees",
    permission: "reports.all_employees",
    user: "all-viewer",
    query: /\(employee\.sepdate IS NULL\) AS is_active/,
  },
  {
    path: "/employee-job-history",
    permission: "reports.employee_job_history",
    user: "history-viewer",
    query: /FROM public\.jobhistory AS history/,
  },
];

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/reports`;
});

test.after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

for (const report of reportSpecs) {
  test(`${report.path} requires its individual report permission`, async () => {
    dataQueryCalls.length = 0;
    const otherReportViewer = reportSpecs.find(
      (candidate) => candidate.path !== report.path
    );
    const denied = await fetch(`${baseUrl}${report.path}`, {
      headers: { "x-user-id": otherReportViewer.user },
    });
    const deniedData = await denied.json();
    assert.equal(denied.status, 403);
    assert.match(deniedData.message, new RegExp(report.permission.replaceAll(".", "\\.")));
    assert.equal(dataQueryCalls.length, 0);

    const allowed = await fetch(`${baseUrl}${report.path}`, {
      headers: { "x-user-id": report.user },
    });
    const allowedData = await allowed.json();
    assert.equal(allowed.status, 200);
    assert.equal(allowedData.report, report.path.slice(1));
    assert.deepEqual(allowedData.rows, [{ fixture: "isolated report fixture" }]);
    assert.match(dataQueryCalls[0].sql, report.query);
  });

  test(`${report.path} denies unauthenticated access`, async () => {
    const response = await fetch(`${baseUrl}${report.path}`);
    const data = await response.json();
    assert.equal(response.status, 401);
    assert.match(data.message, /logged in/i);
  });
}

test("inactive accounts, missing rights, and deleted report permissions are denied", async () => {
  const inactive = await fetch(`${baseUrl}/product-master-list`, {
    headers: { "x-user-id": "inactive-viewer" },
  });
  assert.equal(inactive.status, 401);

  const response = await fetch(`${baseUrl}/product-master-list`, {
    headers: { "x-user-id": "no-rights" },
  });
  assert.equal(response.status, 403);

  const deletedRight = await fetch(`${baseUrl}/product-master-list`, {
    headers: { "x-user-id": "deleted-rights-viewer" },
  });
  assert.equal(deletedRight.status, 403);
});

test("Superadmin bypasses individual report permission assignments", async () => {
  const responses = await Promise.all(
    reportSpecs.map((report) =>
      fetch(`${baseUrl}${report.path}`, {
        headers: { "x-user-id": "root-viewer" },
      })
    )
  );
  assert.deepEqual(responses.map((response) => response.status), [200, 200, 200, 200]);
});

test("Product Master List selects the latest active price effective today or earlier", async () => {
  await fetch(`${baseUrl}/product-master-list`, {
    headers: { "x-user-id": "product-viewer" },
  });
  const query = dataQueryCalls[dataQueryCalls.length - 1].sql;
  assert.match(query, /price\.effdate <= CURRENT_DATE/);
  assert.match(query, /price\.is_deleted = FALSE/);
  assert.match(query, /ORDER BY price\.effdate DESC/);
});

test("Employee Job History supports a validated, parameterized employee filter", async () => {
  const response = await fetch(
    `${baseUrl}/employee-job-history?empno=00001`,
    { headers: { "x-user-id": "history-viewer" } }
  );
  assert.equal(response.status, 200);
  assert.deepEqual(dataQueryCalls[dataQueryCalls.length - 1].values, ["00001"]);

  const invalid = await fetch(
    `${baseUrl}/employee-job-history?empno=not-a-valid-id`,
    { headers: { "x-user-id": "history-viewer" } }
  );
  assert.equal(invalid.status, 400);
});
