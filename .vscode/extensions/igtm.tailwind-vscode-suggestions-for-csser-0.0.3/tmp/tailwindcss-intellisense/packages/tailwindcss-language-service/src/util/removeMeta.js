"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const isObject_1 = require("./isObject");
function removeMeta(obj) {
    let result = {};
    for (let key in obj) {
        if (key.substr(0, 2) === '__')
            continue;
        if ((0, isObject_1.default)(obj[key])) {
            result[key] = removeMeta(obj[key]);
        }
        else {
            result[key] = obj[key];
        }
    }
    return result;
}
exports.default = removeMeta;
//# sourceMappingURL=removeMeta.js.map