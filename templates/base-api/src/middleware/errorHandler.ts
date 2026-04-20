import type { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status =
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof (err as { status?: unknown }).status === "number"
      ? (err as { status: number }).status
      : 500;

  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "Internal Server Error";

  if (status >= 500) {
    logger.error(
      {
        status,
        message,
        err: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : err,
        req: {
          id: (req as unknown as { id?: string }).id,
          method: req.method,
          path: req.path,
        },
      },
      "unhandled error"
    );
  }

  const body =
    process.env.NODE_ENV === "production" && status >= 500
      ? { error: "Internal Server Error" }
      : { error: message };

  res.status(status).json(body);
}
