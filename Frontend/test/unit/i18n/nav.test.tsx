/** Nav wording (dictionary) over nav.config routes, and the LocaleSwitcher. */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AUTH_FLAT_LINKS, NAV_GROUPS, PUBLIC_LINKS } from "@/components/layout/config/nav.config";
import { hrefForLocale, LocaleSwitcher } from "@/components/ui/LocaleSwitcher";
import { LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { translateGroup, translateLink, type NavGroupConfig, type NavLinkConfig } from "@/i18n/nav";
import { MemoryNavigationProvider } from "@/lib/navigation";

const allLinks: NavLinkConfig[] = [...PUBLIC_LINKS, ...AUTH_FLAT_LINKS, ...(Object.values(NAV_GROUPS) as NavGroupConfig[][]).flat().flatMap((g) => g.items)];
const allGroups = (Object.values(NAV_GROUPS) as NavGroupConfig[][]).flat();

describe("nav wording coverage", () => {
    it.each(LOCALES)("%s has wording for every nav.config href and group", (locale) => {
        const dict = getDictionary(locale);
        for (const link of allLinks) expect(dict.nav.items[link.href], `missing nav.items["${link.href}"]`).toBeDefined();
        for (const g of allGroups) expect((dict.nav.groups as Record<string, string>)[g.label], `missing nav.groups["${g.label}"]`).toBeDefined();
    });

    it("translateLink keeps href/icon and swaps only wording", () => {
        const link: NavLinkConfig = { name: "Dashboard", href: "/system/data-purge", description: "en", icon: "i" };
        const out = translateLink(link, getDictionary("de"));
        expect(out).toMatchObject({ href: "/system/data-purge", icon: "i", name: "Datenverwaltung" });
        expect(out.description).not.toBe("en");
    });

    it("unknown hrefs and labels fall back to the config's English", () => {
        const g = translateGroup({ label: "Projects", items: [{ name: "Widgets", href: "/page-not-found" }] }, getDictionary("de"));
        expect(g).toEqual({ label: "Projects", items: [{ name: "Widgets", href: "/page-not-found" }] });
    });
});

describe("LocaleSwitcher", () => {
    it("builds the same page + query under the new locale", () => {
        expect(hrefForLocale("/about/help", "?category=x", "en")).toBe("/en/about/help/?category=x");
        expect(hrefForLocale("/", "", "de")).toBe("/de/");
    });

    it("hard-navigates to the chosen locale and ignores re-selecting the current one", () => {
        const onNavigate = vi.fn();
        render(
            <LocaleProvider locale="de" dict={getDictionary("de")}>
                <MemoryNavigationProvider initialEntries={["/de/dashboard/?tab=2"]}>
                    <LocaleSwitcher onNavigate={onNavigate} />
                </MemoryNavigationProvider>
            </LocaleProvider>,
        );
        const trigger = screen.getByRole("button", { name: "Sprache" });
        expect(trigger).toHaveTextContent("Deutsch");
        fireEvent.click(trigger);
        fireEvent.click(screen.getByText("Deutsch", { selector: "li span[lang]" }));
        expect(onNavigate).not.toHaveBeenCalled();
        fireEvent.click(trigger);
        fireEvent.click(screen.getByText("English"));
        expect(onNavigate).toHaveBeenCalledWith("/en/dashboard/?tab=2");
    });

    it("shows all five self-named locales in the design-system Select", () => {
        const { container } = render(
            <LocaleProvider locale="en" dict={getDictionary("en")}>
                <MemoryNavigationProvider initialEntries={["/en/home/"]}>
                    <LocaleSwitcher />
                </MemoryNavigationProvider>
            </LocaleProvider>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Language" }));
        const labels = [...container.querySelectorAll("li span[lang]")].map((element) => element.textContent);
        expect(labels).toEqual(["English", "Italiano", "Español", "Français", "Deutsch"]);
    });
});
