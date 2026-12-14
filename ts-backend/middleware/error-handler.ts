import { HTTP_STATUS } from "../../shared/http-status.js";
import type { ErrorRequestHandler } from "express";

import { RequestValidationError } from "../validation/parse.js";
import { InvalidInputError, NotFoundError } from "../errors.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof RequestValidationError) {
    res.status(HTTP_STATUS.BAD_REQUEST).json({ error: error.message, issues: error.issues });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === HTTP_STATUS.BAD_REQUEST) {
    res.status(HTTP_STATUS.BAD_REQUEST).json({ error: "Invalid JSON body" });
    return;
  }
  if (error instanceof InvalidInputError || error instanceof NotFoundError) {
    res.status(error instanceof NotFoundError ? HTTP_STATUS.NOT_FOUND : HTTP_STATUS.BAD_REQUEST).json({ error: error.message });
    return;
  }
  console.error(error);
  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: "Internal server error" });
};
