import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach } from "vitest";
import User from "@src/model/User";
import { Role } from "@src/types/auth";

/** An empty in-memory database for each test. */
export const useDatabase = () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  });
  beforeEach(async () => {
    await mongoose.connection.db!.dropDatabase();
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
};

export const account = async (role: string, name: string = role) => {
  const user = await User.create({ credential: `${name}@test.local`, password: "a", role: role as Role, accountVerified: true });
  const id = String(user._id);
  return { id, auth: { Authorization: `Bearer ${jwt.sign({ id }, "test-secret")}` } };
};

export type Account = Awaited<ReturnType<typeof account>>;

export const newId = () => String(new mongoose.Types.ObjectId());
