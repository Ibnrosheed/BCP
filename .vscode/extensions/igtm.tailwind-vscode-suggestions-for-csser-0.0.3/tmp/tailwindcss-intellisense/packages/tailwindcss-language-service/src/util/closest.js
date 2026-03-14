"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closest = void 0;
const sift_string_1 = require("sift-string");
function closest(input, options) {
    return options.concat([]).sort((a, b) => (0, sift_string_1.default)(input, a) - (0, sift_string_1.default)(input, b))[0];
}
exports.closest = closest;
//# sourceMappingURL=closest.js.map