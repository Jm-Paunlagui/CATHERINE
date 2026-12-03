/**
 * exceljs-no-eval-loader — ported from the Vite `exceljs-no-eval` plugin.
 *
 * exceljs' bundled regenerator-runtime ends with
 *   Function("r", "regeneratorRuntime = r")(runtime)
 * which throws EvalError at module init under the IIS CSP (script-src without
 * 'unsafe-eval'). Rewrite it to a plain global assignment. The post-build
 * verifier (build/verify-export.ts) fails the build if the call survives.
 * Do NOT "fix" this by adding 'unsafe-eval' to the CSP.
 */
const EVAL_CALL = /Function\(\s*(["'`])r\1\s*,\s*(["'`])regeneratorRuntime\s*=\s*r\2\s*\)\(\s*([A-Za-z_$][\w$]*)\s*\)/g;

module.exports = function exceljsNoEval(source) {
    return source.replace(EVAL_CALL, "globalThis.regeneratorRuntime = $3");
};
