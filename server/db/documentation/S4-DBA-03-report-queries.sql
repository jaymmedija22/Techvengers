-- S4-DBA-03: HOPE ERP report queries
--
-- Sales report dates are inclusive. Supply a start date and end date with
-- start_date <= end_date. Top N must be validated by the caller as a positive
-- integer with an application-appropriate maximum.
--
-- Sales reports use vw_sales_totals and vw_sales_line_amounts from S4-DBA-01.
-- Incomplete sales totals and line amounts are excluded from rankings rather
-- than being presented as valid sales performance.
--
-- Product Master List includes active and soft-deleted products with a
-- current active price where one is available. Historical sales reports
-- retain products referenced by historical sale details.
--
-- Supporting indexes are created by:
-- server/db/migrations/0027_report_query_indexes.sql
--   idx_sales_salesdate_transno (salesdate, transno)
--   idx_salesdetail_prodcode_transno (prodcode, transno)
--
-- Prepare these statements once per database session.

-- 1. Product Master List, including deleted status and current active price.
PREPARE report_product_master_list AS
SELECT
    p.prodcode,
    p.description,
    p.unit,
    p.is_deleted,
    current_price.effdate AS price_effdate,
    current_price.unitprice
FROM public.product AS p
LEFT JOIN LATERAL (
    SELECT
        ph.effdate,
        ph.unitprice
    FROM public.pricehist AS ph
    WHERE ph.prodcode = p.prodcode
      AND ph.effdate <= CURRENT_DATE
      AND ph.is_deleted = FALSE
    ORDER BY ph.effdate DESC
    LIMIT 1
) AS current_price ON TRUE
ORDER BY p.prodcode;

-- 2. Active Employees. An employee is active when not separated.
PREPARE report_active_employees AS
SELECT
    e.empno,
    e.firstname,
    e.lastname,
    e.gender,
    e.birthdate,
    e.hiredate,
    e.sepdate
FROM public.employee AS e
WHERE e.sepdate IS NULL
ORDER BY e.lastname, e.firstname, e.empno;

-- 3. All Employees, including separated employees.
PREPARE report_all_employees AS
SELECT
    e.empno,
    e.firstname,
    e.lastname,
    e.gender,
    e.birthdate,
    e.hiredate,
    e.sepdate,
    (e.sepdate IS NULL) AS is_active
FROM public.employee AS e
ORDER BY e.lastname, e.firstname, e.empno;

-- 4. Employee Job History. Pass NULL for all employees or an employee number
-- to filter to one employee. Historical rows are ordered chronologically.
PREPARE report_employee_job_history(VARCHAR) AS
SELECT
    e.empno,
    e.firstname,
    e.lastname,
    jh.effdate,
    jh.jobcode,
    j.jobdesc,
    jh.deptcode,
    d.deptname,
    jh.salary
FROM public.jobhistory AS jh
JOIN public.employee AS e
    ON e.empno = jh.empno
LEFT JOIN public.job AS j
    ON j.jobcode = jh.jobcode
LEFT JOIN public.department AS d
    ON d.deptcode = jh.deptcode
WHERE $1 IS NULL OR jh.empno = $1
ORDER BY e.empno, jh.effdate, jh.jobcode, jh.deptcode;

-- 5. Top Customers by completed sales totals during an inclusive date range.
PREPARE report_top_customers(DATE, DATE, INTEGER) AS
SELECT
    sales.custno,
    sales.custname,
    COUNT(*) AS transaction_count,
    SUM(sales.sales_total) AS total_sales
FROM public.vw_sales_totals AS sales
WHERE sales.salesdate >= $1
  AND sales.salesdate < ($2 + 1)
  AND sales.total_is_complete
GROUP BY sales.custno, sales.custname
ORDER BY total_sales DESC, sales.custno
LIMIT $3;

-- 6. Top Products by completed line amount and quantity during an inclusive
-- date range. The primary ranking is revenue, then quantity, then product.
PREPARE report_top_products(DATE, DATE, INTEGER) AS
SELECT
    lines.prodcode,
    lines.product_description,
    SUM(lines.quantity) AS quantity_sold,
    COUNT(DISTINCT lines.transno) AS transaction_count,
    SUM(lines.line_amount) AS total_sales
FROM public.vw_sales_line_amounts AS lines
WHERE lines.salesdate >= $1
  AND lines.salesdate < ($2 + 1)
  AND lines.line_amount IS NOT NULL
  AND lines.quantity IS NOT NULL
GROUP BY lines.prodcode, lines.product_description
ORDER BY total_sales DESC, quantity_sold DESC, lines.prodcode
LIMIT $3;

-- 7. Top Sales transactions by completed transaction total during an
-- inclusive date range. Transactions without detail lines are not ranked.
PREPARE report_top_sales(DATE, DATE, INTEGER) AS
SELECT
    sales.transno,
    sales.salesdate,
    sales.custno,
    sales.custname,
    sales.empno,
    sales.salesperson_name,
    sales.line_item_count,
    sales.sales_total
FROM public.vw_sales_totals AS sales
WHERE sales.salesdate >= $1
  AND sales.salesdate < ($2 + 1)
  AND sales.total_is_complete
  AND sales.line_item_count > 0
ORDER BY sales.sales_total DESC, sales.salesdate DESC, sales.transno
LIMIT $3;

-- Example executions. Adjust the dates and N as needed.
EXECUTE report_product_master_list;
EXECUTE report_active_employees;
EXECUTE report_all_employees;
EXECUTE report_employee_job_history(NULL);
EXECUTE report_top_customers(DATE '2010-01-01', DATE '2026-12-31', 10);
EXECUTE report_top_products(DATE '2010-01-01', DATE '2026-12-31', 10);
EXECUTE report_top_sales(DATE '2010-01-01', DATE '2026-12-31', 10);

-- Optional employee-specific history:
-- EXECUTE report_employee_job_history('00001');

DEALLOCATE report_product_master_list;
DEALLOCATE report_active_employees;
DEALLOCATE report_all_employees;
DEALLOCATE report_employee_job_history;
DEALLOCATE report_top_customers;
DEALLOCATE report_top_products;
DEALLOCATE report_top_sales;
