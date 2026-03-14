"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stringifyScreen = void 0;
const isObject_1 = require("./isObject");
function isRawScreen(screen) {
    return (0, isObject_1.default)(screen) && screen.raw !== undefined;
}
function stringifyScreen(screen) {
    if (!screen)
        return undefined;
    if (typeof screen === 'string')
        return `@media (min-width: ${screen})`;
    if (isRawScreen(screen)) {
        return `@media ${screen.raw}`;
    }
    let str = (Array.isArray(screen) ? screen : [screen])
        .map((range) => {
        return [
            typeof range.min === 'string' ? `(min-width: ${range.min})` : null,
            typeof range.max === 'string' ? `(max-width: ${range.max})` : null,
        ]
            .filter(Boolean)
            .join(' and ');
    })
        .join(', ');
    return str ? `@media ${str}` : undefined;
}
exports.stringifyScreen = stringifyScreen;
//# sourceMappingURL=screens.js.map