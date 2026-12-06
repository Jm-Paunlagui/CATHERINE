/**
 * D1 / D3: refusals sent from above the CORS step (2a 429, SecurityFilter 4xx)
 * must carry CORS headers for an allowed Origin, and the 2a refusal log line
 * must carry the same request id as the response.
 */
import express from "express";
import request from "supertest";

const log = vi.hoisted(() => ({ notice: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn(), debug: vi.fn(), critical: vi.fn() }));
vi.mock("../../../../src/utils/logger", () => ({ logger: log }));

import { RateLimiterMiddleware } from "../../../../src/middleware/security/RateLimiterMiddleware";
import { SecurityFilterMiddleware } from "../../../../src/middleware/security/SecurityFilterMiddleware";
import { requestContext } from "../../../../src/utils/requestContext";

const ALLOWED = "http://localhost:3000";
const DENIED = "http://evil.example";

function limiterApp(over: ConstructorParameters<typeof RateLimiterMiddleware>[0] = {}) {
    const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, stampRequestId: true, clusterShared: false, ...over });
    const a = express();
    a.use(l.handle);
    a.get("/api/v1/x", (_req, res) => res.json({ ok: true }));
    return { l, agent: request(a) };
}

describe("D1 CORS on pre-CORS refusals", () => {
    beforeEach(() => Object.values(log).forEach((f) => f.mockReset()));

    it("2a 429 echoes an allowed Origin and exposes the body", async () => {
        const { l, agent } = limiterApp();
        await agent.get("/api/v1/x").set("Origin", ALLOWED);
        const r = await agent.get("/api/v1/x").set("Origin", ALLOWED);
        expect(r.status).toBe(429);
        expect(r.headers["access-control-allow-origin"]).toBe(ALLOWED);
        l._counter.close();
    });

    it("2a 429 does not echo a disallowed Origin", async () => {
        const { l, agent } = limiterApp();
        await agent.get("/api/v1/x").set("Origin", DENIED);
        const r = await agent.get("/api/v1/x").set("Origin", DENIED);
        expect(r.status).toBe(429);
        expect(r.headers["access-control-allow-origin"]).toBeUndefined();
        l._counter.close();
    });

    it("SecurityFilter 414 echoes an allowed Origin, not a disallowed one", async () => {
        const f = new SecurityFilterMiddleware({ maxUrlChars: 50 });
        const a = express();
        a.use(f.handle);
        a.get("/api/v1/x", (_req, res) => res.json({ ok: true }));
        const url = `/api/v1/x?q=${"a".repeat(200)}`;
        const ok = await request(a).get(url).set("Origin", ALLOWED);
        expect(ok.status).toBe(414);
        expect(ok.headers["access-control-allow-origin"]).toBe(ALLOWED);
        const bad = await request(a).get(url).set("Origin", DENIED);
        expect(bad.status).toBe(414);
        expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
    });
});

describe("D3 2a refusal log correlates with the response", () => {
    beforeEach(() => Object.values(log).forEach((f) => f.mockReset()));

    it("the logged refusal runs inside the request context of the id the client receives", async () => {
        const seen: Array<string | undefined> = [];
        log.warning.mockImplementation(() => { seen.push(requestContext.getStore()?.requestId); });
        const { l, agent } = limiterApp({ label: "RL:d3" });
        await agent.get("/api/v1/x");
        const r = await agent.get("/api/v1/x");
        expect(r.status).toBe(429);
        expect(r.body.requestId).toBeTruthy();
        expect(r.headers["x-request-id"]).toBe(r.body.requestId);
        expect(seen).toEqual([r.body.requestId]);
        l._counter.close();
    });
});
