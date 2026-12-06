"use client";

/**
 * ChatBubble — Message in a chat interface.
 *
 * Props:
 *   message   — string
 *   sender    — { name, avatar?, initials? }
 *   timestamp — string
 *   position  — 'left' | 'right'
 *   status    — 'sent'|'delivered'|'read' (right only)
 *   type      — 'text'|'image'|'file'
 *   imageUrl  — string (when type='image')
 *   fileName  — string (when type='file')
 *   reactions — [{ emoji, count }]
 */
import type { ReactNode } from "react";
import Avatar from "@/components/ui/Avatar";
import { useDictionary } from "@/i18n/LocaleProvider";

const STATUS_ICONS: Record<string, ReactNode> = {
    sent: "✓",
    delivered: "✓✓",
    read: <span className="text-(--blue-foreground)">✓✓</span>,
};

export interface ChatSender {
    name?: string;
    avatar?: string;
    initials?: string;
}

export interface ChatReaction {
    emoji: string;
    count: number;
}

export interface ChatBubbleProps {
    message?: string;
    sender?: ChatSender;
    timestamp?: string;
    position?: "left" | "right";
    /** Delivery status (right-positioned only). */
    status?: "sent" | "delivered" | "read";
    type?: "text" | "image" | "file";
    /** Used when type="image". */
    imageUrl?: string;
    /** Used when type="file". */
    fileName?: string;
    reactions?: ChatReaction[];
}

export function ChatBubble({ message, sender, timestamp, position = "left", status, type = "text", imageUrl, fileName, reactions = [] }: ChatBubbleProps) {
    const dict = useDictionary();
    const isRight = position === "right";

    return (
        <div className={`flex items-end gap-2 font-aumovio ${isRight ? "flex-row-reverse" : "flex-row"}`}>
            {!isRight && <Avatar name={sender?.name} src={sender?.avatar} size="sm" />}
            <div className={`max-w-xs md:max-w-sm lg:max-w-md ${isRight ? "items-end" : "items-start"} flex flex-col gap-1`}>
                {!isRight && sender?.name && <span className="px-1 text-xs text-grey-500 font-aumovio-bold">{sender.name}</span>}
                <div
                    className={`relative rounded-surface px-4 py-3 text-sm leading-relaxed
          ${isRight ? "bg-orange-400 text-(--on-accent-text) rounded-br-micro" : "bg-grey-100 dark:bg-(--bg-surface-3) text-black/85 dark:text-white/85 rounded-bl-micro"}`}
                >
                    {type === "image" && imageUrl && <img src={imageUrl} alt={dict.sharedControls.sharedImage} className="max-w-full mb-1 rounded-control" />}
                    {type === "file" && (
                        <div className="flex items-center gap-2 text-xs">
                            <span className="text-2xl">📎</span>
                            <span className="underline">{fileName}</span>
                        </div>
                    )}
                    {message && <p>{message}</p>}
                </div>
                {reactions.length > 0 && (
                    <div className={`flex gap-1 flex-wrap ${isRight ? "justify-end" : ""}`}>
                        {reactions.map((r, i) => (
                            <span
                                key={i}
                                className="text-xs text-black/80 dark:text-white/80 bg-white dark:bg-(--bg-surface-3) border border-grey-200
                dark:border-grey-600 rounded-full px-1.5 py-1 shadow-sm dark:shadow-black/30"
                            >
                                {r.emoji} {r.count}
                            </span>
                        ))}
                    </div>
                )}
                <div className={`flex items-center gap-1 text-xs text-grey-400 ${isRight ? "flex-row-reverse" : ""}`}>
                    <span>{timestamp}</span>
                    {isRight && status && <span>{STATUS_ICONS[status] ?? STATUS_ICONS.sent}</span>}
                </div>
            </div>
        </div>
    );
}

export default ChatBubble;
