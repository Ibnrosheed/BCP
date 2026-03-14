"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTextWithoutComments = void 0;
const moo_1 = require("moo");
function getTextWithoutComments(docOrText, type, range) {
    let text = typeof docOrText === 'string' ? docOrText : docOrText.getText(range);
    if (type === 'js' || type === 'jsx') {
        return getJsWithoutComments(text);
    }
    if (type === 'css') {
        return text.replace(/\/\*.*?\*\//gs, replace);
    }
    return text.replace(/<!--.*?-->/gs, replace);
}
exports.getTextWithoutComments = getTextWithoutComments;
function replace(match) {
    return match.replace(/./gs, (char) => (char === '\n' ? '\n' : ' '));
}
let jsLexer;
function getJsWithoutComments(text) {
    if (!jsLexer) {
        jsLexer = moo_1.default.states({
            main: {
                commentLine: /\/\/.*?$/,
                commentBlock: { match: /\/\*[^]*?\*\//, lineBreaks: true },
                stringDouble: /"(?:[^"\\]|\\.)*"/,
                stringSingle: /'(?:[^'\\]|\\.)*'/,
                stringBacktick: /`(?:[^`\\]|\\.)*`/,
                other: { match: /[^]/, lineBreaks: true },
            },
        });
    }
    let str = '';
    jsLexer.reset(text);
    for (let token of jsLexer) {
        if (token.type === 'commentLine') {
            str += ' '.repeat(token.value.length);
        }
        else if (token.type === 'commentBlock') {
            str += token.value.replace(/./g, ' ');
        }
        else {
            str += token.value;
        }
    }
    return str;
}
//# sourceMappingURL=doc.js.map