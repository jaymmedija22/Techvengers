// Isolated browser demo: this server never imports or connects to the configured
// database. Every user, permission, and sales line below is synthetic.
const cors = require("cors");
const express = require("express");

const demoUser = {
  userid: "reports-demo-user",
  firstname: "Reports",
  lastname: "Demo",
  role_name: "User",
  permissions: [
    "reports.top_customers",
    "reports.top_products",
    "reports.top_sales",
    "reports.product_master_list",
    "reports.active_employees",
    "reports.all_employees",
    "reports.employee_job_history",
  ],
};

const demoLines = [
  {
    transno: "TR900001",
    salesdate: "2026-01-03",
    custno: "C9001",
    custname: "Northwind Demo",
    empno: "E9001",
    salesperson_name: "Riley Demo",
    prodcode: "P9001",
    product_description: "Synthetic starter kit",
    quantity: "3.00",
    line_amount: "450.00",
  },
  {
    transno: "TR900001",
    salesdate: "2026-01-03",
    custno: "C9001",
    custname: "Northwind Demo",
    empno: "E9001",
    salesperson_name: "Riley Demo",
    prodcode: "P9002",
    product_description: "Synthetic refill pack",
    quantity: "2.00",
    line_amount: "80.00",
  },
  {
    transno: "TR900002",
    salesdate: "2026-02-14",
    custno: "C9002",
    custname: "Contoso Demo",
    empno: "E9002",
    salesperson_name: "Jordan Demo",
    prodcode: "P9001",
    product_description: "Synthetic starter kit",
    quantity: "5.00",
    line_amount: "750.00",
  },
  {
    transno: "TR900003",
    salesdate: "2026-02-28",
    custno: "C9001",
    custname: "Northwind Demo",
    empno: "E9001",
    salesperson_name: "Riley Demo",
    prodcode: "P9002",
    product_description: "Synthetic refill pack",
    quantity: "4.00",
    line_amount: "160.00",
  },
  {
    transno: "TR900004",
    salesdate: "2026-03-01",
    custno: "C9003",
    custname: "Fabrikam Demo",
    empno: "E9003",
    salesperson_name: "Casey Demo",
    prodcode: "P9003",
    product_description: "Synthetic accessory",
    quantity: "1.00",
    line_amount: "35.00",
  },
];

const permissionSet = new Set(demoUser.permissions);
const database = {
  async query(sql, values = []) {
    if (sql.includes("FROM public.app_user AS u")) {
      return {
        rows: [{ userid: demoUser.userid, role_name: demoUser.role_name }],
        rowCount: 1,
      };
    }

    if (sql.includes("FROM public.user_permission")) {
      const allowed = permissionSet.has(values[1]);
      return { rows: allowed ? [{ allowed: 1 }] : [], rowCount: allowed ? 1 : 0 };
    }

    if (sql.includes("FROM public.vw_sales_line_amounts")) {
      const [startDate, endDate] = values;
      const rows = demoLines.filter(
        (line) => line.salesdate >= startDate && line.salesdate <= endDate
      );
      return { rows, rowCount: rows.length };
    }

    return { rows: [], rowCount: 0 };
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
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const port = Number(process.env.PORT || 3001);

app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json());
app.use((req, res, next) => {
  req.session = { user: { userid: demoUser.userid } };
  next();
});
app.get("/api/auth/me", (req, res) => {
  res.json({ status: "success", user: demoUser });
});
app.use("/api/reports", reportRoutes);
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Synthetic reports demo API" });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Synthetic reports demo API listening on http://127.0.0.1:${port}`);
  console.log("No live database connection is configured or used.");
});
