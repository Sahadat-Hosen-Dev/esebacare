import { Router } from "express";
import legacyRouter from "@src/legacy/routes";
import authRouter from "./auth";
import paymentRouter from "./payment";

const router = Router();

router.use(authRouter);
router.use(paymentRouter);
// Feature routers go above this line
router.use(legacyRouter);

export default router;
