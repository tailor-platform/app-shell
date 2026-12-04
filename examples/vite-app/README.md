# Purchasing & Receiving

AppShell reference application using Vite and file-based routing. It runs without a backend, account, or API key. For standalone component examples, run `pnpm docs:dev` from the repository root.

## Run

```bash
pnpm dev
```

Open [http://localhost:3030](http://localhost:3030) from the repository root.

## Try the workflow

1. Find **Receiving schedule** on the purchasing dashboard. In the demo week of June 8, 2026, `PO-1001` has two deliveries: 40 units received on Monday and 60 scheduled for Thursday.
2. Open the Thursday delivery, then use **Receive 60 units** and confirm. The order moves from 40% to 100%, and its activity log records the receipt.
3. Return to the dashboard schedule to see the updated status. In **Product catalogue**, `BIN-120` under **Storage** now shows 100 units received, and its product name links to the purchase orders for that SKU.
4. To try approval, find `PO-1003` in **Purchase orders** and approve it from the row menu. Or select `PO-1003` and `PO-1007` across both pages and approve them together; their deliveries then appear on the schedule.
5. In **Product catalogue**, edit a SKU's reorder point. Try entering `-1` to see the cell validation error, then correct it and confirm.

To try loading and retry states, open `/dashboard/orders?demoError=1` or `/dashboard/products?demoError=1`. The first request fails on purpose; **Retry** loads the table.

The demo starts on June 10, 2026. Use **Demo date** in the global header to change the date used for overdue checks, new approvals and receipts, and the dashboard's reference week. Changing the date does not rewind recorded changes. Both the date and edits reset on reload. The seed data, mock queries, and in-memory order store live in [`src/mocks/`](src/mocks/).
