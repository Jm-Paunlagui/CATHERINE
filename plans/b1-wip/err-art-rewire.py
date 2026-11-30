import re
F = "src/views/errors/ClientErrorResponses.tsx"
s = open(F).read()

# 1. drop round2 helper + its doc
s, n = re.subn(r"\n/\*\*\n \* Rounds trig-derived SVG coordinates.*?\*/\nconst round2 = [^\n]*\n", "\n", s, flags=re.S)
assert n == 1, "round2"

# 2. import ErrorArt type
s = s.replace('import { consumeErrorPagePayload, type ErrorPagePayload } from "@/utils/storage";',
              'import { consumeErrorPagePayload, type ErrorPagePayload } from "@/utils/storage";\nimport type { ErrorArt } from "@/views/errors/art/types";', 1)

# 3. ErrorPageProps
old = "    /** Overrides the lead paragraph (server text in router state / the stash still wins). */\n    subtitle?: string;\n}"
assert old in s
s = s.replace(old, "    /** Overrides the lead paragraph (server text in router state / the stash still wins). */\n    subtitle?: string;\n    /** Server-rendered decor + illustration (see `@/views/errors/art`). Absent = no art. */\n    art?: ErrorArt;\n}", 1)

# 4. signatures
s, n = re.subn(r"\{ title: titleProp, subtitle: subtitleProp \}: ErrorPageProps = \{\}", "{ title: titleProp, subtitle: subtitleProp, art }: ErrorPageProps = {}", s)
print("sigs", n)
s, n = re.subn(r"\{ title: titleProp, subtitle: subtitleProp, retryAfter: retryAfterProp, requestId: requestIdProp \}: TooManyRequestsProps", "{ title: titleProp, subtitle: subtitleProp, art, retryAfter: retryAfterProp, requestId: requestIdProp }: TooManyRequestsProps", s)
print("429 sig", n)

# 5. usages
pairs = [
 ("illustration={<BadRequestIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<UnauthorizedIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<PageNotFoundIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<LoginTimeOutIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<InvalidTokenIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<TooManyRequestsIllustration />}", "illustration={art?.illustration}"),
 ("illustration={<SignatureMismatchIllustration />}", "illustration={art?.illustration}"),
]
for a, b in pairs:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
s, n = re.subn(r"leftDecor=\{<(?:Terminal|Vault|Space|Time|Circuit|Queue|Seal|Server)LeftDecor />\}", "leftDecor={art?.left}", s)
print("left", n)
s, n = re.subn(r"rightDecor=\{<(?:Terminal|Vault|Space|Time|Circuit|Queue|Seal)RightDecor />\}", "rightDecor={art?.right}", s)
print("right", n)
open(F, "w").write(s)
