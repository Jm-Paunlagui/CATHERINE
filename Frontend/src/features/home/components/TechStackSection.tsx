/**
 * TechStackSection.tsx — Section 5: Technology Stack.
 */

import { FaDatabase, FaGlobe, FaServer } from "react-icons/fa6";
import { ANIMATE_FADE_IN_UP, staggerDelay } from "@/assets/styles/pre-set-styles";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { H2, H4 } from "@/components/ui/typography/Heading";
import { List } from "@/components/ui/typography/List";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import type { HomeText } from "@/features/home/i18n/en-US";

const STACKS = [
    {
        textKey: "frontend",
        icon: FaGlobe,
        iconColor: "text-blue-400",
        iconBg: "bg-blue-400/10 dark:bg-blue-400/15 border-blue-400/20",
        checkColor: "text-blue-400",
    },
    {
        textKey: "backend",
        icon: FaServer,
        iconColor: "text-(--accent-icon)",
        iconBg: "bg-orange-400/10 dark:bg-orange-400/15 border-orange-400/20",
        checkColor: "text-(--accent-icon)",
    },
    {
        textKey: "database",
        icon: FaDatabase,
        iconColor: "text-purple-400",
        iconBg: "bg-purple-400/10 dark:bg-purple-400/15 border-purple-400/20",
        checkColor: "text-purple-400",
    },
] as const;

export default function TechStackSection({ text }: { text: HomeText["techStack"] }) {
    return (
        <section id="tech-stack" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="cyan" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph className="mb-6">{text.intro}</Paragraph>

            <div className="grid gap-4 md:grid-cols-3">
                {STACKS.map((stack, i) => {
                    const Icon = stack.icon;
                    return (
                        <Card key={stack.textKey} variant="filled" hover className={`${ANIMATE_FADE_IN_UP} ${staggerDelay(i)}`}>
                            <div className="flex items-center gap-3 mb-3">
                                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${stack.iconBg}`}>
                                    <Icon aria-hidden="true" focusable="false" className={`w-3.5 h-3.5 ${stack.iconColor}`} />
                                </div>
                                <H4>{text.stacks[stack.textKey].title}</H4>
                            </div>

                            <List variant="check" items={text.stacks[stack.textKey].items} size="sm" iconColor={stack.checkColor} />
                        </Card>
                    );
                })}
            </div>
        </section>
    );
}
