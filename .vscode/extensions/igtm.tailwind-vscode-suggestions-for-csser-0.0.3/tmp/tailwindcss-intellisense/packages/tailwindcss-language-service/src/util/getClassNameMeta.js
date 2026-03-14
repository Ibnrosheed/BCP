"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClassNameMeta = void 0;
const getClassNameAtPosition_1 = require("./getClassNameAtPosition");
const dlv_1 = require("dlv");
function getClassNameMeta(state, classNameOrParts) {
    const parts = Array.isArray(classNameOrParts)
        ? classNameOrParts
        : (0, getClassNameAtPosition_1.getClassNameParts)(state, classNameOrParts);
    if (!parts)
        return null;
    const info = (0, dlv_1.default)(state.classNames.classNames, [...parts, '__info']);
    if (Array.isArray(info)) {
        return info.map((i) => ({
            source: i.__source,
            pseudo: i.__pseudo,
            scope: i.__scope,
            context: i.__context,
        }));
    }
    return {
        source: info.__source,
        pseudo: info.__pseudo,
        scope: info.__scope,
        context: info.__context,
    };
}
exports.getClassNameMeta = getClassNameMeta;
//# sourceMappingURL=getClassNameMeta.js.map