"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinWithAnd = void 0;
function joinWithAnd(strings) {
    return strings.reduce((acc, cur, i) => {
        if (i === 0) {
            return cur;
        }
        if (strings.length > 1 && i === strings.length - 1) {
            return `${acc} and ${cur}`;
        }
        return `${acc}, ${cur}`;
    }, '');
}
exports.joinWithAnd = joinWithAnd;
//# sourceMappingURL=joinWithAnd.js.map