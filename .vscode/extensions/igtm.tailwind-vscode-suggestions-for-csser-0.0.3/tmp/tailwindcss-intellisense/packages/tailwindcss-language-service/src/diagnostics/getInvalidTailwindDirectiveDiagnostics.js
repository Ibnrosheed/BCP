"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvalidTailwindDirectiveDiagnostics = void 0;
const types_1 = require("./types");
const css_1 = require("../util/css");
const getLanguageBoundaries_1 = require("../util/getLanguageBoundaries");
const find_1 = require("../util/find");
const semver = require("../util/semver");
const closest_1 = require("../util/closest");
const absoluteRange_1 = require("../util/absoluteRange");
const doc_1 = require("../util/doc");
const languages_1 = require("../util/languages");
function getInvalidTailwindDirectiveDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.invalidTailwindDirective;
    if (severity === 'ignore')
        return [];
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
    let regex;
    if ((0, languages_1.isSemicolonlessCssLanguage)(document.languageId, state.editor?.userLanguages)) {
        regex = /(?:\s|^)@tailwind\s+(?<value>[^\r\n]+)/g;
    }
    else {
        regex = /(?:\s|^)@tailwind\s+(?<value>[^;]+)/g;
    }
    let hasVariantsDirective = state.jit && semver.gte(state.version, '2.1.99');
    ranges.forEach((range) => {
        let text = (0, doc_1.getTextWithoutComments)(document, 'css', range);
        let matches = (0, find_1.findAll)(regex, text);
        let valid = [
            'utilities',
            'components',
            'screens',
            semver.gte(state.version, '1.0.0-beta.1') ? 'base' : 'preflight',
            hasVariantsDirective && 'variants',
        ].filter(Boolean);
        let suggestable = valid;
        if (hasVariantsDirective) {
            // Don't suggest `screens`, because it's deprecated
            suggestable = suggestable.filter((value) => value !== 'screens');
        }
        matches.forEach((match) => {
            if (valid.includes(match.groups.value)) {
                return null;
            }
            let message = `'${match.groups.value}' is not a valid value.`;
            let suggestions = [];
            if (match.groups.value === 'preflight') {
                suggestions.push('base');
                message += ` Did you mean 'base'?`;
            }
            else {
                let suggestion = (0, closest_1.closest)(match.groups.value, suggestable);
                if (suggestion) {
                    suggestions.push(suggestion);
                    message += ` Did you mean '${suggestion}'?`;
                }
            }
            diagnostics.push({
                code: types_1.DiagnosticKind.InvalidTailwindDirective,
                range: (0, absoluteRange_1.absoluteRange)({
                    start: (0, find_1.indexToPosition)(text, match.index + match[0].length - match.groups.value.length),
                    end: (0, find_1.indexToPosition)(text, match.index + match[0].length),
                }, range),
                severity: severity === 'error'
                    ? 1 /* DiagnosticSeverity.Error */
                    : 2 /* DiagnosticSeverity.Warning */,
                message,
                suggestions,
            });
        });
    });
    return diagnostics;
}
exports.getInvalidTailwindDirectiveDiagnostics = getInvalidTailwindDirectiveDiagnostics;
//# sourceMappingURL=getInvalidTailwindDirectiveDiagnostics.js.map