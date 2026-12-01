/**
 * HeroSection.jsx — Full-width gradient hero banner for the Project Catherine landing page.
 *
 * Receives all data via props — no hook or API imports.
 *
 * @param {object}  props
 * @param {string}  props.announcement  Badge text above the title.
 */

import { faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ANIMATE_FADE_IN_UP, ANIMATE_FLOAT, ANIMATE_FLOAT_SM, HOVER_LIFT, TRANSITION_SMOOTH, staggerDelay } from "@/assets/styles/pre-set-styles";
import { VersionBadge } from "@/components/ui/VersionBadge";
import type { HomeText } from "@/features/home/i18n/en-US";

export interface HeroSectionProps {
    /** Badge text above the title. */
    announcement: string;
    text: HomeText["hero"];
}

export default function HeroSection({ announcement, text }: HeroSectionProps) {
    return (
        <section className="relative w-full overflow-hidden py-20 md:py-28 lg:py-36">
            {/* Gradient background */}
            <div className="absolute inset-0 bg-linear-to-br from-(--color-gradient-from) to-(--color-gradient-to)" />

            {/* Decorative floating elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={`absolute top-16 left-[10%] w-64 h-64 rounded-full bg-white/5 blur-3xl ${ANIMATE_FLOAT}`} />
                <div className={`absolute bottom-12 right-[15%] w-48 h-48 rounded-full bg-purple-400/10 blur-2xl ${ANIMATE_FLOAT_SM}`} />
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-orange-300/5 blur-3xl ${ANIMATE_FLOAT}`} />
            </div>

            <div className="relative z-10 max-w-5xl mx-auto px-6 flex flex-col items-center text-center gap-6">
                {/* Announcement badge */}
                <span
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-aumovio-bold
                        uppercase tracking-widest bg-(--color-gradient-text)/15 text-(--color-gradient-text) border border-(--color-gradient-text)/25
                        backdrop-blur-sm ${ANIMATE_FADE_IN_UP}`}
                >
                    <FontAwesomeIcon icon={faShieldHalved} className="w-3 h-3" />
                    {announcement}
                </span>

                {/* Title */}
                <h1
                    className={`text-4xl md:text-5xl lg:text-7xl font-extrabold leading-tight tracking-tight
                        text-(--color-gradient-text) drop-shadow-2xl ${ANIMATE_FADE_IN_UP} ${staggerDelay(1)}`}
                >
                    {text.title}
                </h1>

                {/* Subtitle */}
                <p className={`max-w-2xl text-lg md:text-xl leading-relaxed text-(--color-gradient-text)/80 ${ANIMATE_FADE_IN_UP} ${staggerDelay(2)}`}>{text.subtitle}</p>

                {/* Author line */}
                <p className={`text-sm text-(--color-gradient-text)/60 font-aumovio-bold tracking-wide ${ANIMATE_FADE_IN_UP} ${staggerDelay(3)}`}>{text.author}</p>

                {/* CTA buttons */}
                <div className={`flex gap-4 flex-wrap justify-center mt-4 ${ANIMATE_FADE_IN_UP} ${staggerDelay(4)}`}>
                    <a
                        href="#introduction"
                        className={`px-6 py-3 rounded-lg font-aumovio-bold text-sm
                            bg-white text-(--accent-foreground) hover:bg-orange-50
                            shadow-lg hover:shadow-xl ${TRANSITION_SMOOTH} ${HOVER_LIFT}`}
                    >
                        {text.readAnnouncement}
                    </a>
                    <a
                        href="#security-demo"
                        className={`px-6 py-3 rounded-lg font-aumovio-bold text-sm
                            border-2 border-(--color-gradient-text)/60 text-(--color-gradient-text) hover:bg-(--color-gradient-text)/10
                            ${TRANSITION_SMOOTH} ${HOVER_LIFT}`}
                    >
                        {text.viewSecurityDemo}
                    </a>
                </div>

                {/* Version badge */}
                <div className={`mt-2 ${ANIMATE_FADE_IN_UP} ${staggerDelay(5)}`}>
                    <VersionBadge glass />
                </div>
            </div>
        </section>
    );
}
