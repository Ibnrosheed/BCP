"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.equalExact = exports.equal = exports.flatten = exports.ensureArray = exports.dedupeByRange = exports.dedupeBy = exports.dedupe = void 0;
const rangesEqual_1 = require("./rangesEqual");
function dedupe(arr) {
    return arr.filter((value, index, self) => self.indexOf(value) === index);
}
exports.dedupe = dedupe;
function dedupeBy(arr, transform) {
    return arr.filter((value, index, self) => self.map(transform).indexOf(transform(value)) === index);
}
exports.dedupeBy = dedupeBy;
function dedupeByRange(arr) {
    return arr.filter((classList, classListIndex) => classListIndex === arr.findIndex((c) => (0, rangesEqual_1.rangesEqual)(c.range, classList.range)));
}
exports.dedupeByRange = dedupeByRange;
function ensureArray(value) {
    return Array.isArray(value) ? value : [value];
}
exports.ensureArray = ensureArray;
function flatten(arrays) {
    return [].concat.apply([], arrays);
}
exports.flatten = flatten;
function equal(a, b) {
    if (a === b)
        return true;
    if (a.length !== b.length)
        return false;
    let aSorted = a.concat().sort();
    let bSorted = b.concat().sort();
    for (let i = 0; i < aSorted.length; ++i) {
        if (aSorted[i] !== bSorted[i])
            return false;
    }
    return true;
}
exports.equal = equal;
function equalExact(a, b) {
    if (a === b)
        return true;
    if (a.length !== b.length)
        return false;
    for (let i = 0; i < a.length; ++i) {
        if (a[i] !== b[i])
            return false;
    }
    return true;
}
exports.equalExact = equalExact;
//# sourceMappingURL=array.js.map