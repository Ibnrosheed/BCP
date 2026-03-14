"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.naturalExpand = void 0;
function naturalExpand(value, total) {
    let length = typeof total === 'number' ? total.toString().length : 8;
    return ('0'.repeat(length) + value).slice(-length);
}
exports.naturalExpand = naturalExpand;
//# sourceMappingURL=naturalExpand.js.map