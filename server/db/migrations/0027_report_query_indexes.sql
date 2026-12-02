-- S4-DBA-03: Support date-filtered sales and product ranking reports.

CREATE INDEX IF NOT EXISTS idx_sales_salesdate_transno
    ON public.sales (salesdate, transno);

CREATE INDEX IF NOT EXISTS idx_salesdetail_prodcode_transno
    ON public.salesdetail (prodcode, transno);
