/**
 * ChangelogForm.jsx — shared create / edit form body for a changelog entry.
 *
 * Stage is not chosen here — it is owned by the Release Control and derived
 * from the (pre-filled) version, which stays freely editable.
 */

import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { Textarea } from "@/components/forms/Textarea";
import { Datepicker } from "@/components/ui/Datepicker";

import { BASE_COLOR_TEXT } from "@/assets/styles/pre-set-styles";

import type { ChangelogFormState, ChangelogFormField } from "@/features/support/changelog/changelog.hook";
import { typeOptions } from "@/features/support/changelog/components/shared/changelogMeta";
import type { ChangelogText, ChangelogTypeLabels } from "@/features/support/changelog/i18n/en-US";

/**
 * Parses a "YYYY-MM-DD" string to a local Date (avoids UTC midnight shift).
 * Returns null for empty / invalid strings.
 */
function parseDateString(iso: string): Date | null {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

/** Props for {@link ChangelogForm}. */
export interface ChangelogFormProps {
    form: ChangelogFormState;
    onChange: (field: ChangelogFormField, value: string) => void;
    text: ChangelogText["form"];
    typeLabels: ChangelogTypeLabels;
}

export function ChangelogForm({ form, onChange, text, typeLabels }: ChangelogFormProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label={text.type} options={typeOptions(typeLabels)} value={form.type} onChange={(v) => onChange("type", v)} fixed />
                <Datepicker label={text.displayDate} value={parseDateString(form.displayDate)} onChange={(date) => onChange("displayDate", date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "")} placeholder={text.datePlaceholder} />
            </div>
            <Input label={text.version} name="version" value={form.version} onChange={(e) => onChange("version", e.target.value)} required />
            <Input label={text.title} name="title" value={form.title} onChange={(e) => onChange("title", e.target.value)} required />
            <Input label={text.message} name="message" value={form.message} onChange={(e) => onChange("message", e.target.value)} required />
            <div className="space-y-2">
                <Textarea label={text.whatChanged} name="whatChanged" value={form.whatChanged} onChange={(e) => onChange("whatChanged", e.target.value)} rows={6} />
                <p className={`text-xs pl-1 ${BASE_COLOR_TEXT} opacity-50`}>
                    {text.hintLead}
                    <span className="font-mono font-semibold">{text.hintEmphasis}</span>
                    {text.hintTail}
                </p>
            </div>
            <Input label={text.authors} name="authors" placeholder={text.authorsPlaceholder} value={form.authors} onChange={(e) => onChange("authors", e.target.value)} />
            <Input label={text.coAuthors} name="coAuthors" placeholder={text.coAuthorsPlaceholder} value={form.coAuthors} onChange={(e) => onChange("coAuthors", e.target.value)} />
        </div>
    );
}

export default ChangelogForm;
