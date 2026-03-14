"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isJsxContext = exports.isJsDoc = void 0;
const languages_1 = require("./languages");
const getLanguageBoundaries_1 = require("./getLanguageBoundaries");
function isJsDoc(state, doc) {
    const userJsLanguages = Object.keys(state.editor.userLanguages).filter((lang) => languages_1.jsLanguages.includes(state.editor.userLanguages[lang]));
    return [...languages_1.jsLanguages, ...userJsLanguages].indexOf(doc.languageId) !== -1;
}
exports.isJsDoc = isJsDoc;
function isJsxContext(state, doc, position) {
    let str = doc.getText({
        start: { line: 0, character: 0 },
        end: position,
    });
    let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, doc, str);
    return boundaries ? ['jsx', 'tsx'].includes(boundaries[boundaries.length - 1].type) : false;
}
exports.isJsxContext = isJsxContext;
//# sourceMappingURL=js.js.map