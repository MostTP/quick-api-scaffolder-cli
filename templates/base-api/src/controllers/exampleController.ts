import type { Request, Response } from "express";

export function getExample(_req: Request, res: Response): void {
  res.json({
    message: "Hello from the example controller",
    timestamp: new Date().toISOString(),
  });
}
