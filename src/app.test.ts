import express from "express";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import app from "@src/app";
import User from "@src/model/User";
import errorHandler from "@src/middleware/errorHandler";
import validate from "@src/middleware/validate";

let mongo: MongoMemoryServer;
let patientToken: string;
let patientId: string;

const tokenFor = (id: unknown) => jwt.sign({ id: String(id) }, "test-secret");

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const user = await User.create({ credential: "p@test.local", password: "secret1", role: "patient" });
  patientId = String(user._id);
  patientToken = tokenFor(user._id);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe("foundation", () => {
  it("answers the health check", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.text).toBe("Health is Good!");
  });

  it.each([
    ["no token", undefined, 400, "Authentication failed"],
    ["a bad token", "junk", 500, "jwt malformed"],
    ["a deleted user", tokenFor(new mongoose.Types.ObjectId()), 400, "Unauthorized"],
  ])("rejects %s as before", async (_name, token, status, message) => {
    const req = request(app).get("/api/users");
    const res = token ? await req.set("Authorization", `Bearer ${token}`) : await req;
    expect(res.status).toBe(status);
    expect(res.body).toEqual({ message });
  });

  it("rejects the wrong role", async () => {
    const res = await request(app).get("/api/users").set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ message: "Permission Denied" });
  });

  it("accepts a PATCH without a body", async () => {
    const res = await request(app)
      .patch(`/api/patient/${patientId}`)
      .set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
  });

  it("answers 500 instead of crashing when an old route throws", async () => {
    // A malformed id makes this old handler throw
    const res = await request(app).get("/api/appointments/bad").set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(500);
    expect((await request(app).get("/health")).status).toBe(200);
  });
});

describe("validate and errorHandler", () => {
  const sample = express();
  sample.use(express.json());
  sample.get("/list", validate(z.object({ page: z.coerce.number().default(1) }), "query"), (req, res) => {
    res.json(req.query);
  });
  sample.post("/items", validate(z.object({ name: z.string() })), (req, res) => {
    res.json(req.body);
  });
  sample.use(errorHandler);

  it("keeps parsed query values", async () => {
    expect((await request(sample).get("/list")).body).toEqual({ page: 1 });
  });

  it("strips unknown fields", async () => {
    expect((await request(sample).post("/items").send({ name: "a", role: "admin" })).body).toEqual({ name: "a" });
  });

  it("names the invalid field", async () => {
    const res = await request(sample).post("/items").send({});
    expect(res.status).toBe(400);
    expect(res.body.field).toBe("name");
  });
});
