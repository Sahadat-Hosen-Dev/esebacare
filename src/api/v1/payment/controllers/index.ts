import initPayment from "./initPayment";
import bookFree from "./bookFree";
import success from "./success";
import fail from "./fail";
import cancel from "./cancel";
import ipn from "./ipn";

const paymentControllers = {
  initPayment,
  bookFree,
  success,
  fail,
  cancel,
  ipn,
};

export default paymentControllers;
