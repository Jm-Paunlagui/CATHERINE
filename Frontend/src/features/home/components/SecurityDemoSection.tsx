/**
 * SecurityDemoSection.jsx — Section 3: Catherine Security Demo.
 *
 * Contains both the static attack-category cards AND a live interactive
 * demo panel that fires real HTTP requests against the running backend.
 *
 * @param {object}   props
 * @param {object[]} props.attackDemos  Attack demo card data from the hook.
 */

import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { Badge } from "@/components/ui/Badge";
import { H2, H3 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import { rich } from "@/i18n/rich";
import AttackDemoCard from "@/features/home/components/AttackDemoCard";
import type { AttackDemo } from "@/features/home/home.content";
import SecurityDemoView from "@/features/home/SecurityDemo.view";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface SecurityDemoSectionProps {
    attackDemos: AttackDemo[];
    text: HomeText["securityDemo"];
    liveDemoText: HomeText["liveDemo"];
}

export default function SecurityDemoSection({ attackDemos, text, liveDemoText }: SecurityDemoSectionProps) {
    return (
        <section id="security-demo" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="purple" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph>{text.intro}</Paragraph>

            {/* Attack demo cards */}
            <div className="grid gap-4 md:grid-cols-2 mt-8">
                {attackDemos.map((attack, i) => (
                    <AttackDemoCard key={attack.title} {...attack} index={i} />
                ))}
            </div>

            {/* ── Live interactive demo ────────────────────────────────── */}
            <H3 className="mt-10 mb-4">{text.tryHeading}</H3>

            <Paragraph className="mb-2">{rich(text.tryBody)}</Paragraph>

            <SecurityDemoView text={liveDemoText} />

            <div className="mt-8" />

            <Callout tone="success" icon={faCircleCheck} title={text.defenseTitle}>
                {text.defenseCallout}
            </Callout>
        </section>
    );
}
