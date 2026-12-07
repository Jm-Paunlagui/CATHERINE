/** A3: bootGuard refuses a TRUST_PROXY that trusts every hop; production exits. */
import { validateTrustProxy, validateSecrets } from "../../src/config/bootGuard";
import { logger } from "../../src/utils/logger";

const KEY = "TRUST_PROXY";
let snapshot: string | undefined;
beforeEach(() => { snapshot = process.env[KEY]; });
afterEach(() => {
    if (snapshot === undefined) delete process.env[KEY];
    else process.env[KEY] = snapshot;
    vi.restoreAllMocks();
});

const run = (value: string | undefined) => {
    if (value === undefined) delete process.env[KEY];
    else process.env[KEY] = value;
    const v: string[] = [];
    validateTrustProxy(v);
    return v;
};

describe("validateTrustProxy", () => {
    it.each([undefined, "false", "0", "1", "2", "loopback", "10.0.0.0/8", "loopback, 192.168.0.0/16", "2001:db8::/32"])("accepts %s", (value) => {
        expect(run(value)).toEqual([]);
    });

    it.each(["true", "TRUE", "0.0.0.0/0", "::/0", "10.0.0.0/7", "99", "banana"])("pushes one violation for %j", (value) => {
        const v = run(value);
        expect(v).toHaveLength(1);
        expect(v[0]).toContain("TRUST_PROXY");
        expect(v[0]).toContain(value);
    });
});

describe("validateSecrets with a refused TRUST_PROXY", () => {
    it("production: logs critical and exits 1", () => {
        const env = process.env.NODE_ENV;
        process.env.NODE_ENV = "production";
        process.env[KEY] = "true";
        const exit = vi.spyOn(process, "exit").mockImplementation((() => { throw new Error("exit"); }) as never);
        const crit = vi.spyOn(logger, "critical").mockImplementation((() => Promise.resolve()) as never);
        const err = vi.spyOn(process.stderr, "write").mockImplementation((() => true) as never);
        try {
            expect(() => validateSecrets()).toThrow("exit");
            expect(exit).toHaveBeenCalledWith(1);
            const violations = (crit.mock.calls[0][1] as { violations: string[] }).violations;
            expect(violations.some((x) => x.includes("TRUST_PROXY"))).toBe(true);
            expect(String(err.mock.calls[0][0])).toContain("TRUST_PROXY");
        } finally {
            process.env.NODE_ENV = env;
        }
    });

    it("development: warns and continues", () => {
        const env = process.env.NODE_ENV;
        process.env.NODE_ENV = "development";
        process.env[KEY] = "true";
        const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
        const warn = vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        try {
            validateSecrets();
            expect(exit).not.toHaveBeenCalled();
            const violations = (warn.mock.calls.find((c) => String(c[0]).includes("Boot guard"))?.[1] as { violations: string[] }).violations;
            expect(violations.some((x) => x.includes("TRUST_PROXY"))).toBe(true);
        } finally {
            process.env.NODE_ENV = env;
        }
    });
});
