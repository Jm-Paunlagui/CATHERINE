base = "/Users/carolnicole/WebAndCloudDevelopment/CATHERINE/.claude/worktrees/agent-a217215717d5a7134/Frontend/src/features/support/changelog/components/"


def edit(name, pairs):
    p = base + name
    s = open(p, encoding="utf8").read()
    for old, new in pairs:
        assert s.count(old) == 1, (name, old, s.count(old))
        s = s.replace(old, new)
    open(p, "w", encoding="utf8").write(s)


TI = 'import type { ChangelogText } from "@/features/support/changelog/i18n/en-US";\n'

# ── Form
edit("ChangelogForm.tsx", [
    ('import { TYPE_OPTIONS } from "@/features/support/changelog/components/shared/changelogMeta";\n',
     'import { TYPE_OPTIONS } from "@/features/support/changelog/components/shared/changelogMeta";\n' + TI),
    ("    onChange: (field: ChangelogFormField, value: string) => void;\n}",
     "    onChange: (field: ChangelogFormField, value: string) => void;\n    text: ChangelogText[\"form\"];\n}"),
    ("export function ChangelogForm({ form, onChange }:", "export function ChangelogForm({ form, onChange, text }:"),
    ('<Select label="Type"', '<Select label={text.type}'),
    ('label="Display Date"', 'label={text.displayDate}'),
    ('placeholder="Pick a date"', 'placeholder={text.datePlaceholder}'),
    ('label="Version"', 'label={text.version}'),
    ('label="Title"', 'label={text.title}'),
    ('label="Message"', 'label={text.message}'),
    ('label="What Changed"', 'label={text.whatChanged}'),
    ('One item per line. Indent nested items with <span className="font-mono font-semibold">2 spaces</span> to create sub-bullets.',
     '{text.hintLead}<span className="font-mono font-semibold">{text.hintEmphasis}</span>{text.hintTail}'),
    ('label="Authors (comma-separated)" name="authors" placeholder="e.g. John Moises Paunlagui, Adrian Parco"',
     'label={text.authors} name="authors" placeholder={text.authorsPlaceholder}'),
    ('label="Co-authors (comma-separated)" name="coAuthors" placeholder="e.g. Skyler Clyde, Mark Angelo"',
     'label={text.coAuthors} name="coAuthors" placeholder={text.coAuthorsPlaceholder}'),
])

# ── Nav
edit("DateJourneyNav.tsx", [
    ('import { formatDisplayDate,', TI + 'import { formatText } from "@/i18n/format";\nimport { formatDisplayDate,'),
    ("function DateRailItem({ group, active, onSelect }: { group: DateGroup; active: boolean; onSelect: (date: string) => void }) {",
     "function DateRailItem({ group, active, onSelect, text }: { group: DateGroup; active: boolean; onSelect: (date: string) => void; text: ChangelogText[\"nav\"] }) {"),
    ('{formatRailWeekday(group.date)} · {group.count} release{group.count !== 1 ? "s" : ""}',
     '{formatRailWeekday(group.date)} · {formatText(group.count !== 1 ? text.releaseMany : text.releaseOne, { count: group.count })}'),
    ("export function DateJourneyNav({ hook }: { hook: UseChangelogResult }) {",
     "export function DateJourneyNav({ hook, text }: { hook: UseChangelogResult; text: ChangelogText[\"nav\"] }) {"),
    ('aria-label="Release notes by date"', 'aria-label={text.landmark}'),
    ('>Release Notes</span>', '>{text.heading}</span>'),
    ('{hook.totalReleases} release{hook.totalReleases !== 1 ? "s" : ""} across {dateGroups.length} date{dateGroups.length !== 1 ? "s" : ""}',
     '{formatText(text.tally, {\n                    releases: formatText(hook.totalReleases !== 1 ? text.releaseMany : text.releaseOne, { count: hook.totalReleases }),\n                    dates: formatText(dateGroups.length !== 1 ? text.dateMany : text.dateOne, { count: dateGroups.length }),\n                })}'),
    ('placeholder="Search date or version…"', 'placeholder={text.searchPlaceholder}'),
    ('No dates match “{dateQuery}”.', '{formatText(text.noMatch, { query: dateQuery })}'),
    ("onSelect={selectDate} />", "onSelect={selectDate} text={text} />"),
])

