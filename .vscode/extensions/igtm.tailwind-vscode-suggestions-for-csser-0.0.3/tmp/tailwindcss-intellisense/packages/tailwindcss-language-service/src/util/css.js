"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCssContext = exports.isCssDoc = void 0;
const html_1 = require("./html");
const js_1 = require("./js");
const languages_1 = require("./languages");
const getLanguageBoundaries_1 = require("./getLanguageBoundaries");
function isCssDoc(state, doc) {
    const userCssLanguages = Object.keys(state.editor.userLanguages).filter((lang) => languages_1.cssLanguages.includes(state.editor.userLanguages[lang]));
    return [...languages_1.cssLanguages, ...userCssLanguages].indexOf(doc.languageId) !== -1;
}
exports.isCssDoc = isCssDoc;
function isCssContext(state, doc, position) {
    if (isCssDoc(state, doc)) {
        return true;
    }
    if ((0, html_1.isHtmlDoc)(state, doc) || (0, html_1.isVueDoc)(doc) || (0, html_1.isSvelteDoc)(doc) || (0, js_1.isJsDoc)(state, doc)) {
        let str = doc.getText({
            start: { line: 0, character: 0 },
            end: position,
        });
        let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, doc, str);
        return boundaries ? boundaries[boundaries.length - 1].type === 'css' : false;
    }
    return false;
}
exports.isCssContext = isCssContext;
//# sourceMappingURL=css.js.map