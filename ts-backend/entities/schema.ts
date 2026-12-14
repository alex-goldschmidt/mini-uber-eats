// SQLite definitions and raw row shapes belong in this layer.
export interface CustomerEntity {
  id: number;
  name: string;
  balance: number;
}

export interface DriverEntity {
  id: number;
  name: string;
  balance: number;
}

export interface CustomerRestaurantEntity {
  key: string;
  feePercentage: number;
}

export const schema = `
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS drivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '',
    balance REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurantId INTEGER REFERENCES restaurants(id),
    name TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL DEFAULT 0 CHECK (price >= 0)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customerId INTEGER NOT NULL REFERENCES customers(id),
    restaurantId INTEGER NOT NULL REFERENCES restaurants(id),
    status TEXT NOT NULL DEFAULT 'placed',
    itemsCost REAL NOT NULL,
    deliveryFee REAL NOT NULL,
    total REAL NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS order_items (
    orderId INTEGER NOT NULL REFERENCES orders(id),
    menuItemId INTEGER NOT NULL REFERENCES menu_items(id),
    name TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (orderId, menuItemId)
  );
  CREATE TABLE IF NOT EXISTS customer_restaurants (
    key VARCHAR NOT NULL PRIMARY KEY,
    feePercentage REAL NOT NULL CHECK (feePercentage BETWEEN 10 AND 16)
  );
`;
