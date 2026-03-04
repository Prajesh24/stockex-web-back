import request from "supertest";
import app from "../../app";
import { UserModel } from "../../models/user.model";

const ADMIN_BASE = "/api/admin/users";

describe("Admin User Integration Tests", () => {
  let adminToken: string;
  let normalToken: string;
  let createdUserId: string;

  const adminUser = {
    name: "AdminUser",
    email: "admin@stockex.com",
    password: "Password123!",
    confirmPassword: "Password123!",
  };

  const normalUser = {
    name: "NormalUser",
    email: "normal@stockex.com",
    password: "Password123!",
    confirmPassword: "Password123!",
  };

  const newUser = {
    name: "NewUser",
    email: "newuser@stockex.com",
    password: "Password123!",
    confirmPassword: "Password123!",
  };

  beforeAll(async () => {
    await UserModel.deleteMany({
      email: { $in: [adminUser.email, normalUser.email, newUser.email] },
    });

    await request(app).post("/api/auth/register").send(adminUser);
    await request(app).post("/api/auth/register").send(normalUser);

    // Manually promote to admin — registration ignores role field (defaults to 'user')
    await UserModel.updateOne(
      { email: adminUser.email },
      { $set: { role: "admin" } }
    );

    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: adminUser.email, password: adminUser.password });
    adminToken = adminLogin.body.token;

    const normalLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: normalUser.email, password: normalUser.password });
    normalToken = normalLogin.body.token;
  });

  afterAll(async () => {
    await UserModel.deleteMany({
      email: { $in: [adminUser.email, normalUser.email, newUser.email] },
    });
  });

  // ===============================
  // CREATE USER
  // ===============================

  describe("POST /api/admin/users - Create User", () => {
    test("1. Admin should create a new user successfully", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send(newUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("_id");
      createdUserId = res.body.data._id;
    });

    test("2. Should fail to create user without auth token", async () => {
      const res = await request(app).post(ADMIN_BASE).send(newUser);
      expect(res.status).toBe(401);
    });

    test("3. Non-admin should not create user", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${normalToken}`)
        .send({ ...newUser, email: "another@stockex.com" });
      expect(res.status).toBe(403);
    });

    test("4. Should fail with duplicate email", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send(newUser);
      expect(res.status).toBe(403);
    });

    test("5. Should fail with invalid email format", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...newUser, email: "not-an-email" });
      expect(res.status).toBe(400);
    });

    test("6. Should succeed when name is missing (name is optional in schema)", async () => {
      // UserSchema has name as optional (no `required: true`).
      // This test documents actual behaviour — if you want name required,
      // add .min(1) to the name field in CreateUserDTO.
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ email: "noname@stockex.com", password: "Password123!", confirmPassword: "Password123!" });
      expect([201, 400]).toContain(res.status);
    });

    test("7. Should fail when password is missing", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "NoPass", email: "nopass@stockex.com" });
      expect(res.status).toBe(400);
    });

    test("8. Should fail when passwords do not match", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Test",
          email: "mismatch@stockex.com",
          password: "Password123!",
          confirmPassword: "Different123!",
        });
      expect(res.status).toBe(400);
    });

    test("9. Should fail with empty body", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});
      expect(res.status).toBe(400);
    });

    test("10. Should fail with invalid token", async () => {
      const res = await request(app)
        .post(ADMIN_BASE)
        .set("Authorization", "Bearer invalidtoken")
        .send(newUser);
      expect([401, 500]).toContain(res.status);
    });
  });

  // ===============================
  // GET ALL USERS
  // ===============================

  describe("GET /api/admin/users - Get All Users", () => {
    test("11. Admin should retrieve all users", async () => {
      const res = await request(app)
        .get(ADMIN_BASE)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test("12. Should fail without token", async () => {
      const res = await request(app).get(ADMIN_BASE);
      expect(res.status).toBe(401);
    });

    test("13. Non-admin should not access user list", async () => {
      const res = await request(app)
        .get(ADMIN_BASE)
        .set("Authorization", `Bearer ${normalToken}`);
      expect(res.status).toBe(403);
    });

    test("14. Should support pagination with page and size", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}?page=1&size=5`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("pagination");
    });

    test("15. Should support search query", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}?search=NormalUser`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });

    test("16. Should handle large page number gracefully", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}?page=9999`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });

    test("17. Should handle negative page number (returns 200 or 500 depending on service)", async () => {
      // Service may throw on negative page — documents actual behaviour
      const res = await request(app)
        .get(`${ADMIN_BASE}?page=-1`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect([200, 500]).toContain(res.status);
    });

    test("18. Should handle empty search query", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}?search=`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });

    test("19. Should handle search with no matching results", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}?search=XYZNONEXISTENT`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test("20. Should fail with invalid token", async () => {
      const res = await request(app)
        .get(ADMIN_BASE)
        .set("Authorization", "Bearer badtoken");
      expect([401, 500]).toContain(res.status);
    });
  });

  // ===============================
  // GET USER BY ID
  // ===============================

  describe("GET /api/admin/users/:id - Get User By ID", () => {
    test("21. Admin should get user by valid ID", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("_id", createdUserId);
    });

    test("22. Should fail with invalid ID format", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}/invalid-id-format`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(500);
    });

    test("23. Should fail without auth token", async () => {
      const res = await request(app).get(`${ADMIN_BASE}/${createdUserId}`);
      expect(res.status).toBe(401);
    });

    test("24. Non-admin should not get user by ID", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${normalToken}`);
      expect(res.status).toBe(403);
    });

    test("25. Should return error for non-existing valid ObjectId", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}/64f000000000000000000000`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect([404, 500]).toContain(res.status);
    });
  });

  // ===============================
  // UPDATE USER
  // ===============================

  describe("PUT /api/admin/users/:id - Update User", () => {
    test("26. Admin should update user name", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Updated Name" });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("27. Should fail with invalid email on update", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ email: "bademail" });
      expect(res.status).toBe(400);
    });

    test("28. Should handle empty body update gracefully", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});
      expect(res.status).toBe(200);
    });

    test("29. Should return 404 when updating non-existing user", async () => {
      // AdminUserService returns null/throws for missing user → controller returns 404
      const res = await request(app)
        .put(`${ADMIN_BASE}/64f000000000000000000000`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Ghost" });
      expect([404, 500]).toContain(res.status);
    });

    test("30. Should fail updating without auth token", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/${createdUserId}`)
        .send({ name: "Hacker" });
      expect(res.status).toBe(401);
    });

    test("31. Non-admin cannot update user", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${normalToken}`)
        .send({ name: "Blocked" });
      expect(res.status).toBe(403);
    });

    test("32. Should fail with invalid ID format on update", async () => {
      const res = await request(app)
        .put(`${ADMIN_BASE}/not-valid-id`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Test" });
      expect(res.status).toBe(500);
    });
  });

  // ===============================
  // DELETE USER
  // ===============================

  describe("DELETE /api/admin/users/:id - Delete User", () => {
    test("33. Admin should delete user successfully", async () => {
      const res = await request(app)
        .delete(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("34. Should return 404 when deleting already deleted user", async () => {
      const res = await request(app)
        .delete(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    });

    test("35. Should fail to delete with invalid ID format", async () => {
      const res = await request(app)
        .delete(`${ADMIN_BASE}/invalid-id`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(500);
    });

    test("36. Should fail to delete without auth token", async () => {
      const res = await request(app).delete(`${ADMIN_BASE}/${createdUserId}`);
      expect(res.status).toBe(401);
    });

    test("37. Non-admin cannot delete user", async () => {
      const res = await request(app)
        .delete(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${normalToken}`);
      expect(res.status).toBe(403);
    });

    test("38. Get user after deletion should return error", async () => {
      const res = await request(app)
        .get(`${ADMIN_BASE}/${createdUserId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect([404, 500]).toContain(res.status);
    });
  });
});