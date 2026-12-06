/**
 * VERIFIED-GOOD (reliability / slow-client): server.ts:428-432 sets
 * `server.requestTimeout` (default 330 s) as the bound on how long a client may
 * take to SEND a request. Production runs under Bun (`bun server.ts`).
 * Hypothesis checked: "Bun's node:http layer ignores requestTimeout".
 * REFUTED — measured on bun 1.4.5: a 1 B/s body drip gets "408 Request Timeout"
 * (default checking interval 30 s; with connectionsCheckingInterval 250 ms -> ~1.3 s).
 *
 * Residual (not a defect, a tuning note): at the 330 s default a slow-body client
 * still holds a socket for up to 330 s + 30 s check interval, and no
 * server.maxConnections cap exists, so capacity under a drip flood = process FD limit.
 *
 * Expected on current runtime (bun --bun vitest): PASSES.
 */
import http from "http";
import net from "net";

describe("VERIFIED-GOOD: server.requestTimeout is enforced on the production runtime (Bun)", () => {
    it("closes a slow-body (1 B/s) connection within requestTimeout + margin", async () => {
        const server = http.createServer({ connectionsCheckingInterval: 250 } as http.ServerOptions, (req, res) => {
            req.on("data", () => {});
            req.on("end", () => res.end("ok"));
        });
        server.requestTimeout = 1_000; // stand-in for server.ts's 330_000
        await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
        const { port } = server.address() as net.AddressInfo;

        const sock = net.connect(port, "127.0.0.1");
        let closedAfter: number | null = null;
        let reply = "";
        const t0 = Date.now();
        sock.on("data", (d) => (reply += d.toString()));
        sock.on("close", () => (closedAfter = Date.now() - t0));
        sock.on("error", () => {});
        sock.write("POST /api/v1/client/errors HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 100000\r\n\r\n");
        const drip = setInterval(() => sock.write("a"), 1_000);

        await new Promise((r) => setTimeout(r, 6_000));
        clearInterval(drip);
        const runtime = typeof (globalThis as { Bun?: unknown }).Bun !== "undefined" ? "bun" : "node";
        // eslint-disable-next-line no-console
        console.log(`[requestTimeout] runtime=${runtime} closedAfter=${closedAfter} reply=${JSON.stringify(reply.split("\r\n")[0] ?? "")}`);
        sock.destroy();
        server.closeAllConnections?.();
        await new Promise((r) => server.close(() => r(null)));

        expect(closedAfter).not.toBeNull();
        expect(closedAfter as unknown as number).toBeLessThan(6_000);
    }, 15_000);
});
