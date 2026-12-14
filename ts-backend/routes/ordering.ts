import { Router } from "express";
import type Database from "better-sqlite3";
import { z } from "zod";
import { wrapController } from "../controllers/wrap-controller.js";
import { getOrCreateCustomerRestaurantFee } from "../services/customer-restaurant.service.js";

const idSchema = z.coerce.number().int().safe().positive();
const orderInput = z.object({
  customerId: z.number().int().safe().positive(),
  restaurantId: z.number().int().safe().positive(),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().safe().positive(),
        quantity: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(100),
});
const menuItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  price: z.number().nonnegative(),
});
const customerSchema = z.object({ balance: z.number() });

class OrderError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function createOrderingRoutes(db: Database.Database) {
  const router = Router();
  router.get(
    "/restaurants",
    wrapController((_req, res) => {
      res.json(
        db.prepare("SELECT id, name FROM restaurants ORDER BY name, id").all(),
      );
    }),
  );
  router.get(
    "/restaurants/:restaurantId/menu",
    wrapController((req, res) => {
      const id = idSchema.safeParse(req.params.restaurantId);
      if (!id.success)
        return res.status(400).json({ error: "Invalid restaurant ID" });
      if (!db.prepare("SELECT id FROM restaurants WHERE id = ?").get(id.data)) {
        return res.status(404).json({ error: "Restaurant not found" });
      }
      res.json(
        db
          .prepare(
            "SELECT id, name, price FROM menu_items WHERE restaurantId = ? ORDER BY id",
          )
          .all(id.data),
      );
    }),
  );
  router.get(
    "/customers/:customerId/restaurants/:restaurantId/fee",
    wrapController((req, res) => {
      const customerId = idSchema.safeParse(req.params.customerId);
      const restaurantId = idSchema.safeParse(req.params.restaurantId);
      if (!customerId.success || !restaurantId.success)
        return res
          .status(400)
          .json({ error: "Invalid customer or restaurant ID" });
      if (
        !db
          .prepare("SELECT id FROM customers WHERE id = ?")
          .get(customerId.data) ||
        !db
          .prepare("SELECT id FROM restaurants WHERE id = ?")
          .get(restaurantId.data)
      ) {
        return res
          .status(404)
          .json({ error: "Customer or restaurant not found" });
      }
      res.json(
        getOrCreateCustomerRestaurantFee(
          db,
          customerId.data,
          restaurantId.data,
        ),
      );
    }),
  );
  router.post(
    "/orders",
    wrapController((req, res) => {
      const parsed = orderInput.safeParse(req.body);
      if (!parsed.success)
        return res.status(400).json({ error: "Invalid order" });
      const { customerId, restaurantId, items } = parsed.data;
      if (new Set(items.map((item) => item.menuItemId)).size !== items.length) {
        return res.status(400).json({ error: "Duplicate menu items" });
      }
      try {
        const order = db.transaction(() => {
          const customer = customerSchema.safeParse(
            db
              .prepare("SELECT balance FROM customers WHERE id = ?")
              .get(customerId),
          );
          if (
            !customer.success ||
            !db
              .prepare("SELECT id FROM restaurants WHERE id = ?")
              .get(restaurantId)
          ) {
            throw new OrderError(404, "Customer or restaurant not found");
          }
          const entries = items.map((item) => {
            const menu = menuItemSchema.safeParse(
              db
                .prepare(
                  "SELECT id, name, price FROM menu_items WHERE id = ? AND restaurantId = ?",
                )
                .get(item.menuItemId, restaurantId),
            );
            if (!menu.success)
              throw new OrderError(
                400,
                "Menu item does not belong to this restaurant",
              );
            return { ...menu.data, quantity: item.quantity };
          });
          const itemsCents = entries.reduce(
            (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
            0,
          );
          const { feePercentage } = getOrCreateCustomerRestaurantFee(
            db,
            customerId,
            restaurantId,
          );
          const deliveryCents =
            500 + Math.round((itemsCents * feePercentage) / 100);
          const totalCents = itemsCents + deliveryCents;
          const balanceCents = Math.round(customer.data.balance * 100);
          if (balanceCents < totalCents)
            throw new OrderError(400, "Insufficient balance");
          const result = db
            .prepare(
              `INSERT INTO orders (customerId, restaurantId, itemsCost, deliveryFee, total)
          VALUES (?, ?, ?, ?, ?)`,
            )
            .run(
              customerId,
              restaurantId,
              itemsCents / 100,
              deliveryCents / 100,
              totalCents / 100,
            );
          const insert = db.prepare(
            "INSERT INTO order_items (orderId, menuItemId, name, price, quantity) VALUES (?, ?, ?, ?, ?)",
          );
          for (const item of entries)
            insert.run(
              result.lastInsertRowid,
              item.id,
              item.name,
              item.price,
              item.quantity,
            );
          db.prepare("UPDATE customers SET balance = ? WHERE id = ?").run(
            (balanceCents - totalCents) / 100,
            customerId,
          );
          return {
            id: Number(result.lastInsertRowid),
            total: totalCents / 100,
          };
        })();
        res.status(201).json(order);
      } catch (error) {
        if (error instanceof OrderError)
          return res.status(error.status).json({ error: error.message });
        throw error;
      }
    }),
  );
  return router;
}
