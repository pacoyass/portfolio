import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "../src/index.js";

describe("Auth System Integration Tests", () => {
    describe("GET /health", () => {
        it("should return 200 and healthy status", async () => {
            const res = await request(app).get("/health");
            expect(res.status).toBe(200);
            expect(res.body.status).toBe("ok");
        });
    });

    describe("API Authentication", () => {
        it("should return 401 for protected routes without token", async () => {
            const res = await request(app).get("/api/users/profile");
            expect(res.status).toBe(401);
        });

        it("should return 400 for login with missing credentials", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({ email: "not-an-email" }); // Also invalid format

            if (res.status !== 400) {
                console.error("DEBUG: Login failed with status", res.status, "body:", JSON.stringify(res.body));
            }
            expect(res.status).toBe(400);
        });
    });
});