# ── Panel
edit("DateJourneyPanel.tsx", [
    ('import { formatDisplayDate,', TI + 'import { formatText } from "@/i18n/format";\nimport { formatDisplayDate,'),
    ("function AuthorList({ authors, coAuthors }: { authors?: string[]; coAuthors?: string[] }) {",
     "function AuthorList({ authors, coAuthors, text }: { authors?: string[]; coAuthors?: string[]; text: ChangelogText[\"panel\"] }) {"),
    ('<span className="font-semibold opacity-75">By:</span>', '<span className="font-semibold opacity-75">{text.by}</span>'),
    ('<span className="font-semibold opacity-75">Co-authors:</span>', '<span className="font-semibold opacity-75">{text.coAuthors}</span>'),
    ("function EntryActions({ entry, isSuperAdmin, onEdit, onDelete }: { entry: ChangelogEntryData; isSuperAdmin: boolean; onEdit: (entry: ChangelogEntryData) => void; onDelete: (entry: ChangelogEntryData) => void }) {",
     "function EntryActions({ entry, isSuperAdmin, onEdit, onDelete, text }: { entry: ChangelogEntryData; isSuperAdmin: boolean; onEdit: (entry: ChangelogEntryData) => void; onDelete: (entry: ChangelogEntryData) => void; text: ChangelogText[\"panel\"] }) {"),
    ('aria-label="Edit entry"', 'aria-label={text.editEntry}'),
    ('aria-label="Delete entry"', 'aria-label={text.deleteEntry}'),
    ("function WhatChangedSection({ items }: { items?: WhatChangedItem[] }) {",
     "function WhatChangedSection({ items, text }: { items?: WhatChangedItem[]; text: ChangelogText[\"panel\"] }) {"),
    ('{open ? "Hide changes" : `${items.length} change${items.length !== 1 ? "s" : ""}`}',
     '{open ? text.hideChanges : formatText(items.length !== 1 ? text.changeMany : text.changeOne, { count: items.length })}'),
    ("function ChangelogEntry({ entry, showLine, isSuperAdmin, onEdit, onDelete }: { entry: ChangelogEntryData; showLine: boolean; isSuperAdmin: boolean; onEdit: (entry: ChangelogEntryData) => void; onDelete: (entry: ChangelogEntryData) => void }) {",
     "function ChangelogEntry({ entry, showLine, isSuperAdmin, onEdit, onDelete, text }: { entry: ChangelogEntryData; showLine: boolean; isSuperAdmin: boolean; onEdit: (entry: ChangelogEntryData) => void; onDelete: (entry: ChangelogEntryData) => void; text: ChangelogText[\"panel\"] }) {"),
    ("<EntryActions entry={entry} isSuperAdmin={isSuperAdmin} onEdit={onEdit} onDelete={onDelete} />",
     "<EntryActions entry={entry} isSuperAdmin={isSuperAdmin} onEdit={onEdit} onDelete={onDelete} text={text} />"),
    ("<WhatChangedSection items={entry.whatChanged} />", "<WhatChangedSection items={entry.whatChanged} text={text} />"),
    ("<AuthorList authors={entry.authors} coAuthors={entry.coAuthors} />", "<AuthorList authors={entry.authors} coAuthors={entry.coAuthors} text={text} />"),
    ("function JourneySteps({ olderDate, newerDate, onSelect }: { olderDate: string | null; newerDate: string | null; onSelect: (date: string) => void }) {",
     "function JourneySteps({ olderDate, newerDate, onSelect, text }: { olderDate: string | null; newerDate: string | null; onSelect: (date: string) => void; text: ChangelogText[\"panel\"] }) {"),
    ('{direction === "older" ? "Older" : "Newer"}', '{direction === "older" ? text.older : text.newer}'),
    ("export function DateJourneyPanel({ hook }: { hook: UseChangelogResult }) {",
     "export function DateJourneyPanel({ hook, text }: { hook: UseChangelogResult; text: ChangelogText[\"panel\"] }) {"),
    ("No changelog entries yet.", "{text.empty}"),
    ('{activeGroup.count} release{activeGroup.count !== 1 ? "s" : ""} shipped this day',
     '{formatText(activeGroup.count !== 1 ? text.shippedMany : text.shippedOne, { count: activeGroup.count })}'),
    ("onEdit={hook.openEdit} onDelete={hook.openDelete} />", "onEdit={hook.openEdit} onDelete={hook.openDelete} text={text} />"),
    ("onSelect={selectDate} />\n        </div>", "onSelect={selectDate} text={text} />\n        </div>"),
])

# ── Release
edit("ReleaseControl.tsx", [
    ('import { StageBadge, VersionBadge }', TI + 'import { formatText } from "@/i18n/format";\nimport { StageBadge, VersionBadge }'),
    ('const BUMP_OPTIONS: ReadonlyArray<{ bump: ReleaseBump; label: string }> = [\n    { bump: "patch", label: "Patch" },\n    { bump: "minor", label: "Minor" },\n    { bump: "major", label: "Major" },\n];',
     'const BUMP_ORDER: readonly ReleaseBump[] = ["patch", "minor", "major"];'),
    ("export function ReleaseControl({ hook }: { hook: UseChangelogResult }) {",
     "export function ReleaseControl({ hook, text }: { hook: UseChangelogResult; text: ChangelogText[\"release\"] }) {"),
    (">Release Control</span>", ">{text.heading}</span>"),
    (">No release in flight</span>", ">{text.noRelease}</span>"),
    ('{STAGE_META[s].short || "GA"}', '{STAGE_META[s].short || text.ga}'),
    ("Promote to {STAGE_META[nextStage].label}", "{formatText(text.promote, { stage: STAGE_META[nextStage].label })}"),
    ("Cut {rs?.core} to Stable", "{formatText(text.cut, { version: rs?.core ?? \"\" })}"),
    (">Open next cycle:</span>", ">{text.openNext}</span>"),
    ("{BUMP_OPTIONS.map((b) => (\n                            <Button key={b.bump} variant=\"ghost\" size=\"sm\" onClick={() => hook.openReleaseDraft(drafts.open?.[b.bump])}>\n                                {b.label}",
     "{BUMP_ORDER.map((bump) => (\n                            <Button key={bump} variant=\"ghost\" size=\"sm\" onClick={() => hook.openReleaseDraft(drafts.open?.[bump])}>\n                                {text[bump]}"),
    ('{!rs?.hasTarget || stage === "stable" ? "No cycle in flight — open one to start logging changes. Every action opens an entry you review before it’s written." : stage === "rc" ? "Release candidate — review and cut to stable when ready. A new fix is just a new entry at rc." : "Promote when this stage is ready. Each action opens a pre-filled entry you review before saving."}',
     '{!rs?.hasTarget || stage === "stable" ? text.hintNoCycle : stage === "rc" ? text.hintRc : text.hintDefault}'),
])
