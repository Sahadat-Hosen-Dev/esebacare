import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "@src/app";
import uploadOnCloudinary from "@src/infra/cloudinary";
import Blog from "@src/model/Blog";
import { account, Account, newId, useDatabase } from "@src/test/helpers";

vi.mock("@src/infra/cloudinary", () => ({ default: vi.fn() }));
useDatabase();

let admin: Account, patient: Account, blogId: string;
const fields = { title: "T", subTitle: "S", header1: "H", details1: "D" };

beforeEach(async () => {
  vi.clearAllMocks();
  vi.mocked(uploadOnCloudinary).mockImplementation((async (file?: string) => (file ? { url: "http://cdn.test/b.png" } : null)) as never);
  admin = await account("admin");
  patient = await account("patient");
  blogId = String((await Blog.create({ ...fields, image: "old.png" }))._id);
});

const create = (body: Record<string, string>, user: Account = admin) =>
  request(app).post("/api/blogs").set(user.auth).field(body).attach("image", Buffer.from("x"), "b.png");
const update = (id: string) => request(app).patch(`/api/blogs/${id}`).set(admin.auth).field("title", "New");

describe("blogs", () => {
  it("are public to read", async () => {
    expect((await request(app).get("/api/blogs")).body).toMatchObject([{ title: "T" }]);
    expect((await request(app).get(`/api/blogs/${blogId}`)).body).toMatchObject({ image: "old.png" });
    expect((await request(app).get(`/api/blogs/${newId()}`)).status).toBe(404);
  });

  it("are created by an admin only", async () => {
    const res = await create(fields);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ message: "created successfully" });
    expect(await Blog.countDocuments()).toBe(2);
    expect((await create(fields, patient)).status).toBe(403);
    expect((await create({ title: "only" })).status).toBe(400);
  });

  it("keep the old image on an update without one", async () => {
    expect((await update(blogId)).body).toEqual({ message: "updated successfully" });
    expect(await Blog.findById(blogId)).toMatchObject({ title: "New", image: "old.png" });
  });

  it("are deleted", async () => {
    expect((await request(app).delete(`/api/blogs/${blogId}`).set(admin.auth)).body).toEqual({ message: "Blog deleted successfully" });
    expect((await request(app).delete(`/api/blogs/${blogId}`).set(admin.auth)).status).toBe(404);
  });
});
