import healthHubRouter from "./healthHub";
import blogRouter from "./blog";
import testRecommendationRouter from "./testRecommendation";
import medicinInstructionRouter from "./medicinInstruction";
import prescriptionRouter from "./prescription";
import applyForAppointmentRouter from "./applyForAppointment";
import appointmentRouter from "./appointment";
import { Router } from "express";
import legacyRouter from "@src/legacy/routes";
import authRouter from "./auth";
import doctorRouter from "./doctor";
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
router.use(doctorRouter);
router.use(appointmentRouter);
router.use(applyForAppointmentRouter);
router.use(prescriptionRouter);
router.use(medicinInstructionRouter);
router.use(testRecommendationRouter);
router.use(blogRouter);
router.use(healthHubRouter);
// Feature routers go above this line
router.use(legacyRouter);

export default router;
