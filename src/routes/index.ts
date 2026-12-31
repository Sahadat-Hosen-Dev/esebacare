import { Router } from "express";
import legacyRouter from "@src/legacy/routes";
import authRouter from "./auth";
import medicalRecordRouter from "./medicalRecord";
import patientRouter from "./patient";
import paymentRouter from "./payment";
import userRouter from "./user";

const router = Router();

router.use(authRouter);
router.use(paymentRouter);
router.use(medicalRecordRouter);
router.use(userRouter);
router.use(patientRouter);
// Feature routers go above this line
router.use(legacyRouter);

export default router;
