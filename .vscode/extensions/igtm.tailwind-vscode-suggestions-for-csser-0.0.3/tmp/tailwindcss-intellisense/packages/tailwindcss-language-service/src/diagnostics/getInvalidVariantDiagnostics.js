"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvalidVariantDiagnostics = void 0;
const types_1 = require("./types");
const css_1 = require("../util/css");
const getLanguageBoundaries_1 = require("../util/getLanguageBoundaries");
const find_1 = require("../util/find");
const closest_1 = require("../util/closest");
const absoluteRange_1 = require("../util/absoluteRange");
const semver = require("../util/semver");
const doc_1 = require("../util/doc");
function getInvalidVariantDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.invalidVariant;
    if (severity === 'ignore')
        return [];
    if (semver.gte(state.version, '2.99.0')) {
        return [];
    }
    let diagnostics = [];
    let ranges = [];
    if ((0, css_1.isCssDoc)(state, document)) {
        ranges.push(undefined);
    }
    else {
        let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, document);
        if (!boundaries)
            return [];
        ranges.push(...boundaries.filter((b) => b.type === 'css').map(({ range }) => range));
    }
    let possibleVariants = state.variants.flatMap((variant) => {
        if (variant.values.length) {
            return variant.values.map((value) => value === 'DEFAULT' ? variant.name : `${variant.name}${variant.hasDash ? '-' : ''}${value}`);
        }
        return [variant.name];
    });
    if (state.jit) {
        possibleVariants.unshift('responsive');
        possibleVariants = possibleVariants.filter((v) => !state.screens.includes(v));
    }
    ranges.forEach((range) => {
        let text = (0, doc_1.getTextWithoutComments)(document, 'css', range);
        let matches = (0, find_1.findAll)(/(?:\s|^)@variants\s+(?<variants>[^{]+)/g, text);
        matches.forEach((match) => {
            let variants = match.groups.variants.split(/(\s*,\s*)/);
            let listStartIndex = match.index + match[0].length - match.groups.variants.length;
            for (let i = 0; i < variants.length; i += 2) {
                let variant = variants[i].trim();
                if (possibleVariants.includes(variant)) {
                    continue;
                }
                let message = `The variant '${variant}' does not exist.`;
                let suggestions = [];
                let suggestion = (0, closest_1.closest)(variant, possibleVariants);
                if (suggestion) {
                    suggestions.push(suggestion);
                    message += ` Did you mean '${suggestion}'?`;
                }
                let variantStartIndex = listStartIndex + variants.slice(0, i).join('').length;
                diagnostics.push({
                    code: types_1.DiagnosticKind.InvalidVariant,
                    range: (0, absoluteRange_1.absoluteRange)({
                        start: (0, find_1.indexToPosition)(text, variantStartIndex),
                        end: (0, find_1.indexToPosition)(text, variantStartIndex + variant.length),
                    }, range),
                    severity: severity === 'error'
                        ? 1 /* DiagnosticSeverity.Error */
                        : 2 /* DiagnosticSeverity.Warning */,
                    message,
                    suggestions,
                });
            }
        });
    });
    return diagnostics;
}
exports.getInvalidVariantDiagnostics = getInvalidVariantDiagnostics;
//# sourceMappingURL=getInvalidVariantDiagnostics.js.map