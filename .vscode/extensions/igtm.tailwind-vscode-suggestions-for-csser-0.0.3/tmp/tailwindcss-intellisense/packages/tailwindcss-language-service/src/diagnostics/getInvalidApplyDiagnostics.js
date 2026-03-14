"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvalidApplyDiagnostics = void 0;
const find_1 = require("../util/find");
const types_1 = require("./types");
const validateApply_1 = require("../util/validateApply");
async function getInvalidApplyDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.invalidApply;
    if (severity === 'ignore')
        return [];
    const classNames = await (0, find_1.findClassNamesInRange)(state, document, undefined, 'css', false);
    let diagnostics = classNames.map((className) => {
        let result = (0, validateApply_1.validateApply)(state, className.className);
        if (result === null || result.isApplyable === true) {
            return null;
        }
        return {
            code: types_1.DiagnosticKind.InvalidApply,
            severity: severity === 'error'
                ? 1 /* DiagnosticSeverity.Error */
                : 2 /* DiagnosticSeverity.Warning */,
            range: className.range,
            message: result.reason,
            className,
        };
    });
    return diagnostics.filter(Boolean);
}
exports.getInvalidApplyDiagnostics = getInvalidApplyDiagnostics;
//# sourceMappingURL=getInvalidApplyDiagnostics.js.map