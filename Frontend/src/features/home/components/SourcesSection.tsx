/**
 * SourcesSection.jsx — Section 9: Sources & References.
 *
 * All external sources cited on the home page, with links to the original reports.
 */

import { BASE_COLOR_BG, BASE_COLOR_TEXT, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SMOOTH } from "@/assets/styles/pre-set-styles";
import { H2 } from "@/components/ui/typography/Heading";
import { Paragraph } from "@/components/ui/typography/Paragraph";
import type { HomeText } from "@/features/home/i18n/en-US";

const REFERENCE_URLS = [
    "https://www.ibm.com/reports/data-breach",
    "https://nvd.nist.gov/general/nvd-dashboard",
    "https://www.verizon.com/business/resources/reports/dbir/",
    "https://www.ic3.gov/AnnualReport/Reports/2024_IC3Report.pdf",
    "https://owasp.org/www-project-top-ten/",
    "https://cwe.mitre.org/",
];

export default function SourcesSection({ text }: { text: HomeText["sources"] }) {
    return (
        <section id="sources" className="scroll-mt-24 mb-16">
            <H2 className="mb-6">{text.title}</H2>

            <Paragraph className="mb-4">{text.intro}</Paragraph>

            <div className="space-y-3">
                {text.items.titles.map((title, index) => (
                    <a key={REFERENCE_URLS[index]} href={REFERENCE_URLS[index]} target="_blank" rel="noopener noreferrer" className={`block p-4 rounded-xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SMOOTH} hover:border-orange-400/30 group`}>
                        <div className="flex items-center justify-between gap-2">
                            <span className={`text-sm font-aumovio-bold ${TITLE_COLOR_TEXT}`}>{title}</span>
                            <span className={`text-xs text-(--accent-icon) ${TRANSITION_SMOOTH} group-hover:translate-x-0.5`}>↗</span>
                        </div>
                        <p className={`text-xs mt-1 ${BASE_COLOR_TEXT} opacity-70`}>{text.items.descriptions[index]}</p>
                    </a>
                ))}
            </div>
        </section>
    );
}
