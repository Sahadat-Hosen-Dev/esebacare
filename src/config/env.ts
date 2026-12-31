import "dotenv/config";

/** Import this first in the entry file: some old modules read process.env when they load. */
const env = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL as string,
  admin: {
    username: process.env.ADMIN_USERNAME,
    credential: process.env.ADMIN_CREDENTIAL,
    password: process.env.ADMIN_PASSWORD,
  },
};

export default env;
