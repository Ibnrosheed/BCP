"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeRangesFromString = void 0;
const line_column_1 = require("line-column");
const array_1 = require("./array");
function removeRangesFromString(str, rangeOrRanges) {
    let ranges = (0, array_1.ensureArray)(rangeOrRanges);
    let finder = (0, line_column_1.default)(str + '\n', { origin: 0 });
    let indexRanges = [];
    ranges.forEach((range) => {
        let start = finder.toIndex(range.start.line, range.start.character);
        let end = finder.toIndex(range.end.line, range.end.character);
        for (let i = start - 1; i >= 0; i--) {
            if (/\s/.test(str.charAt(i))) {
                start = i;
            }
            else {
                break;
            }
        }
        indexRanges.push({ start, end });
    });
    indexRanges.sort((a, b) => a.start - b.start);
    let result = '';
    let i = 0;
    indexRanges.forEach((indexRange) => {
        result += str.substring(i, indexRange.start);
        i = indexRange.end;
    });
    result += str.substring(i);
    return result.trim();
}
exports.removeRangesFromString = removeRangesFromString;
//# sourceMappingURL=removeRangesFromString.js.map