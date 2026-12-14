import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { countRowSchema, namedRowsSchema } from "./entities/metadata.js";
import { schema } from "./entities/schema.js";

const defaultPath = fileURLToPath(new URL("./data.db", import.meta.url));

export function createDatabase(filename = defaultPath): Database.Database {
  const db = new Database(filename);
  db.pragma("foreign_keys = ON");
  db.exec(schema);
  db.transaction(() => {
    // Upgrade the original ID-only restaurant and menu tables in existing databases.
    for (const [table, columns] of Object.entries({
      restaurants: { name: "TEXT NOT NULL DEFAULT ''", balance: "REAL NOT NULL DEFAULT 0" },
      menu_items: { restaurantId: "INTEGER REFERENCES restaurants(id)", name: "TEXT NOT NULL DEFAULT ''", price: "REAL NOT NULL DEFAULT 0 CHECK (price >= 0)" },
    })) {
      const existing = namedRowsSchema.parse(db.prepare("SELECT name FROM pragma_table_info(?)").all(table));
      for (const [column, definition] of Object.entries(columns)) {
        if (!existing.some(entry => entry.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    }
    const restaurants = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM restaurants").get());
    if (restaurants.count === 0) {
      const insertRestaurant = db.prepare("INSERT INTO restaurants (name) VALUES (?)");
      const insertItem = db.prepare("INSERT INTO menu_items (restaurantId, name, price) VALUES (?, ?, ?)");
      const pizza = insertRestaurant.run("Pizza Kitchen").lastInsertRowid;
      const bowls = insertRestaurant.run("Fresh Bowls").lastInsertRowid;
      insertItem.run(pizza, "Margherita pizza", 12);
      insertItem.run(pizza, "Garlic bread", 4.5);
      insertItem.run(bowls, "Vegetable bowl", 10);
      insertItem.run(bowls, "Chicken bowl", 13.5);
    }
    const customers = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM customers").get());
    if (customers.count === 0) {
      db.exec(`INSERT INTO customers (name, balance) VALUES ('Alice', 100), ('Bob', 50), ('Charlie', 75)`);
    }
    const drivers = countRowSchema.parse(db.prepare("SELECT COUNT(*) AS count FROM drivers").get());
    if (drivers.count === 0) {
      db.exec(`INSERT INTO drivers (name, balance) VALUES ('Dave', 0), ('Eve', 0)`);
    }
  })();
  return db;
}
