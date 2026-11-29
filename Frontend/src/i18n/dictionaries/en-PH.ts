/**
 * en-PH — Philippine English. Uses US spelling (the PH standard), so it starts
 * as the en-US wording; override individual keys here where PH usage differs.
 * Kept a separate locale so dates/numbers/currency format with en-PH Intl rules.
 */
import enUS, { type Dictionary } from "./en-US";

const enPH: Dictionary = {
    ...enUS,
    meta: { ...enUS.meta },
};

export default enPH;
