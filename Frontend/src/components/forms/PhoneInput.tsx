/**
 * PhoneInput — International phone number input with country code.
 *
 * Props:
 *   value, onChange — combined "+63 912 345 6789" string
 *   label, error, disabled, size, placeholder
 *   countryCode — default '+63'
 */
import { useState, type ReactNode } from "react";
import { FIELD_BORDER, FIELD_BORDER_ERROR, FIELD_FOCUS_WITHIN, FIELD_FOCUS_WITHIN_ERROR } from "@/assets/styles/pre-set-styles";

const CODES = [
    { flag: "🇵🇭", code: "+63", country: "PH" },
    { flag: "🇺🇸", code: "+1", country: "US" },
    { flag: "🇬🇧", code: "+44", country: "GB" },
    { flag: "🇦🇺", code: "+61", country: "AU" },
    { flag: "🇨🇦", code: "+1", country: "CA" },
    { flag: "🇯🇵", code: "+81", country: "JP" },
    { flag: "🇸🇬", code: "+65", country: "SG" },
];

export interface PhoneInputProps {
    value?: string;
    onChange?: (value: string) => void;
    label?: ReactNode;
    error?: ReactNode;
    disabled?: boolean;
    size?: "sm" | "md" | "lg";
    placeholder?: string;
    countryCode?: string;
}

export function PhoneInput({ value = "", onChange, label, error, disabled = false, size = "md", placeholder = "912 345 6789", countryCode = "+63" }: PhoneInputProps) {
    const [cc, setCc] = useState(countryCode);
    const num = value.startsWith(cc) ? value.slice(cc.length).trim() : value;

    const emit = (country: string, number: string) => onChange?.(`${country} ${number}`.trim());

    const SZ: Record<string, string> = {
        sm: "py-2 text-xs",
        md: "py-2 text-sm",
        lg: "py-3 text-base",
    };

    return (
        <div className="font-aumovio">
            {label && <label className="block text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm">{label}</label>}
            <div
                className={`flex rounded-control border overflow-hidden bg-white dark:bg-(--bg-surface-2)
        ${error ? `${FIELD_BORDER_ERROR} ${FIELD_FOCUS_WITHIN_ERROR}` : `${FIELD_BORDER} ${FIELD_FOCUS_WITHIN}`}`}
            >
                <select
                    value={cc}
                    onChange={(e) => {
                        setCc(e.target.value);
                        emit(e.target.value, num);
                    }}
                    disabled={disabled}
                    className={`bg-grey-50 dark:bg-(--bg-surface-3) text-sm font-aumovio-bold
            border-r border-grey-200 dark:border-grey-700 px-2 focus:outline-none
            text-black/80 dark:text-white/80 cursor-pointer ${SZ[size] ?? SZ.md}`}
                >
                    {CODES.map((c) => (
                        <option key={c.country} value={c.code}>
                            {c.flag} {c.code}
                        </option>
                    ))}
                </select>
                <input
                    type="tel"
                    value={num}
                    placeholder={placeholder}
                    disabled={disabled}
                    onChange={(e) => emit(cc, e.target.value)}
                    className={`flex-1 px-3 font-aumovio bg-transparent text-black/85 dark:text-white/85
            placeholder-grey-400 focus:outline-none ${SZ[size] ?? SZ.md}`}
                />
            </div>
            {error && <p className="mt-stack-xs text-xs text-(--danger-foreground) font-aumovio-bold">{error}</p>}
        </div>
    );
}

export default PhoneInput;
