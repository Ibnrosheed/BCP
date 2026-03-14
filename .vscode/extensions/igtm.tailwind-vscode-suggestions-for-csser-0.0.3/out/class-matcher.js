"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchClassINCSSFile = exports.matchClass = void 0;
function matchClass(s) {
    const pattern = /(^|\s+)(class|className|ngClass|:class|v-bind:class)=["'][^"']*$/; // class書き途中
    return pattern.test(s);
}
exports.matchClass = matchClass;
function matchClassINCSSFile(s) {
    const pattern = /(^|\s+)@apply(\s+|\w+)/; // @apply ...
    return pattern.test(s);
}
exports.matchClassINCSSFile = matchClassINCSSFile;
//# sourceMappingURL=class-matcher.js.map