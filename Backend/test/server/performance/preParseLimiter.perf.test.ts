/** B1: a request refused at step 2a costs far less than one that is parsed and routed. */
import request from "supertest";

async function freshApp(env: Record<string, string>) {
    const saved: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
    vi.resetModules();
    const mod = await import("../../../src/app");
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    return mod.default;
}

const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

describe("refused vs parsed cost", () => {
    afterEach(() => vi.resetModules());

    it("a refused 60 KB POST costs well under a parsed one (ratio < 0.8)", async () => {
        const open = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "99999" });
        const shut = await freshApp({ PRE_PARSE_RATE_LIMIT_MAX: "1", PRE_PARSE_RATE_LIMIT_WINDOW_MS: "600000" });
        await request(shut).get("/api/v1/nope");
        const body = JSON.stringify({ items: Array.from({ length: 800 }, (_, i) => ({ id: i, name: `item ${i}`, note: "lorem ipsum dolor sit amet" })) });
        const time = async (app: Parameters<typeof request>[0]) => {
            await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(body);
            const t: number[] = [];
            for (let i = 0; i < 9; i++) {
                const s = performance.now();
                await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(body);
                t.push(performance.now() - s);
            }
            return med(t);
        };
        const parsed = await time(open);
        const refused = await time(shut);
        expect(refused / parsed).toBeLessThan(0.8);
    }, 60_000);
});
