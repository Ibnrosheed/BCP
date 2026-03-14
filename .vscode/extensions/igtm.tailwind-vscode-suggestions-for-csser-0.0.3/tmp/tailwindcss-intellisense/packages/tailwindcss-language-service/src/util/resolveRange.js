"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveRange = void 0;
function resolveRange(range, relativeTo) {
    return {
        start: {
            line: (relativeTo?.start.line || 0) + range.start.line,
            character: (range.end.line === 0 ? relativeTo?.start.character || 0 : 0) +
                range.start.character,
        },
        end: {
            line: (relativeTo?.start.line || 0) + range.end.line,
            character: (range.end.line === 0 ? relativeTo?.start.character || 0 : 0) +
                range.end.character,
        },
    };
}
exports.resolveRange = resolveRange;
//# sourceMappingURL=resolveRange.js.map