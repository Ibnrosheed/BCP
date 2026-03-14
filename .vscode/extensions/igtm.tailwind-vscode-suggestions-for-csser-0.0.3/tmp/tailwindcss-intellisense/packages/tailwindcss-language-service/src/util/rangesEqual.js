"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rangesEqual = void 0;
function rangesEqual(a, b) {
    return (a.start.line === b.start.line &&
        a.start.character === b.start.character &&
        a.end.line === b.end.line &&
        a.end.character === b.end.character);
}
exports.rangesEqual = rangesEqual;
//# sourceMappingURL=rangesEqual.js.map