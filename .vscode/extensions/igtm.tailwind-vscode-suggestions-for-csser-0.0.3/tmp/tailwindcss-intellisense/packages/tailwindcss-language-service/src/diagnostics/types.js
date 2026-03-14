"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRecommendedVariantOrderDiagnostic = exports.isInvalidTailwindDirectiveDiagnostic = exports.isInvalidConfigPathDiagnostic = exports.isInvalidVariantDiagnostic = exports.isInvalidScreenDiagnostic = exports.isInvalidApplyDiagnostic = exports.isCssConflictDiagnostic = exports.DiagnosticKind = void 0;
var DiagnosticKind;
(function (DiagnosticKind) {
    DiagnosticKind["CssConflict"] = "cssConflict";
    DiagnosticKind["InvalidApply"] = "invalidApply";
    DiagnosticKind["InvalidScreen"] = "invalidScreen";
    DiagnosticKind["InvalidVariant"] = "invalidVariant";
    DiagnosticKind["InvalidConfigPath"] = "invalidConfigPath";
    DiagnosticKind["InvalidTailwindDirective"] = "invalidTailwindDirective";
    DiagnosticKind["RecommendedVariantOrder"] = "recommendedVariantOrder";
})(DiagnosticKind || (exports.DiagnosticKind = DiagnosticKind = {}));
function isCssConflictDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.CssConflict;
}
exports.isCssConflictDiagnostic = isCssConflictDiagnostic;
function isInvalidApplyDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.InvalidApply;
}
exports.isInvalidApplyDiagnostic = isInvalidApplyDiagnostic;
function isInvalidScreenDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.InvalidScreen;
}
exports.isInvalidScreenDiagnostic = isInvalidScreenDiagnostic;
function isInvalidVariantDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.InvalidVariant;
}
exports.isInvalidVariantDiagnostic = isInvalidVariantDiagnostic;
function isInvalidConfigPathDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.InvalidConfigPath;
}
exports.isInvalidConfigPathDiagnostic = isInvalidConfigPathDiagnostic;
function isInvalidTailwindDirectiveDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.InvalidTailwindDirective;
}
exports.isInvalidTailwindDirectiveDiagnostic = isInvalidTailwindDirectiveDiagnostic;
function isRecommendedVariantOrderDiagnostic(diagnostic) {
    return diagnostic.code === DiagnosticKind.RecommendedVariantOrder;
}
exports.isRecommendedVariantOrderDiagnostic = isRecommendedVariantOrderDiagnostic;
//# sourceMappingURL=types.js.map