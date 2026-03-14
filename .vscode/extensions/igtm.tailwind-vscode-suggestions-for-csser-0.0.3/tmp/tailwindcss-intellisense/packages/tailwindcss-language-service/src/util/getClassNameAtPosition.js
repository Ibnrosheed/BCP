"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClassNameParts = void 0;
const combinations_1 = require("./combinations");
const dlv_1 = require("dlv");
function getClassNameParts(state, className) {
    let separator = state.separator;
    className = className.replace(/^\./, '');
    let parts = className.split(separator);
    if (parts.length === 1) {
        return (0, dlv_1.default)(state.classNames.classNames, [className, '__info', '__rule']) ===
            true ||
            Array.isArray((0, dlv_1.default)(state.classNames.classNames, [className, '__info']))
            ? [className]
            : null;
    }
    let points = (0, combinations_1.combinations)('123456789'.substr(0, parts.length - 1)).map((x) => x.split('').map((x) => parseInt(x, 10)));
    let possibilities = [
        [className],
        ...points.map((p) => {
            let result = [];
            let i = 0;
            p.forEach((x) => {
                result.push(parts.slice(i, x).join('-'));
                i = x;
            });
            result.push(parts.slice(i).join('-'));
            return result;
        }),
    ];
    return possibilities.find((key) => {
        if ((0, dlv_1.default)(state.classNames.classNames, [...key, '__info', '__rule']) === true ||
            Array.isArray((0, dlv_1.default)(state.classNames.classNames, [...key, '__info']))) {
            return true;
        }
        return false;
    });
}
exports.getClassNameParts = getClassNameParts;
//# sourceMappingURL=getClassNameAtPosition.js.map