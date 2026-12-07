/**
 * QA item 8 - new-route checklist item 10 for POST /api/v1/auth/login: traversal
 * and encoded variants built on the login path never reach the login handler.
 *
 * Every variant must be refused by SecurityFilter (step 2, error types
 * `NotFound` / `ForbiddenError` / `BadRequestError`), not by the router's own
 * 404 (`NotFoundError`), and AuthService.login must never run. Real app.
 */
import request from "supertest";
import app from "../../../src/app";
import AuthService from "../../../src/services/AuthService";
import { defaultSecurityFilter } from "../../../src/middleware/security/SecurityFilterMiddleware";

const VARIANTS = [
    "/api/v1/auth/login/../../.env",
    "/api/v1/auth/login/%2e%2e/%2e%2e/.env",
    "/api/v1/auth/login/%2E%2E/%2E%2E/.env",
    "/api/v1/auth/%2e%2e/%2e%2e/.git/config",
    "/api/v1/auth/login/..%2f..%2f.env",
    "/api/v1/auth/login/..%5c..%5cwindows",
    "/api/v1/auth/login/%252e%252e/.env",
    "/api/v1/auth/login;/../.env",
    "/api/v1/auth/login/.env",
    "/api/v1/auth/login/wp-admin",
    "/api/v1/auth/login/phpinfo.php",
    "/api/v1/auth/login%00.php",
];

/** Types SecurityFilter refuses with; the router's own 404 is `NotFoundError`. */
const FILTER_TYPES = ["NotFound", "ForbiddenError", "BadRequestError"];

describe("login scanner-path variants are refused at the security filter", () => {
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";

    beforeAll(async () => {
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
    });
    beforeEach(() => {
        // each variant strikes the client; keep the address unblocked so every
        // variant is judged on its own merits, not on an earlier block
        defaultSecurityFilter._tracker.records.clear();
    });
    afterEach(() => vi.restoreAllMocks());
    afterAll(() => defaultSecurityFilter._tracker.records.clear());

    for (const path of VARIANTS) {
        it(`POST ${path} -> refused by the filter, login never runs`, async () => {
            const login = vi.spyOn(AuthService, "login");
            const r = await agent.post(path).set("x-csrf-token", csrf).send({ userId: "u", password: "p" });
            expect([400, 403, 404]).toContain(r.status);
            expect(FILTER_TYPES).toContain(r.body.error?.type);
            expect(r.headers["set-cookie"] ?? []).not.toEqual(
                expect.arrayContaining([expect.stringMatching(/^app\.(access|refresh)-token=/)]),
            );
            expect(login).not.toHaveBeenCalled();
        });
    }

    it("control: the plain login path is NOT refused by the filter", async () => {
        const login = vi.spyOn(AuthService, "login").mockRejectedValue(new Error("reached"));
        await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: "u", password: "p" });
        expect(login).toHaveBeenCalledTimes(1);
    });
});
