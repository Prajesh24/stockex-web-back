import request from "supertest";
import app from "../../app";
import { UserModel } from "../../models/user.model";

describe("Auth Integration Tests", () => {
  let userToken: string;

  const testUser = {
    email: "test@example.com",
    password: "Password123!",
    confirmPassword: "Password123!",
    name: "Test",
  };

  beforeAll(async () => {
    await UserModel.deleteMany({ email: testUser.email });
  });

  afterAll(async () => {
    await UserModel.deleteMany({ email: testUser.email });
  });

  // ===============================
  // REGISTER
  // ===============================

  describe("POST /api/auth/register", () => {
    test("1. Should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("success", true);
    });

    test("2. Should not register a new user with duplicate email", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty("success", false);
    });

    test("3. Should fail registration with weak/short password", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Test",
          email: "short@stockex.com",
          password: "123",
          confirmPassword: "123",
        });
      expect(res.status).toBe(400);
    });

    test("4. Should fail registration with no body", async () => {
      const res = await request(app).post("/api/auth/register").send({});
      expect(res.status).toBe(400);
    });

    test("5. Should fail registration when confirmPassword does not match", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Mismatch",
          email: "mismatch@stockex.com",
          password: "Password123!",
          confirmPassword: "Password456!",
        });
      expect(res.status).toBe(400);
    });

    test("6. Should fail registration with missing email", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Test", password: "Password123!", confirmPassword: "Password123!" });
      expect(res.status).toBe(400);
    });
  });

  // ===============================
  // LOGIN
  // ===============================

  describe("POST /api/auth/login", () => {
    test("7. Should login an existing user", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: testUser.email, password: testUser.password });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("token");
      userToken = response.body.token;
    });

    test("8. Should not login with incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: testUser.email, password: "WrongPassword!" });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty("success", false);
    });

    test("9. Should fail login with empty body", async () => {
      const res = await request(app).post("/api/auth/login").send({});
      expect(res.status).toBe(400);
    });

    test("10. Should fail login with missing password field", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: testUser.email });
      expect(res.status).toBe(400);
    });

    test("11. Should fail login with invalid email format", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "notanemail", password: "Password123!" });
      expect(res.status).toBe(400);
    });

    test("12. Should fail login with non-existent email", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "ghost@stockex.com", password: "Password123!" });
      expect(res.status).toBe(404);
    });

    test("13. Should fail login with missing email field", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ password: "Password123!" });
      expect(res.status).toBe(400);
    });
  });

  // ===============================
  // GET PROFILE (/api/auth/whoami)
  // ===============================

  describe("GET /api/auth/whoami - User Profile", () => {
    test("14. Should get current user profile", async () => {
      const res = await request(app)
        .get("/api/auth/whoami")
        .set("Authorization", `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("email", testUser.email);
    });

    test("15. Should fail to get profile without auth", async () => {
      const res = await request(app).get("/api/auth/whoami");
      expect(res.status).toBe(401);
    });

    test("16. Should fail to get profile with invalid token", async () => {
      const res = await request(app)
        .get("/api/auth/whoami")
        .set("Authorization", "Bearer invalidtoken");
      expect([401, 500]).toContain(res.status);
    });

    test("17. Profile response should contain name and email fields", async () => {
      const res = await request(app)
        .get("/api/auth/whoami")
        .set("Authorization", `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("email");
      expect(res.body.data).toHaveProperty("name");
    });
  });

  // ===============================
  // UPDATE PROFILE (/api/auth/update-profile)
  // ===============================

  describe("PUT /api/auth/update-profile - Update Profile", () => {
    test("18. Should update user name successfully", async () => {
      const res = await request(app)
        .put("/api/auth/update-profile")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ name: "Updated Name" });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("19. Should fail to update profile without auth", async () => {
      const res = await request(app)
        .put("/api/auth/update-profile")
        .send({ name: "Hacker" });
      expect(res.status).toBe(401);
    });

    test("20. Should fail to update with invalid email format", async () => {
      const res = await request(app)
        .put("/api/auth/update-profile")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ email: "bademail" });
      expect(res.status).toBe(400);
    });

    test("21. Should handle empty body update gracefully", async () => {
      const res = await request(app)
        .put("/api/auth/update-profile")
        .set("Authorization", `Bearer ${userToken}`)
        .send({});
      expect(res.status).toBe(200);
    });

    test("22. Should fail to update profile with invalid token", async () => {
      const res = await request(app)
        .put("/api/auth/update-profile")
        .set("Authorization", "Bearer invalidtoken")
        .send({ name: "Hacker" });
      expect([401, 500]).toContain(res.status);
    });

    test("23. Updated name should be reflected in profile", async () => {
      await request(app)
        .put("/api/auth/update-profile")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ name: "FinalName" });

      const res = await request(app)
        .get("/api/auth/whoami")
        .set("Authorization", `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("FinalName");
    });
  });

  // ===============================
  // PASSWORD RESET (/api/auth/request-password-reset)
  // ===============================

  describe("POST /api/auth/request-password-reset - Password Reset", () => {
    test("24. Should return success for registered email", async () => {
      const res = await request(app)
        .post("/api/auth/request-password-reset")
        .send({ email: testUser.email });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("25. Should return success even for non-existing email (no enumeration)", async () => {
      const res = await request(app)
        .post("/api/auth/request-password-reset")
        .send({ email: "ghost@stockex.com" });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("26. Should fail when email field is missing", async () => {
      const res = await request(app)
        .post("/api/auth/request-password-reset")
        .send({});
      expect(res.status).toBe(400);
    });
  });
});