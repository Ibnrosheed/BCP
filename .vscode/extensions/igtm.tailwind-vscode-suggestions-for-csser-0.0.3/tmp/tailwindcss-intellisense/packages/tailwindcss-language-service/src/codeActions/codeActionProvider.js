"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.doCodeActions = void 0;
const diagnosticsProvider_1 = require("../diagnostics/diagnosticsProvider");
const rangesEqual_1 = require("../util/rangesEqual");
const types_1 = require("../diagnostics/types");
const array_1 = require("../util/array");
const provideCssConflictCodeActions_1 = require("./provideCssConflictCodeActions");
const provideInvalidApplyCodeActions_1 = require("./provideInvalidApplyCodeActions");
const provideSuggestionCodeActions_1 = require("./provideSuggestionCodeActions");
async function getDiagnosticsFromCodeActionParams(state, params, document, only) {
    if (!document)
        return [];
    let diagnostics = await (0, diagnosticsProvider_1.doValidate)(state, document, only);
    return params.context.diagnostics
        .map((diagnostic) => {
        return diagnostics.find((d) => {
            return (d.code === diagnostic.code &&
                d.message === diagnostic.message &&
                (0, rangesEqual_1.rangesEqual)(d.range, diagnostic.range));
        });
    })
        .filter(Boolean);
}
async function doCodeActions(state, params, document) {
    if (!state.enabled) {
        return [];
    }
    let diagnostics = await getDiagnosticsFromCodeActionParams(state, params, document, params.context.diagnostics
        .map((diagnostic) => diagnostic.code)
        .filter(Boolean));
    return Promise.all(diagnostics.map((diagnostic) => {
        if ((0, types_1.isInvalidApplyDiagnostic)(diagnostic)) {
            return (0, provideInvalidApplyCodeActions_1.provideInvalidApplyCodeActions)(state, document, diagnostic);
        }
        if ((0, types_1.isCssConflictDiagnostic)(diagnostic)) {
            return (0, provideCssConflictCodeActions_1.provideCssConflictCodeActions)(state, params, diagnostic);
        }
        if ((0, types_1.isInvalidConfigPathDiagnostic)(diagnostic) ||
            (0, types_1.isInvalidTailwindDirectiveDiagnostic)(diagnostic) ||
            (0, types_1.isInvalidScreenDiagnostic)(diagnostic) ||
            (0, types_1.isInvalidVariantDiagnostic)(diagnostic) ||
            (0, types_1.isRecommendedVariantOrderDiagnostic)(diagnostic)) {
            return (0, provideSuggestionCodeActions_1.provideSuggestionCodeActions)(state, params, diagnostic);
        }
        return [];
    }))
        .then(array_1.flatten)
        .then((x) => (0, array_1.dedupeBy)(x, (item) => JSON.stringify(item.edit)));
}
exports.doCodeActions = doCodeActions;
//# sourceMappingURL=codeActionProvider.js.map