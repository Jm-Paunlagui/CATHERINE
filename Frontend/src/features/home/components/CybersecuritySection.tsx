/**
 * CybersecuritySection.jsx — Section 2: Cybersecurity in the Age of AI.
 *
 * @param {object}   props
 * @param {object[]} props.threatStats  Stat card data array from the hook.
 */

import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { Badge } from "@/components/ui/Badge";
import { H2 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import StatCard from "@/features/home/components/StatCard";
import type { ThreatStat } from "@/features/home/home.content";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface CybersecuritySectionProps {
    threatStats: ThreatStat[];
    text: HomeText["cybersecurity"];
    statSourcePrefix: string;
}

const REPORT_URL = "https://www.verizon.com/business/resources/reports/dbir/";
const NVD_URL = "https://nvd.nist.gov/general/nvd-dashboard";
const IBM_URL = "https://www.ibm.com/reports/data-breach";

export default function CybersecuritySection({ threatStats, text, statSourcePrefix }: CybersecuritySectionProps) {
    return (
        <section id="cybersecurity-ai" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="red" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph>
                {text.paragraphs.before[0]}
                <a href={NVD_URL} target="_blank" rel="noopener noreferrer" className="text-(--accent-foreground) hover:underline underline-offset-2">
                    {text.paragraphs.link[0]}
                </a>
                {text.paragraphs.after[0]}
            </Paragraph>

            <Paragraph className="mt-4">
                {text.paragraphs.before[1]}
                <a href={REPORT_URL} target="_blank" rel="noopener noreferrer" className="text-(--accent-foreground) hover:underline underline-offset-2">
                    {text.paragraphs.link[1]}
                </a>
                {text.paragraphs.after[1]}
            </Paragraph>

            {/* Threat statistics grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 mb-8">
                {threatStats.map((stat, i) => (
                    <StatCard key={stat.label} {...stat} index={i} sourcePrefix={statSourcePrefix} />
                ))}
            </div>

            <Callout tone="danger" icon={faTriangleExclamation} title={text.calloutTitle}>
                {text.callout.before}
                <a href={IBM_URL} target="_blank" rel="noopener noreferrer" className="text-(--danger-foreground) hover:underline underline-offset-2">
                    {text.callout.link}
                </a>
                {text.callout.after}
            </Callout>

            <Paragraph className="mt-6">
                {text.paragraphs.before[2]}
                <a href={REPORT_URL} target="_blank" rel="noopener noreferrer" className="text-(--accent-foreground) hover:underline underline-offset-2">
                    {text.paragraphs.link[2]}
                </a>
                {text.paragraphs.after[2]}
            </Paragraph>
        </section>
    );
}
