import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import tokenService from "@src/lib/token";
import Patient from "@src/model/Patient";
import { account, useDatabase } from "@src/test/helpers";

vi.mock("@src/infra/cloudinary", () => ({ default: vi.fn() }));
useDatabase();

describe("hardening", () => {
  it("gives tokens a 7 day life and answers 401 to bad or expired ones", async () => {
    const decoded = jwt.decode(tokenService.generateToken({ id: "x" })) as { exp: number; iat: number };
    expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60);

    const expired = jwt.sign({ id: "x", exp: 1 }, "test-secret");
    for (const token of ["junk", expired]) {
      const res = await request(app).get("/api/users").set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(401);
    }
  });

  it("allows only the frontend's origin", async () => {
    const ok = await request(app).get("/health").set("Origin", "http://front.test");
    expect(ok.headers["access-control-allow-origin"]).toBe("http://front.test");
    const other = await request(app).get("/health").set("Origin", "http://evil.test");
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
    expect(ok.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("refuses files of the wrong type or too large", async () => {
    const patient = await account("patient");
    await Patient.create({ _id: patient.id });
    const send = (data: Buffer, name: string) =>
      request(app).patch(`/api/patientImage/${patient.id}`).set(patient.auth).attach("image", data, name);

    expect((await send(Buffer.from("x"), "run.exe")).status).toBe(400);
    expect((await send(Buffer.alloc(11 * 1024 * 1024), "big.png")).status).toBe(413);
    expect(uploadOnCloudinary).not.toHaveBeenCalled();
  });
});
