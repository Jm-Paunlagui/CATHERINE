/**
 * Jumbotron — Full-width hero/CTA section.
 *
 * Props:
 *   title, subtitle, description
 *   primaryAction  — { label, onClick, href? }
 *   secondaryAction — { label, onClick, href? }
 *   backgroundImage — string
 *   gradient       — boolean
 *   align          — 'left'|'center'|'right'
 *   size           — 'sm'|'md'|'lg'|'full'
 */
import type { MouseEventHandler, ReactNode } from "react";
import { HOVER_PRESS, TRANSITION_SMOOTH } from "@/assets/styles/pre-set-styles";
const ALIGNS = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end",
};
const SIZES = {
    sm: "py-12",
    md: "py-20",
    lg: "py-32",
    full: "min-h-screen flex items-center",
};

export interface JumbotronAction {
    label: ReactNode;
    onClick?: MouseEventHandler<HTMLAnchorElement>;
    href?: string;
}

export interface JumbotronProps {
    title?: ReactNode;
    subtitle?: ReactNode;
    description?: ReactNode;
    primaryAction?: JumbotronAction;
    secondaryAction?: JumbotronAction;
    backgroundImage?: string;
    gradient?: boolean;
    align?: keyof typeof ALIGNS;
    size?: keyof typeof SIZES;
}

export function Jumbotron({ title, subtitle, description, primaryAction, secondaryAction, backgroundImage, gradient = true, align = "center", size = "lg" }: JumbotronProps) {
    return (
        <section
            className={`relative w-full overflow-hidden font-aumovio ${SIZES[size]}`}
            style={
                backgroundImage
                    ? {
                          backgroundImage: `url(${backgroundImage})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                      }
                    : {}
            }
        >
            {/* Overlay */}
            {(backgroundImage || gradient) && <div className={`absolute inset-0 ${gradient && !backgroundImage ? "bg-linear-to-br from-(--color-gradient-from) to-(--color-gradient-to)" : "bg-black/50 backdrop-blur-sm"}`} />}

            <div
                className={`relative z-10 max-w-5xl mx-auto px-6
        flex flex-col gap-6 ${ALIGNS[align] ?? ALIGNS.center}`}
            >
                {subtitle && (
                    <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-aumovio-bold
            uppercase tracking-widest
            ${backgroundImage ? "bg-white/20 text-white border border-white/30" : gradient ? "bg-(--color-gradient-text)/20 text-(--color-gradient-text) border border-(--color-gradient-text)/30" : "bg-orange-400/10 text-(--accent-foreground) border border-orange-400/20"}`}
                    >
                        {subtitle}
                    </span>
                )}
                <h1
                    className={`text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight
          ${backgroundImage ? "text-white drop-shadow-2xl" : gradient ? "text-(--color-gradient-text) drop-shadow-2xl" : "text-black dark:text-white"}`}
                >
                    {title}
                </h1>
                {description && (
                    <p
                        className={`max-w-2xl text-lg leading-relaxed
            ${backgroundImage ? "text-white/80" : gradient ? "text-(--color-gradient-text)/80" : "text-black/60 dark:text-white/60"}`}
                    >
                        {description}
                    </p>
                )}
                {(primaryAction || secondaryAction) && (
                    <div className={`flex gap-4 flex-wrap ${align === "center" ? "justify-center" : ""}`}>
                        {primaryAction && (
                            <a
                                href={primaryAction.href ?? "#"}
                                onClick={primaryAction.onClick}
                                className={`px-6 py-3 rounded-control font-aumovio-bold text-sm
                  bg-white text-(--accent-foreground) hover:bg-orange-50
                  shadow-lg hover:shadow-xl ${TRANSITION_SMOOTH} ${HOVER_PRESS}`}
                            >
                                {primaryAction.label}
                            </a>
                        )}
                        {secondaryAction && (
                            <a
                                href={secondaryAction.href ?? "#"}
                                onClick={secondaryAction.onClick}
                                className={`px-6 py-3 rounded-control font-aumovio-bold text-sm
                  ${backgroundImage ? "border-2 border-white/60 text-white hover:bg-white/10" : gradient ? "border-2 border-(--color-gradient-text)/60 text-(--color-gradient-text) hover:bg-(--color-gradient-text)/10" : "border-2 border-black/30 dark:border-white/30 text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10"}
                  ${TRANSITION_SMOOTH} ${HOVER_PRESS}`}
                            >
                                {secondaryAction.label}
                            </a>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}

export default Jumbotron;
