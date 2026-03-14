"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lte = exports.gte = void 0;
const gte_1 = require("semver/functions/gte");
const lte_1 = require("semver/functions/lte");
function gte(v1, v2) {
    if (v1.startsWith('0.0.0-insiders')) {
        return true;
    }
    return (0, gte_1.default)(v1, v2);
}
exports.gte = gte;
function lte(v1, v2) {
    if (v1.startsWith('0.0.0-insiders')) {
        return false;
    }
    return (0, lte_1.default)(v1, v2);
}
exports.lte = lte;
//# sourceMappingURL=semver.js.map