import type { NextFunction, Request, RequestHandler, Response } from "express";

type Controller = (req: Request, res: Response, next: NextFunction) => unknown | Promise<unknown>;

// Forward synchronous throws and rejected promises to Express error middleware.
export function wrapController(controller: Controller): RequestHandler {
  return async (req, res, next) => {
    try {
      await controller(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}
