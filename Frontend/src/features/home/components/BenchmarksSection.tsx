/**
 * BenchmarksSection.jsx — Section 6: Security Coverage benchmarks.
 */

import { BASE_COLOR_BG, STANDARD_BORDER, TITLE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";
import { Badge } from "@/components/ui/Badge";
import type { BadgeProps } from "@/components/ui/Badge";
import { Progress, type ProgressProps } from "@/components/ui/Progress";
import { H2 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import type { HomeText } from "@/features/home/i18n/en-US";

interface Benchmark {
    badge: string;
    badgeVariant: BadgeProps["variant"];
    value: number;
    variant: ProgressProps["variant"];
}

const BENCHMARKS: Benchmark[] = [
    { badge: "10/10", badgeVariant: "green", value: 100, variant: "success" },
    { badge: "8 CWEs", badgeVariant: "blue", value: 95, variant: "primary" },
    { badge: "90%+", badgeVariant: "purple", value: 92, variant: "purple" },
    { badge: "A+", badgeVariant: "green", value: 100, variant: "gradient" },
];

export default function BenchmarksSection({ text }: { text: HomeText["benchmarks"] }) {
    return (
        <section id="benchmarks" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="green" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph className="mb-6">{text.intro}</Paragraph>

            <div className="space-y-5">
                {BENCHMARKS.map((b, index) => (
                    <div key={index} className={`p-4 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                        <div className="flex items-center justify-between mb-2">
                            <span className={`text-sm font-aumovio-bold ${TITLE_COLOR_TEXT}`}>{text.labels[index]}</span>
                            <Badge variant={b.badgeVariant} size="xs">
                                {b.badge}
                            </Badge>
                        </div>

                        <Progress value={b.value} variant={b.variant} size="md" animated />
                    </div>
                ))}
            </div>
        </section>
    );
}
