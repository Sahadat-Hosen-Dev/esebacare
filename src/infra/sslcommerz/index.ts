import SSLCommerzPayment from "sslcommerz-lts";

// Sandbox unless SSLCOMMERZ_LIVE is exactly "true"
const client = () =>
  new SSLCommerzPayment(
    process.env.STORE_ID as string,
    process.env.STORE_PASSWORD as string,
    process.env.SSLCOMMERZ_LIVE === "true",
  );

export const initPayment = (data: Record<string, unknown>) => client().init(data);

export const validatePayment = (valId: string) => client().validate({ val_id: valId });
