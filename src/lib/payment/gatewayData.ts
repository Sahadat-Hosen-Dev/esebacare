/** The request SSLCommerz needs. It requires customer and shipping fields we do not collect. */
export const gatewayData = (totalFee: number, transactionId: string) => {
  const api = process.env.API_BASE_URL;

  return {
    total_amount: totalFee,
    currency: "BDT",
    tran_id: transactionId,
    success_url: `${api}/payment/success`,
    fail_url: `${api}/payment/fail`,
    cancel_url: `${api}/payment/cancel`,
    ipn_url: `${api}/ipn`,
    shipping_method: "Courier",
    product_name: "Appointment",
    product_category: "Healthcare",
    product_profile: "general",
    cus_name: "Customer Name",
    cus_email: "customer@example.com",
    cus_add1: "Dhaka",
    cus_add2: "Dhaka",
    cus_city: "Dhaka",
    cus_state: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: "01711111111",
    cus_fax: "01711111111",
    emi_option: 0,
    ship_name: "Customer Name",
    ship_add1: "Dhaka",
    ship_add2: "Dhaka",
    ship_city: "Dhaka",
    ship_state: "Dhaka",
    ship_postcode: 1000,
    ship_country: "Bangladesh",
  };
};
