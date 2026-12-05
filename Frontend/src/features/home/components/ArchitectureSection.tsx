/**
 * ArchitectureSection.tsx — Section 4: Architecture & Defense Layers.
 *
 * @param {object}   props
 * @param {object[]} props.middlewareSteps  Stepper data for the 13-step chain.
 * @param {object[]} props.defenseLayers   Defense layer card data.
 */

import { BASE_COLOR_BG, STANDARD_BORDER } from "@/assets/styles/pre-set-styles";
import { Badge } from "@/components/ui/Badge";
import { Stepper } from "@/components/ui/Stepper";
import { H2, H3 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import DefenseLayerCard from "@/features/home/components/DefenseLayerCard";
import type { DefenseLayer } from "@/features/home/home.content";
import type { StepperStep } from "@/components/ui/Stepper";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface ArchitectureSectionProps {
    middlewareSteps: StepperStep[];
    defenseLayers: DefenseLayer[];
    text: HomeText["architecture"];
}

export default function ArchitectureSection({ middlewareSteps, defenseLayers, text }: ArchitectureSectionProps) {
    return (
        <section id="architecture" className="scroll-mt-24 mb-16">
            <div className="flex items-center gap-3 mb-2">
                <Badge variant="blue" size="sm" dot pill>
                    {text.badge}
                </Badge>
            </div>

            <H2 className="mb-4">{text.title}</H2>

            <Paragraph>{text.intro}</Paragraph>

            {/* Middleware chain stepper */}
            <H3 className="mt-8 mb-4">{text.middlewareTitle}</H3>

            <Paragraph className="mb-6">{text.middlewareIntro}</Paragraph>

            <div className={`p-6 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER} mb-8`}>
                <Stepper steps={middlewareSteps} current={middlewareSteps.length} variant="numbered" orientation="vertical" />
            </div>

            {/* Defense layer cards */}
            <H3 className="mt-8 mb-6">{text.defenseTitle}</H3>

            <div className="grid gap-6 md:grid-cols-2">
                {defenseLayers.map((layer, i) => (
                    <DefenseLayerCard key={layer.title} {...layer} index={i} />
                ))}
            </div>
        </section>
    );
}
