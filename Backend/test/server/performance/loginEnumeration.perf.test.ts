/** A7: an unknown user and a deactivated user cost the same number of hash comparisons. */
import AuthService from "../../../src/services/AuthService";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import { CryptoVault } from "../../../src/utils/encryption/CryptoVault";
import { loginLockout } from "../../../src/middleware/authentication/LoginLockoutMiddleware";

describe("login work is equal across account states (ratio of hash calls)", () => {
    afterEach(() => vi.restoreAllMocks());

    it("unknown, active-wrong-password and inactive-wrong-password each spend exactly one hash verification", async () => {
        vi.spyOn(loginLockout, "checkAsync").mockResolvedValue({ locked: false });
        vi.spyOn(loginLockout, "softDelayAsync").mockResolvedValue(0);
        vi.spyOn(loginLockout, "recordFailureAsync").mockResolvedValue();
        vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
        vi.spyOn(UserModel, "findByUsername").mockImplementation((async (u: string) => {
            if (u === "active") return { USERNAME: u, PASSWORD: "x", IS_ACTIVE: "Y" };
            if (u === "inactive") return { USERNAME: u, PASSWORD: "x", IS_ACTIVE: "N" };
            return null;
        }) as never);
        const userVerify = vi.spyOn(CryptoVault, "verifyPassword").mockResolvedValue(false);
        const adminVerify = vi.spyOn(CryptoVault, "verifyAdminPassword").mockResolvedValue({ matched: false, newHash: null, expired: false } as never);
        vi.spyOn(CryptoVault, "hashAdminPassword").mockResolvedValue("$argon2id$dummy");

        const calls = async (id: string) => {
            userVerify.mockClear();
            adminVerify.mockClear();
            await AuthService.login(id, "wrong").catch(() => undefined);
            return userVerify.mock.calls.length + adminVerify.mock.calls.length;
        };
        await calls("unknown"); // warm the dummy hash
        const unknown = await calls("unknown");
        const active = await calls("active");
        const inactive = await calls("inactive");
        expect([unknown, active, inactive]).toEqual([1, 1, 1]);
    });
});
