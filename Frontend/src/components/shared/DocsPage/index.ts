/**
 * DocsPage — barrel export.
 *
 * Two-column reading shell (article + sticky "On This Page" rail) and the
 * scroll-spy hook that drives the rail's active state.
 */

export { DocShell } from "@/components/shared/DocsPage/DocShell";
export { useScrollSpy } from "@/components/shared/DocsPage/useScrollSpy";
export { CodeBlock } from "@/components/shared/DocsPage/CodeBlock";
export { Callout } from "@/components/shared/DocsPage/Callout";
export { DefRow } from "@/components/shared/DocsPage/DefRow";
export { WhereToGoNext } from "@/components/shared/DocsPage/WhereToGoNext";

export type { DocShellProps } from "@/components/shared/DocsPage/DocShell";
export type { ScrollSpySection, UseScrollSpyOptions } from "@/components/shared/DocsPage/useScrollSpy";
export type { CodeBlockProps } from "@/components/shared/DocsPage/CodeBlock";
export type { CalloutProps, CalloutTone } from "@/components/shared/DocsPage/Callout";
export type { DefRowProps } from "@/components/shared/DocsPage/DefRow";
export type { WhereToGoNextProps, WhereToGoNextItem } from "@/components/shared/DocsPage/WhereToGoNext";
