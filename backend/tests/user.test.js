"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../src/app"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: ".env" });
let token;
let userEmail;
beforeAll(async () => {
    await mongoose_1.default.connect(process.env.MONGO_URI);
    userEmail = `user${Date.now()}@example.com`; // unique email
    // REGISTER new user
    const registerRes = await (0, supertest_1.default)(app_1.default)
        .post("/api/auth/register")
        .send({
        username: "testuser",
        email: userEmail,
        password: "password123",
    });
    console.log("Register Response:", registerRes.body);
    // Accept both 200 or 201
    expect([200, 201]).toContain(registerRes.statusCode);
    expect(registerRes.body.success).toBe(true);
    token = registerRes.body.accessToken;
});
afterAll(async () => {
    await mongoose_1.default.connection.dropDatabase();
    await mongoose_1.default.connection.close();
});
describe("User Controller (getMe, updateMe)", () => {
    it("should return current user details (GET /me)", async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .get("/api/users/me")
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user).toHaveProperty("email");
        expect(res.body.user.email).toBe(userEmail);
    });
    it("should update user information (PATCH /me)", async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .patch("/api/users/me")
            .set("Authorization", `Bearer ${token}`)
            .send({ username: "updateduser" });
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.username).toBe("updateduser");
    });
    it("should return 401 if not authenticated", async () => {
        const res = await (0, supertest_1.default)(app_1.default).get("/api/users/me");
        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });
});
