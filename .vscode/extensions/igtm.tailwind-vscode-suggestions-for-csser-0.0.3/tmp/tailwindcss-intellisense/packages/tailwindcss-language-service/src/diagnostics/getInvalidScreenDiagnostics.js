"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvalidScreenDiagnostics = void 0;
const types_1 = require("./types");
const css_1 = require("../util/css");
const getLanguageBoundaries_1 = require("../util/getLanguageBoundaries");
const find_1 = require("../util/find");
const closest_1 = require("../util/closest");
const absoluteRange_1 = require("../util/absoluteRange");
const doc_1 = require("../util/doc");
function getInvalidScreenDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.invalidScreen;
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
    ranges.forEach((range) => {
        let text = (0, doc_1.getTextWithoutComments)(document, 'css', range);
        let matches = (0, find_1.findAll)(/(?:\s|^)@screen\s+(?<screen>[^\s{]+)/g, text);
        matches.forEach((match) => {
            if (state.screens.includes(match.groups.screen)) {
                return null;
            }
            let message = `The screen '${match.groups.screen}' does not exist in your theme config.`;
            let suggestions = [];
            let suggestion = (0, closest_1.closest)(match.groups.screen, state.screens);
            if (suggestion) {
                suggestions.push(suggestion);
                message += ` Did you mean '${suggestion}'?`;
            }
            diagnostics.push({
                code: types_1.DiagnosticKind.InvalidScreen,
                range: (0, absoluteRange_1.absoluteRange)({
                    start: (0, find_1.indexToPosition)(text, match.index + match[0].length - match.groups.screen.length),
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
exports.getInvalidScreenDiagnostics = getInvalidScreenDiagnostics;
//# sourceMappingURL=getInvalidScreenDiagnostics.js.map