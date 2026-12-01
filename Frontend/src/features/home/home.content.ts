/**
 * Structural data for the Project Catherine home page.
 *
 * User-visible copy is supplied by the server-only feature dictionary; values,
 * identifiers, URLs, dates, status keys, icons and presentation variants remain
 * structural.
 */
import { faBolt, faBomb, faBug, faClock, faCode, faDatabase, faEye, faFingerprint, faGears, faLock, faMagnifyingGlass, faNetworkWired, faShieldHalved, faSkullCrossbones, faTerminal } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import type { ScrollSpySection } from "@/components/shared/DocsPage/useScrollSpy";
import type { WhereToGoNextItem } from "@/components/shared/DocsPage/WhereToGoNext";
import type { AccordionItem } from "@/components/ui/Accordion";
import type { StepperStep } from "@/components/ui/Stepper";
import type { TimelineItem } from "@/components/ui/Timeline";
import type { HomeText } from "@/features/home/i18n/en-US";

/** Roadmap badge key. */
export type BadgeStatusKey = "complete" | "inProgress" | "planned" | "future";
/** Accent family used by stat cards. */
export type ThreatStatColor = "orange" | "purple" | "danger" | "blue";
/** Accent family used by defense-layer cards. */
export type DefenseLayerColor = "orange" | "purple" | "blue" | "success";
/** Attack severity rating. */
export type AttackSeverity = "Critical" | "High" | "Medium" | "Low";

/** Threat-landscape statistic with source attribution. */
export interface ThreatStat {
    icon: IconDefinition;
    value: string;
    label: string;
    color: ThreatStatColor;
    source: string;
    sourceUrl: string;
}

/** Attack category card. */
export interface AttackDemo {
    icon: IconDefinition;
    title: string;
    description: string;
    severity: AttackSeverity;
    cwe: string;
}

/** Defense pillar card. */
export interface DefenseLayer {
    icon: IconDefinition;
    title: string;
    description: string;
    items: string[];
    color: DefenseLayerColor;
}

/** Roadmap phase (Timeline item + badge key). */
export interface RoadmapItem extends TimelineItem {
    id: string;
    title: string;
    description: string;
    date: string;
    color: NonNullable<TimelineItem["color"]>;
    badgeStatus: BadgeStatusKey;
}

/** FAQ accordion entry. */
export interface FaqItem extends AccordionItem {
    id: string;
    title: string;
    content: string;
}

/** Return shape of {@link getHomeContent}. */
export interface HomeContent {
    sections: ScrollSpySection[];
    announcement: string;
    threatStats: ThreatStat[];
    attackDemos: AttackDemo[];
    defenseLayers: DefenseLayer[];
    middlewareSteps: StepperStep[];
    roadmapItems: RoadmapItem[];
    faqItems: FaqItem[];
    nextLinks: WhereToGoNextItem[];
}

/** Badge status colours are structural; visible labels come from locale text. */
export const BADGE_STATUS_COLORS: Readonly<Record<BadgeStatusKey, "success" | "orange" | "purple" | "grey">> = {
    complete: "success",
    inProgress: "orange",
    planned: "purple",
    future: "grey",
};

