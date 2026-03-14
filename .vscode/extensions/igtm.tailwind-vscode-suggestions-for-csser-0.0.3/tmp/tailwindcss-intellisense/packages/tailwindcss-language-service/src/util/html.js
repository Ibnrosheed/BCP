"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isHtmlContext = exports.isSvelteDoc = exports.isVueDoc = exports.isHtmlDoc = void 0;
const languages_1 = require("./languages");
const getLanguageBoundaries_1 = require("./getLanguageBoundaries");
function isHtmlDoc(state, doc) {
    const userHtmlLanguages = Object.keys(state.editor.userLanguages).filter((lang) => languages_1.htmlLanguages.includes(state.editor.userLanguages[lang]));
    return [...languages_1.htmlLanguages, ...userHtmlLanguages].indexOf(doc.languageId) !== -1;
}
exports.isHtmlDoc = isHtmlDoc;
function isVueDoc(doc) {
    return doc.languageId === 'vue';
}
exports.isVueDoc = isVueDoc;
function isSvelteDoc(doc) {
    return doc.languageId === 'svelte';
}
exports.isSvelteDoc = isSvelteDoc;
function isHtmlContext(state, doc, position) {
    let str = doc.getText({
        start: { line: 0, character: 0 },
        end: position,
    });
    let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, doc, str);
    return boundaries ? boundaries[boundaries.length - 1].type === 'html' : false;
}
exports.isHtmlContext = isHtmlContext;
//# sourceMappingURL=html.js.map