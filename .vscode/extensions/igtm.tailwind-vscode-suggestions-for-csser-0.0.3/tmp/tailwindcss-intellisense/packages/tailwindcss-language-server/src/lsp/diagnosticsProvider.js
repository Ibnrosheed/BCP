"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearDiagnostics = exports.provideDiagnostics = void 0;
const diagnosticsProvider_1 = require("tailwindcss-language-service/src/diagnostics/diagnosticsProvider");
const isExcluded_1 = require("../util/isExcluded");
async function provideDiagnostics(state, document) {
    if (await (0, isExcluded_1.default)(state, document)) {
        clearDiagnostics(state, document);
    }
    else {
        state.editor?.connection.sendDiagnostics({
            uri: document.uri,
            diagnostics: await (0, diagnosticsProvider_1.doValidate)(state, document),
        });
    }
}
exports.provideDiagnostics = provideDiagnostics;
function clearDiagnostics(state, document) {
    state.editor?.connection.sendDiagnostics({
        uri: document.uri,
        diagnostics: [],
    });
}
exports.clearDiagnostics = clearDiagnostics;
//# sourceMappingURL=diagnosticsProvider.js.map