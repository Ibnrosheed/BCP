"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.provideSuggestionCodeActions = void 0;
function provideSuggestionCodeActions(_state, params, diagnostic) {
    return diagnostic.suggestions.map((suggestion) => ({
        title: `Replace with '${suggestion}'`,
        kind: 'quickfix',
        diagnostics: [diagnostic],
        edit: {
            changes: {
                [params.textDocument.uri]: [
                    {
                        range: diagnostic.range,
                        newText: suggestion,
                    },
                ],
            },
        },
    }));
}
exports.provideSuggestionCodeActions = provideSuggestionCodeActions;
//# sourceMappingURL=provideSuggestionCodeActions.js.map