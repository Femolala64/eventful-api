import request from "supertest";
import app from "../src/app";

// These tests run against the real Express app with its full middleware stack,
// but deliberately exercise only paths that return before touching MongoDB,
// so the suite needs no database and no .env to pass.

describe("App — health and routing", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("an unknown route returns a JSON 404, not HTML", async () => {
    const res = await request(app).get("/no/such/route");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Route not found");
  });
});

describe("App — authentication middleware", () => {
  it("rejects a protected route with no token", async () => {
    const res = await request(app).get("/api/v1/events");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("rejects a malformed Authorization header", async () => {
    const res = await request(app)
      .get("/api/v1/events")
      .set("Authorization", "not-a-bearer-token");

    expect(res.status).toBe(401);
  });

  it("rejects a Bearer token that is not a valid JWT", async () => {
    const res = await request(app)
      .get("/api/v1/events")
      .set("Authorization", "Bearer complete.rubbish.here");

    expect(res.status).toBe(401);
  });

  it("protects ticket verification", async () => {
    const res = await request(app)
      .post("/api/v1/tickets/verify")
      .send({ qrToken: "anything" });

    expect(res.status).toBe(401);
  });

  it("protects the analytics summary", async () => {
    const res = await request(app).get("/api/v1/analytics/summary");

    expect(res.status).toBe(401);
  });
});

describe("App — input validation", () => {
  it("rejects a malformed event id on the public share route", async () => {
    const res = await request(app).get("/api/v1/share/not-an-object-id");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid eventId");
  });
});

describe("App — rate limiting", () => {
  it("advertises the rate limit on every response", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-ratelimit-limit"]).toBe("100");
  });
});
