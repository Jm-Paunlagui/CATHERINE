/**
 * FaqSection.tsx — Section 8: Frequently Asked Questions.
 *
 * @param {object}   props
 * @param {object[]} props.faqItems  Accordion data from the hook.
 */

import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import type { FaqItem } from "@/features/home/home.content";
import { H2 } from "@/components/ui/typography/Heading";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface FaqSectionProps {
    faqItems: FaqItem[];
    text: HomeText["faq"];
}

export default function FaqSection({ faqItems, text }: FaqSectionProps) {
    return (
        <section id="faq" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="grey" size="sm" pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-6">{text.title}</H2>

            <Accordion items={faqItems} variant="separated" size="md" />
        </section>
    );
}
