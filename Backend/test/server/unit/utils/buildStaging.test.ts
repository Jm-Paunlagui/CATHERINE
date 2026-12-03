import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { stageDeploymentFolders } from "../../../../scripts/build";

let root: string;
let dist: string;

beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "catherine-build-staging-"));
    dist = path.join(root, "output");
    for (const dir of ["dev-docs", "certs", "data"]) {
        fs.mkdirSync(path.join(root, dir));
    }
    fs.mkdirSync(path.join(root, "dev-docs", "Support"));
    fs.writeFileSync(path.join(root, "dev-docs", "Support", "guide.md"), "# Guide");
});

afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
});

describe("build deployment folder staging", () => {
    it("copies nested docs, certificates and data, excluding restart markers", () => {
        fs.writeFileSync(path.join(root, "certs", "server.pfx"), "test certificate");
        fs.writeFileSync(path.join(root, "data", "changelog.enc"), "test data");
        fs.writeFileSync(path.join(root, "data", "server-run.json"), "machine state");
        fs.writeFileSync(path.join(root, "data", "server-run.json.123.tmp"), "temporary state");

        stageDeploymentFolders(root, dist);

        expect(fs.readFileSync(path.join(dist, "dev-docs", "Support", "guide.md"), "utf8")).toBe("# Guide");
        expect(fs.readFileSync(path.join(dist, "certs", "server.pfx"), "utf8")).toBe("test certificate");
        expect(fs.readFileSync(path.join(dist, "data", "changelog.enc"), "utf8")).toBe("test data");
        expect(fs.existsSync(path.join(dist, "data", "server-run.json"))).toBe(false);
        expect(fs.existsSync(path.join(dist, "data", "server-run.json.123.tmp"))).toBe(false);
    });

    it("stages empty optional-content folders and fails explicitly when a source folder is missing", () => {
        stageDeploymentFolders(root, dist);
        expect(fs.statSync(path.join(dist, "certs")).isDirectory()).toBe(true);
        expect(fs.statSync(path.join(dist, "data")).isDirectory()).toBe(true);

        fs.rmSync(path.join(root, "certs"), { recursive: true });
        expect(() => stageDeploymentFolders(root, dist)).toThrow(/Required deployment folder is missing or not a directory/);
    });

    it("rejects an empty documentation corpus", () => {
        fs.rmSync(path.join(root, "dev-docs", "Support"), { recursive: true });
        expect(() => stageDeploymentFolders(root, dist)).toThrow("Required deployment folder is empty: dev-docs");
    });
});
