const MAX_TOP_N = 100;
const DEFAULT_TOP_N = 10;

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function parseTopN(value) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const topN = Number(value);
  return Number.isSafeInteger(topN) && topN >= 1 && topN <= MAX_TOP_N
    ? topN
    : null;
}

function parseScaledInteger(value) {
  if (value === null || value === undefined) return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) return null;

  return BigInt(match[1]) * 100n + BigInt((match[2] || "").padEnd(2, "0"));
}

function decimalFromScaledInteger(value) {
  return `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;
}

function compareDescending(left, right) {
  if (left > right) return -1;
  if (left < right) return 1;
  return 0;
}

function toTransaction(line) {
  return {
    transno: line.transno,
    salesdate: line.salesdate,
    custno: line.custno,
    custname: line.custname,
    empno: line.empno,
    salesperson_name: line.salesperson_name,
    lineCount: 0,
    salesCents: 0n,
    isComplete: true,
  };
}

function groupTransactions(lines) {
  const transactions = new Map();

  for (const line of lines) {
    let transaction = transactions.get(line.transno);
    if (!transaction) {
      transaction = toTransaction(line);
      transactions.set(line.transno, transaction);
    }

    transaction.lineCount += 1;
    const lineCents = parseScaledInteger(line.line_amount);
    const quantity = parseScaledInteger(line.quantity);
    if (lineCents === null || quantity === null) {
      transaction.isComplete = false;
    } else {
      transaction.salesCents += lineCents;
    }
  }

  return transactions;
}

function rankTopCustomers(lines, topN) {
  const customers = new Map();

  for (const transaction of groupTransactions(lines).values()) {
    if (!transaction.isComplete || transaction.lineCount === 0) continue;

    const customerKey = transaction.custno ?? "";
    let customer = customers.get(customerKey);
    if (!customer) {
      customer = {
        custno: transaction.custno,
        custname: transaction.custname,
        transaction_count: 0,
        salesCents: 0n,
      };
      customers.set(customerKey, customer);
    }

    customer.transaction_count += 1;
    customer.salesCents += transaction.salesCents;
  }

  return [...customers.values()]
    .sort((left, right) =>
      compareDescending(left.salesCents, right.salesCents) ||
      String(left.custno ?? "").localeCompare(String(right.custno ?? "")))
    .slice(0, topN)
    .map(({ salesCents, ...customer }, index) => ({
      ...customer,
      rank: index + 1,
      total_sales: decimalFromScaledInteger(salesCents),
    }));
}

function rankTopProducts(lines, topN) {
  const products = new Map();

  for (const line of lines) {
    const lineCents = parseScaledInteger(line.line_amount);
    const quantityHundredths = parseScaledInteger(line.quantity);
    if (lineCents === null || quantityHundredths === null) continue;

    let product = products.get(line.prodcode);
    if (!product) {
      product = {
        prodcode: line.prodcode,
        product_description: line.product_description,
        quantityHundredths: 0n,
        transactionNumbers: new Set(),
        salesCents: 0n,
      };
      products.set(line.prodcode, product);
    }

    product.quantityHundredths += quantityHundredths;
    product.transactionNumbers.add(line.transno);
    product.salesCents += lineCents;
  }

  return [...products.values()]
    .sort((left, right) =>
      compareDescending(left.salesCents, right.salesCents) ||
      compareDescending(left.quantityHundredths, right.quantityHundredths) ||
      String(left.prodcode).localeCompare(String(right.prodcode)))
    .slice(0, topN)
    .map(({ quantityHundredths, transactionNumbers, salesCents, ...product }, index) => ({
      ...product,
      rank: index + 1,
      quantity_sold: decimalFromScaledInteger(quantityHundredths),
      transaction_count: transactionNumbers.size,
      total_sales: decimalFromScaledInteger(salesCents),
    }));
}

function rankTopSales(lines, topN) {
  return [...groupTransactions(lines).values()]
    .filter((transaction) => transaction.isComplete && transaction.lineCount > 0)
    .sort((left, right) =>
      compareDescending(left.salesCents, right.salesCents) ||
      String(right.salesdate).localeCompare(String(left.salesdate)) ||
      String(left.transno).localeCompare(String(right.transno)))
    .slice(0, topN)
    .map(({ lineCount, salesCents, isComplete, ...sale }, index) => ({
      ...sale,
      rank: index + 1,
      line_item_count: lineCount,
      sales_total: decimalFromScaledInteger(salesCents),
    }));
}

module.exports = {
  DEFAULT_TOP_N,
  MAX_TOP_N,
  isValidDate,
  parseTopN,
  rankTopCustomers,
  rankTopProducts,
  rankTopSales,
};
