"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.doValidate = void 0;
const types_1 = require("./types");
const getCssConflictDiagnostics_1 = require("./getCssConflictDiagnostics");
const getInvalidApplyDiagnostics_1 = require("./getInvalidApplyDiagnostics");
const getInvalidScreenDiagnostics_1 = require("./getInvalidScreenDiagnostics");
const getInvalidVariantDiagnostics_1 = require("./getInvalidVariantDiagnostics");
const getInvalidConfigPathDiagnostics_1 = require("./getInvalidConfigPathDiagnostics");
const getInvalidTailwindDirectiveDiagnostics_1 = require("./getInvalidTailwindDirectiveDiagnostics");
const getRecommendedVariantOrderDiagnostics_1 = require("./getRecommendedVariantOrderDiagnostics");
async function doValidate(state, document, only = [
    types_1.DiagnosticKind.CssConflict,
    types_1.DiagnosticKind.InvalidApply,
    types_1.DiagnosticKind.InvalidScreen,
    types_1.DiagnosticKind.InvalidVariant,
    types_1.DiagnosticKind.InvalidConfigPath,
    types_1.DiagnosticKind.InvalidTailwindDirective,
    types_1.DiagnosticKind.RecommendedVariantOrder,
]) {
    const settings = await state.editor.getConfiguration(document.uri);
    return settings.tailwindCSS.validate
        ? [
            ...(only.includes(types_1.DiagnosticKind.CssConflict)
                ? await (0, getCssConflictDiagnostics_1.getCssConflictDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.InvalidApply)
                ? await (0, getInvalidApplyDiagnostics_1.getInvalidApplyDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.InvalidScreen)
                ? (0, getInvalidScreenDiagnostics_1.getInvalidScreenDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.InvalidVariant)
                ? (0, getInvalidVariantDiagnostics_1.getInvalidVariantDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.InvalidConfigPath)
                ? (0, getInvalidConfigPathDiagnostics_1.getInvalidConfigPathDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.InvalidTailwindDirective)
                ? (0, getInvalidTailwindDirectiveDiagnostics_1.getInvalidTailwindDirectiveDiagnostics)(state, document, settings)
                : []),
            ...(only.includes(types_1.DiagnosticKind.RecommendedVariantOrder)
                ? await (0, getRecommendedVariantOrderDiagnostics_1.getRecommendedVariantOrderDiagnostics)(state, document, settings)
                : []),
        ]
        : [];
}
exports.doValidate = doValidate;
//# sourceMappingURL=diagnosticsProvider.js.map