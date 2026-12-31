import { Router } from "express";
import legacyRouter from "@src/legacy/routes";
import authRouter from "./auth";

const router = Router();

router.use(authRouter);
// Feature routers go above this line
router.use(legacyRouter);

export default router;
