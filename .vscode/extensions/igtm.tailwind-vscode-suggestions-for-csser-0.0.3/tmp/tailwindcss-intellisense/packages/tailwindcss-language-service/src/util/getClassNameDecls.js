"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClassNameDecls = void 0;
const getClassNameAtPosition_1 = require("./getClassNameAtPosition");
const removeMeta_1 = require("./removeMeta");
const dlv_1 = require("dlv");
function getClassNameDecls(state, className) {
    const parts = (0, getClassNameAtPosition_1.getClassNameParts)(state, className);
    if (!parts)
        return null;
    const info = (0, dlv_1.default)(state.classNames.classNames, [...parts, '__info']);
    if (Array.isArray(info)) {
        return info.map(removeMeta_1.default);
    }
    return (0, removeMeta_1.default)(info);
}
exports.getClassNameDecls = getClassNameDecls;
//# sourceMappingURL=getClassNameDecls.js.map