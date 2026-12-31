declare module "sslcommerz-lts" {
  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: Record<string, unknown>): Promise<{ GatewayPageURL?: string; status?: string }>;
    validate(data: { val_id: string }): Promise<Record<string, string | undefined>>;
  }
}
