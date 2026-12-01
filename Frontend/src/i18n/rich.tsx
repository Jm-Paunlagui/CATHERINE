import type { ReactNode } from "react";

/**
 * Render `**bold**` and `` `code` `` tokens without parsing HTML or nesting tokens.
 * Unmatched delimiters remain plain text.
 */
export function rich(text: string, opts: { codeClassName?: string } = {}): ReactNode {
    const nodes: ReactNode[] = [];
    let cursor = 0;
    let segmentStart = 0;
    let key = 0;

    while (cursor < text.length) {
        const bold = text.startsWith("**", cursor);
        const code = !bold && text[cursor] === "`";
        if (!bold && !code) {
            cursor += 1;
            continue;
        }

        const marker = bold ? "**" : "`";
        const markerLength = marker.length;
        const contentStart = cursor + markerLength;
        const closeAt = text.indexOf(marker, contentStart);
        if (closeAt < 0 || closeAt === contentStart) {
            cursor += markerLength;
            continue;
        }

        if (segmentStart < cursor) nodes.push(text.slice(segmentStart, cursor));
        const content = text.slice(contentStart, closeAt);
        const tokenKey = key++;
        nodes.push(
            bold ? (
                <strong key={tokenKey}>{content}</strong>
            ) : (
                <code key={tokenKey} className={opts.codeClassName}>
                    {content}
                </code>
            ),
        );
        cursor = closeAt + markerLength;
        segmentStart = cursor;
    }

    if (segmentStart < text.length) nodes.push(text.slice(segmentStart));
    return nodes.length > 0 ? nodes : text;
}
