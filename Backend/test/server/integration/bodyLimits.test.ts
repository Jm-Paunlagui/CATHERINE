/**
 * B3: global JSON limit 100 KB; per-route exceptions for changelog (1 MB) and
 * client error reports (256 KB). Over-limit stays body-parser's own 413.
 */
import request from "supertest";
import express from "express";
import { BodyParserMiddleware } from "../../../src/middleware/parsing/BodyParserMiddleware";

function build() {
    const b = new BodyParserMiddleware();
    const app = express();
    app.use(b.jsonHandler);
    app.use(b.urlencodedHandler);
    app.use(b.defaultBodyHandler);
    app.all(/.*/, (req, res) => res.status(200).json({ ok: true, size: JSON.stringify(req.body).length }));
    app.use((err: { status?: number; type?: string; message: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
        res.status(err.status ?? 500).json({ type: err.type, message: err.message });
    });
    return request(app);
}
const payload = (kb: number) => JSON.stringify({ x: "a".repeat(kb * 1024) });

describe("body limits", () => {
    const agent = build();

    it("a 150 KB JSON body on an ordinary route -> 413 (global 100kb)", async () => {
        const r = await agent.post("/api/v1/auth/login").set("Content-Type", "application/json").send(payload(150));
        expect(r.status).toBe(413);
        expect(r.body.type).toBe("entity.too.large");
    });

    it("a 50 KB body on an ordinary route passes", async () => {
        const r = await agent.post("/api/v1/auth/login").set("Content-Type", "application/json").send(payload(50));
        expect(r.status).toBe(200);
    });

    it("150 KB on POST /changelog passes parsing, and PUT /changelog/:id too", async () => {
        expect((await agent.post("/api/v1/changelog").set("Content-Type", "application/json").send(payload(150))).status).toBe(200);
        expect((await agent.put("/api/v1/changelog/7").set("Content-Type", "application/json").send(payload(150))).status).toBe(200);
    });

    it("over 1 MB on /changelog -> 413", async () => {
        const r = await agent.post("/api/v1/changelog").set("Content-Type", "application/json").send(payload(1100));
        expect(r.status).toBe(413);
    });

    it("POST /client/errors: 200 KB passes, 300 KB -> 413", async () => {
        expect((await agent.post("/api/v1/client/errors").set("Content-Type", "application/json").send(payload(200))).status).toBe(200);
        expect((await agent.post("/api/v1/client/errors").set("Content-Type", "application/json").send(payload(300))).status).toBe(413);
    });

    it("the exception is method-specific: GET-style or other methods on the same path stay at 100 KB", async () => {
        const r = await agent.patch("/api/v1/changelog").set("Content-Type", "application/json").send(payload(150));
        expect(r.status).toBe(413);
    });

    it("urlencoded bodies obey the same limits", async () => {
        const body = `x=${"a".repeat(150 * 1024)}`;
        expect((await agent.post("/api/v1/auth/login").type("form").send(body)).status).toBe(413);
        expect((await agent.post("/api/v1/changelog").type("form").send(body)).status).toBe(200);
    });

    it("the 413 shape is the same as before (body-parser's own error)", async () => {
        const r = await agent.post("/api/v1/auth/login").set("Content-Type", "application/json").send(payload(150));
        expect(r.body).toMatchObject({ type: "entity.too.large" });
    });

    it("a Brotli body is still refused 415 on a route-limit path", async () => {
        const r = await agent.post("/api/v1/changelog").set("Content-Type", "application/json").set("Content-Encoding", "br").send("x");
        expect(r.status).toBe(415);
    });
});
