import { createOrderingRoutes } from "./ordering.js";
import { Router } from "express";
import type Database from "better-sqlite3";
import { createCustomerController } from "../controllers/customer.controller.js";
import { createDriverController } from "../controllers/driver.controller.js";
import { createDatabaseController } from "../controllers/database.controller.js";

export function createRoutes(db: Database.Database): Router {
  const router = Router();
  const customers = createCustomerController(db);
  const drivers = createDriverController(db);
  const database = createDatabaseController(db);
  router.get("/customers", customers.list);
  router.post("/customers/:id/balance", customers.addBalance);
  router.get("/drivers", drivers.list);
  router.get("/db", database.get);
  router.use(createOrderingRoutes(db));
  return router;
}
