import { describe, expect, it } from "vitest";

import { buildDateGroups, filterDateGroups, typeMeta, typeOptions } from "@/features/support/changelog/components/shared/changelogMeta";
import changelogText from "@/features/support/changelog/i18n/de";

describe("changelog metadata locale labels", () => {
    it("uses the supplied locale labels for known types and type options", () => {
        expect(typeMeta("feat", changelogText.typeLabels).label).toBe("Funktion");
        expect(typeOptions(changelogText.typeLabels)).toContainEqual({ value: "security", label: "Sicherheit" });
    });

    it("preserves feat styling and uses its localized label for unknown types", () => {
        expect(typeMeta("future-type", changelogText.typeLabels)).toEqual({
            ...typeMeta("feat", changelogText.typeLabels),
            label: changelogText.typeLabels.feat,
        });
        expect(typeMeta("toString", changelogText.typeLabels).label).toBe(changelogText.typeLabels.feat);
    });

    it("searches type labels in the active locale", () => {
        const groups = buildDateGroups([
            {
                id: "entry-1",
                displayDate: "2026-11-30",
                version: "1.0.0",
                title: "Access update",
                message: "Improved access controls",
                type: "security",
            },
        ]);

        expect(filterDateGroups(groups, "Sicherheit", changelogText.typeLabels)).toHaveLength(1);
        expect(filterDateGroups(groups, "Security", changelogText.typeLabels)).toHaveLength(0);
    });
});
