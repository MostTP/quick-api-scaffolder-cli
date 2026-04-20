import { Router } from "express";
import { exampleRouter } from "./exampleRoutes";
import { healthRouter } from "./healthRoutes";

const router = Router();

router.use("/health", healthRouter);
router.use("/api/example", exampleRouter);

export default router;
