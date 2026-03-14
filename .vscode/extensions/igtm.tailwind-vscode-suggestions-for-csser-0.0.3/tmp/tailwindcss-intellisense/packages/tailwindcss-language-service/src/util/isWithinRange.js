"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isWithinRange = void 0;
function isWithinRange(position, range) {
    if (position.line === range.start.line &&
        position.character >= range.start.character) {
        if (position.line === range.end.line &&
            position.character > range.end.character) {
            return false;
        }
        else {
            return true;
        }
    }
    if (position.line === range.end.line &&
        position.character <= range.end.character) {
        if (position.line === range.start.line &&
            position.character < range.end.character) {
            return false;
        }
        else {
            return true;
        }
    }
    if (position.line > range.start.line && position.line < range.end.line) {
        return true;
    }
    return false;
}
exports.isWithinRange = isWithinRange;
//# sourceMappingURL=isWithinRange.js.map