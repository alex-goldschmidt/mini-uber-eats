import type { ErrorRequestHandler } from "express";

import { RequestValidationError } from "../validation/parse.js";
import { InvalidInputError, NotFoundError } from "../errors.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof RequestValidationError) {
    res.status(400).json({ error: error.message, issues: error.issues });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  if (error instanceof InvalidInputError || error instanceof NotFoundError) {
    res.status(error instanceof NotFoundError ? 404 : 400).json({ error: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
};
