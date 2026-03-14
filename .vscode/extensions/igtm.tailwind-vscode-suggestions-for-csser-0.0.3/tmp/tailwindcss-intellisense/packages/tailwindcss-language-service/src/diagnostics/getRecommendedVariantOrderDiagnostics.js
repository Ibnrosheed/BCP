"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRecommendedVariantOrderDiagnostics = void 0;
const types_1 = require("./types");
const find_1 = require("../util/find");
const jit = require("../util/jit");
const getVariantsFromClassName_1 = require("../util/getVariantsFromClassName");
const array_1 = require("../util/array");
const semver = require("../util/semver");
async function getRecommendedVariantOrderDiagnostics(state, document, settings) {
    if (!state.jit)
        return [];
    if (semver.gte(state.version, '2.99.0'))
        return [];
    let severity = settings.tailwindCSS.lint.recommendedVariantOrder;
    if (severity === 'ignore')
        return [];
    let diagnostics = [];
    const classLists = await (0, find_1.findClassListsInDocument)(state, document);
    classLists.forEach((classList) => {
        const classNames = (0, find_1.getClassNamesInClassList)(classList, state.blocklist);
        classNames.forEach((className) => {
            let { rules } = jit.generateRules(state, [className.className]);
            if (rules.length === 0) {
                return;
            }
            let order = state.jitContext.variantOrder ?? state.jitContext.offsets.variantOffsets;
            let { variants, offset } = (0, getVariantsFromClassName_1.getVariantsFromClassName)(state, className.className);
            let sortedVariants = [...variants].sort((a, b) => jit.bigSign(order.get(b) - order.get(a)));
            if (!(0, array_1.equalExact)(variants, sortedVariants)) {
                diagnostics.push({
                    code: types_1.DiagnosticKind.RecommendedVariantOrder,
                    suggestions: [
                        [...sortedVariants, className.className.substr(offset)].join(state.separator),
                    ],
                    range: className.range,
                    severity: severity === 'error'
                        ? 1 /* DiagnosticSeverity.Error */
                        : 2 /* DiagnosticSeverity.Warning */,
                    message: 'Variants are not in the recommended order, which may cause unexpected CSS output.',
                });
            }
        });
    });
    return diagnostics;
}
exports.getRecommendedVariantOrderDiagnostics = getRecommendedVariantOrderDiagnostics;
//# sourceMappingURL=getRecommendedVariantOrderDiagnostics.js.map