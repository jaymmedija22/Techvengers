const assert = require("node:assert/strict");
const test = require("node:test");
const {
  DEFAULT_TOP_N,
  MAX_TOP_N,
  isValidDate,
  parseTopN,
  rankTopCustomers,
  rankTopProducts,
  rankTopSales,
} = require("../src/reports/salesReportCalculations");

const lines = [
  {
    transno: "TR000001",
    salesdate: "2026-01-01",
    custno: "C001",
    custname: "Alpha Market",
    empno: "E001",
    salesperson_name: "A. Seller",
    prodcode: "P01",
    product_description: "Alpha item",
    quantity: "1.00",
    line_amount: "100.00",
  },
  {
    transno: "TR000001",
    salesdate: "2026-01-01",
    custno: "C001",
    custname: "Alpha Market",
    empno: "E001",
    salesperson_name: "A. Seller",
    prodcode: "P02",
    product_description: "Beta item",
    quantity: "1.00",
    line_amount: "20.00",
  },
  {
    transno: "TR000002",
    salesdate: "2026-01-31",
    custno: "C002",
    custname: "Beta Store",
    empno: "E002",
    salesperson_name: "B. Seller",
    prodcode: "P01",
    product_description: "Alpha item",
    quantity: "2.00",
    line_amount: "200.00",
  },
  {
    transno: "TR000003",
    salesdate: "2026-01-15",
    custno: "C001",
    custname: "Alpha Market",
    empno: "E001",
    salesperson_name: "A. Seller",
    prodcode: "P02",
    product_description: "Beta item",
    quantity: "3.00",
    line_amount: "60.00",
  },
  {
    transno: "TR000004",
    salesdate: "2026-01-20",
    custno: "C003",
    custname: "Incomplete Co.",
    empno: "E003",
    salesperson_name: "C. Seller",
    prodcode: "P03",
    product_description: "Unpriced item",
    quantity: "1.00",
    line_amount: null,
  },
];

test("validates real ISO dates and Top N limits", () => {
  assert.equal(isValidDate("2026-01-31"), true);
  assert.equal(isValidDate("2026-02-29"), false);
  assert.equal(isValidDate("2026-1-01"), false);
  assert.equal(parseTopN("1"), 1);
  assert.equal(parseTopN(String(MAX_TOP_N)), MAX_TOP_N);
  assert.equal(parseTopN("0"), null);
  assert.equal(parseTopN("101"), null);
  assert.equal(parseTopN("1.5"), null);
  assert.equal(parseTopN("-2"), null);
  assert.equal(DEFAULT_TOP_N, 10);
});

test("ranks customers by completed transaction totals and counts transactions once", () => {
  assert.deepEqual(rankTopCustomers(lines, 10), [
    {
      custno: "C002",
      custname: "Beta Store",
      transaction_count: 1,
      rank: 1,
      total_sales: "200.00",
    },
    {
      custno: "C001",
      custname: "Alpha Market",
      transaction_count: 2,
      rank: 2,
      total_sales: "180.00",
    },
  ]);
});

test("ranks products by snapshot line sales, then quantity and code", () => {
  assert.deepEqual(rankTopProducts(lines, 10), [
    {
      prodcode: "P01",
      product_description: "Alpha item",
      rank: 1,
      quantity_sold: "3.00",
      transaction_count: 2,
      total_sales: "300.00",
    },
    {
      prodcode: "P02",
      product_description: "Beta item",
      rank: 2,
      quantity_sold: "4.00",
      transaction_count: 2,
      total_sales: "80.00",
    },
  ]);
});

test("ranks sales by transaction total, then newest date and transaction number", () => {
  assert.deepEqual(
    rankTopSales(lines, 2).map((sale) => [
      sale.rank,
      sale.transno,
      sale.line_item_count,
      sale.sales_total,
    ]),
    [
      [1, "TR000002", 1, "200.00"],
      [2, "TR000001", 2, "120.00"],
    ]
  );
});

test("uses deterministic secondary ordering for tied product and sale totals", () => {
  const tied = [
    { ...lines[0], transno: "TR000010", salesdate: "2026-01-01", prodcode: "P10", line_amount: "10.00" },
    { ...lines[1], transno: "TR000009", salesdate: "2026-01-02", prodcode: "P11", line_amount: "10.00" },
    { ...lines[2], transno: "TR000008", salesdate: "2026-01-02", prodcode: "P12", line_amount: "10.00" },
  ];

  assert.deepEqual(
    rankTopSales(tied, 3).map((sale) => sale.transno),
    ["TR000008", "TR000009", "TR000010"]
  );
  assert.deepEqual(
    rankTopProducts(tied, 3).map((product) => product.prodcode),
    ["P12", "P10", "P11"]
  );
});

test("limits to Top N and preserves exact large decimal totals", () => {
  const largeLines = [
    { ...lines[0], transno: "TR000099", custno: "C099", custname: "Large" },
    {
      ...lines[1],
      transno: "TR000099",
      custno: "C099",
      custname: "Large",
      line_amount: "9999999999999999.99",
    },
  ];

  assert.equal(rankTopCustomers(largeLines, 1)[0].total_sales, "10000000000000099.99");
  assert.equal(rankTopProducts(lines, 1).length, 1);
  assert.equal(rankTopSales(lines, 1).length, 1);
});
