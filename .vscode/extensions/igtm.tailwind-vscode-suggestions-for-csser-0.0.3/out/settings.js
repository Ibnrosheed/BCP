"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLanguagesAtApply = exports.getLanguagesClassAttributes = void 0;
const languages_1 = require("./languages");
function getLanguagesClassAttributes(config) {
    const additionalLanguagesClassAttributes = config.get("additionalLanguages.classAttributes", []);
    const disableLanguagesClassAttributes = config.get("disableLanguages.classAttributes", []);
    return Array.from(new Set([...languages_1.languages, ...additionalLanguagesClassAttributes].filter((val) => !disableLanguagesClassAttributes.includes(val))));
}
exports.getLanguagesClassAttributes = getLanguagesClassAttributes;
function getLanguagesAtApply(config) {
    const additionalLanguagesAtApply = config.get("additionalLanguages.atApply", []);
    const disableLanguagesAtApply = config.get("disableLanguages.atApply", []);
    return Array.from(new Set([...languages_1.cssLanguages, ...additionalLanguagesAtApply].filter((val) => !disableLanguagesAtApply.includes(val))));
}
exports.getLanguagesAtApply = getLanguagesAtApply;
//# sourceMappingURL=settings.js.map