/** Return static home-page data combined with the requested locale's copy. */
export function getHomeContent(text: HomeText): HomeContent {
    const sections: ScrollSpySection[] = [
        { id: "introduction", label: text.sections.introduction },
        { id: "cybersecurity-ai", label: text.sections.cybersecurity },
        { id: "security-demo", label: text.sections.securityDemo },
        { id: "architecture", label: text.sections.architecture },
        { id: "tech-stack", label: text.sections.techStack },
        { id: "benchmarks", label: text.sections.benchmarks },
        { id: "plans", label: text.sections.plans },
        { id: "faq", label: text.sections.faq },
        { id: "sources", label: text.sections.sources },
        { id: "next", label: text.sections.next },
    ];

    const threatStats: ThreatStat[] = [
        { icon: faSkullCrossbones, value: "$4.88M", label: text.threatStats.labels[0]!, color: "danger", source: text.threatStats.sources[0]!, sourceUrl: "https://www.ibm.com/reports/data-breach" },
        { icon: faBug, value: "40,000+", label: text.threatStats.labels[1]!, color: "orange", source: text.threatStats.sources[1]!, sourceUrl: "https://nvd.nist.gov/general/nvd-dashboard" },
        { icon: faClock, value: "31%", label: text.threatStats.labels[2]!, color: "purple", source: text.threatStats.sources[2]!, sourceUrl: "https://www.verizon.com/business/resources/reports/dbir/" },
        { icon: faBolt, value: "48%", label: text.threatStats.labels[3]!, color: "blue", source: text.threatStats.sources[3]!, sourceUrl: "https://www.verizon.com/business/resources/reports/dbir/" },
    ];

    const attacks: ReadonlyArray<Pick<AttackDemo, "icon" | "severity" | "cwe">> = [
        { icon: faDatabase, severity: "Critical", cwe: "CWE-89" },
        { icon: faCode, severity: "High", cwe: "CWE-79" },
        { icon: faTerminal, severity: "High", cwe: "CWE-22" },
        { icon: faFingerprint, severity: "Critical", cwe: "CWE-287" },
        { icon: faNetworkWired, severity: "High", cwe: "CWE-352" },
        { icon: faMagnifyingGlass, severity: "Medium", cwe: "CWE-200" },
        { icon: faBolt, severity: "Medium", cwe: "CWE-307" },
        { icon: faEye, severity: "Medium", cwe: "CWE-209" },
        { icon: faSkullCrossbones, severity: "Critical", cwe: "CWE-94" },
        { icon: faBomb, severity: "High", cwe: "CWE-400" },
    ];
    const attackDemos: AttackDemo[] = attacks.map((item, index) => ({
        ...item,
        title: text.attacks.titles[index]!,
        description: text.attacks.descriptions[index]!,
    }));

    const defenseMetadata: ReadonlyArray<Pick<DefenseLayer, "icon" | "color"> & { textKey: keyof HomeText["defenseLayers"] }> = [
        { icon: faShieldHalved, color: "orange", textKey: "perimeter" },
        { icon: faLock, color: "purple", textKey: "authentication" },
        { icon: faDatabase, color: "blue", textKey: "data" },
        { icon: faGears, color: "success", textKey: "resilience" },
    ];
    const defenseLayers: DefenseLayer[] = defenseMetadata.map(({ textKey, ...metadata }) => ({ ...metadata, ...text.defenseLayers[textKey] }));

    const middlewareLabels = [
        ["helmet", "HelmetMiddleware"],
        ["security", "SecurityFilterMiddleware"],
        ["trace", "TraceabilityMiddleware"],
        ["json", "BodyParserMiddleware (JSON)"],
        ["urlencoded", "BodyParserMiddleware (URL)"],
        ["logger", "TraceabilityMiddleware (Logger)"],
        ["response-time", "ResponseTimeMiddleware"],
        ["compression", "CompressionMiddleware"],
        ["cors", "CorsMiddleware"],
        ["cookie", "CookieParserMiddleware"],
        ["capture", "ErrorHandlerMiddleware (Capture)"],
        ["ip", "IpFilterMiddleware"],
        ["rate", "RateLimiterMiddleware"],
        ["redirect", "PreventRedirectsMiddleware"],
    ] as const;
    const middlewareSteps: StepperStep[] = middlewareLabels.map(([id, label], index) => ({ id, label, description: text.middlewareDescriptions[index]! }));

    const roadmapMetadata: ReadonlyArray<Pick<RoadmapItem, "id" | "date" | "color" | "badgeStatus">> = [
        { id: "phase-1", date: "Q1 2026", color: "success", badgeStatus: "complete" },
        { id: "phase-2", date: "Q3 2026", color: "orange", badgeStatus: "inProgress" },
        { id: "phase-3", date: "Q4 2026", color: "purple", badgeStatus: "planned" },
        { id: "phase-4", date: "Q1 2027", color: "blue", badgeStatus: "planned" },
        { id: "phase-5", date: "Q2 2027", color: "grey", badgeStatus: "future" },
    ];
    const roadmapItems: RoadmapItem[] = roadmapMetadata.map((item, index) => ({
        ...item,
        title: text.roadmap.items.titles[index]!,
        description: text.roadmap.items.descriptions[index]!,
    }));

    const faqItems: FaqItem[] = text.faq.items.titles.map((title, index) => ({ id: `faq-${index + 1}`, title, content: text.faq.items.contents[index]! }));

    const nextLinks: WhereToGoNextItem[] = [
        { label: text.next.labels[0]!, desc: text.next.descriptions[0]!, to: "/about/getting-started" },
        { label: text.next.labels[1]!, desc: text.next.descriptions[1]!, to: "/about/database-connection" },
        { label: text.next.labels[2]!, desc: text.next.descriptions[2]!, to: "/about/mira-orm" },
        { label: text.next.labels[3]!, desc: text.next.descriptions[3]!, to: "/about/cors-setup" },
        { label: text.next.labels[4]!, desc: text.next.descriptions[4]!, to: "/about/changelog" },
        { desc: text.next.descriptions[5]!, code: "src/middleware/security/" },
    ];

    return {
        sections,
        announcement: text.announcement,
        threatStats,
        attackDemos,
        defenseLayers,
        middlewareSteps,
        roadmapItems,
        faqItems,
        nextLinks,
    };
}
