import { NextFunction, Request, Response } from "express";
import paymentService from "@src/lib/payment";
import { AuthUser } from "@src/types/auth";
import { IBookingInput } from "@src/types/payment";

const bookFree = async (
  req: Request<{}, {}, IBookingInput> & { user?: AuthUser },
  res: Response,
  next: NextFunction,
) => {
  try {
    const freeAppointmentId = await paymentService.bookFree({ ...req.body, user: req.user! });
    res.status(200).json({ message: "successfully applied for free appointment", freeAppointmentId });
  } catch (e: unknown) {
    next(e);
  }
};

export default bookFree;
