"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.absoluteRange = void 0;
function absoluteRange(range, reference) {
    return {
        start: {
            line: (reference?.start.line || 0) + range.start.line,
            character: (range.end.line === 0 ? reference?.start.character || 0 : 0) +
                range.start.character,
        },
        end: {
            line: (reference?.start.line || 0) + range.end.line,
            character: (range.end.line === 0 ? reference?.start.character || 0 : 0) +
                range.end.character,
        },
    };
}
exports.absoluteRange = absoluteRange;
//# sourceMappingURL=absoluteRange.js.map