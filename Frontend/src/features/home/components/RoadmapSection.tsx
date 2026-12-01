/**
 * RoadmapSection.jsx — Section 7: Plans for Project Catherine.
 *
 * @param {object}   props
 * @param {object[]} props.roadmapItems  Timeline data from the hook.
 */

import { faRocket } from "@fortawesome/free-solid-svg-icons";
import { Callout } from "@/components/shared/DocsPage/Callout";
import { Badge } from "@/components/ui/Badge";
import { Timeline } from "@/components/ui/Timeline";
import { H2 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import { BADGE_STATUS_COLORS, type RoadmapItem } from "@/features/home/home.content";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface RoadmapSectionProps {
    roadmapItems: RoadmapItem[];
    text: HomeText["roadmap"];
    badgeStatus: HomeText["badgeStatus"];
}

export default function RoadmapSection({ roadmapItems, text, badgeStatus }: RoadmapSectionProps) {
    return (
        <section id="plans" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="orange" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph>{text.paragraphs[0]}</Paragraph>

            <Paragraph className="mt-4 mb-8">{text.paragraphs[1]}</Paragraph>

            <Timeline
                items={roadmapItems.map((item) => {
                    const statusColor = BADGE_STATUS_COLORS[item.badgeStatus];
                    return {
                        ...item,
                        badge: (
                            <Badge variant={statusColor === "success" ? "green" : statusColor} size="xs" pill>
                                {badgeStatus[item.badgeStatus]}
                            </Badge>
                        ),
                    };
                })}
                variant="left"
                connect
            />

            <Callout tone="blue" icon={faRocket} title={text.calloutTitle}>
                {text.callout}
            </Callout>
        </section>
    );
}
