/**
 * IntroductionSection.jsx — Section 1: What Project Catherine is and why it exists.
 */

import { GRADIENT_COLOR_TEXT } from "@/assets/styles/pre-set-styles";
import { Badge } from "@/components/ui/Badge";
import { Blockquote } from "@/components/ui/typography/Blockquote";
import { H2 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import type { HomeText } from "@/features/home/i18n/en-US";

export default function IntroductionSection({ text }: { text: HomeText["introduction"] }) {
    return (
        <section id="introduction" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="orange" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <time className="text-sm text-grey-400 font-aumovio-bold block mb-6">July 1, 2026</time>

            <Paragraph lead>
                {text.lead.before}
                <strong className={GRADIENT_COLOR_TEXT}>{text.lead.highlight}</strong>
                {text.lead.after}
            </Paragraph>

            <Paragraph className="mt-4">{text.paragraphs[0]}</Paragraph>

            <Paragraph className="mt-4">{text.paragraphs[1]}</Paragraph>

            <Blockquote cite={text.attribution} variant="card">
                {text.quote}
            </Blockquote>
        </section>
    );
}
