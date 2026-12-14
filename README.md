# Mini Uber Eats

A simplified food delivery app with customers, delivery drivers, and restaurants.

## Setup

Pick **one** backend (`ts-backend/` or `python-backend/`).

**TypeScript backend:**
```bash
cd ts-backend && npm install && npm run dev
```

**Python backend:**
```bash
cd python-backend && pip install -r requirements.txt && python server.py
```

**Frontend:**
```bash
cd frontend && npm install && npm run dev
```

Frontend runs on `http://localhost:3000`, backend on `http://localhost:3001`.

## Pages

- **Customer** (`/customer`) — main customer interface
- **Driver** (`/driver`) — delivery driver interface
- **Database Viewer** (`/db`) — inspect all tables (for debugging)

## User Flows

### Customer
- Has a balance. There is a button to add $10.
- Sees a list of restaurants. Each restaurant has a menu with items and prices.
- Can add/remove items to a cart (client-side only, no DB persistence needed). Cart is scoped to a single restaurant per order.
- Total fee = cost of items + delivery fee.
  - **Delivery fee** = $5 + items_cost * R%, where R is a stable random decimal percentage between 10-16% determined by the customer/restaurant pair (same pair always gets the same rate).
  - The entire delivery fee goes to the driver. The rest goes to the restaurant.
- Can place an order. Balance is deducted at placement.
- Can see active orders and their status, plus a history of completed orders (date, cost, metadata).
- Can cancel an order:
  - If cancelled **before** a driver accepts it: customer is fully refunded.
  - If cancelled **after** a driver accepts it: order is marked cancelled but everyone is paid out (customer loses the fee).
- Can have multiple active orders at a time.

### Driver
- Has a balance. Can see available orders (status = `placed`).
- Can accept one order at a time. An order can only have one driver.
- After accepting, sees order metadata (items, fees, etc.) and a "Finish" button.
- Finishing marks the order as completed; driver and restaurant are paid.
- If the order is cancelled mid-delivery, the driver can see that.
- Can see history of deliveries with statuses and fees.

### Restaurant
- No UI. Balance is tracked in the DB and updated when orders are completed or cancelled after acceptance.
- Has a menu of items seeded in the database.

## Simplifications
- No auth. Pass entity IDs (customer, driver) directly.
- Cart is client-side only (React state or localStorage).
- one order = one restaurant.
