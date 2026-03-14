"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.provideCssConflictCodeActions = void 0;
const joinWithAnd_1 = require("../util/joinWithAnd");
const removeRangesFromString_1 = require("../util/removeRangesFromString");
async function provideCssConflictCodeActions(_state, params, diagnostic) {
    return [
        {
            title: `Delete ${(0, joinWithAnd_1.joinWithAnd)(diagnostic.otherClassNames.map((otherClassName) => `'${otherClassName.className}'`))}`,
            kind: 'quickfix',
            diagnostics: [diagnostic],
            edit: {
                changes: {
                    [params.textDocument.uri]: [
                        {
                            range: diagnostic.className.classList.range,
                            newText: (0, removeRangesFromString_1.removeRangesFromString)(diagnostic.className.classList.classList, diagnostic.otherClassNames.map((otherClassName) => otherClassName.relativeRange)),
                        },
                    ],
                },
            },
        },
    ];
}
exports.provideCssConflictCodeActions = provideCssConflictCodeActions;
//# sourceMappingURL=provideCssConflictCodeActions.js.map