"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stringifyCss = exports.stringifyConfigValue = void 0;
const removeMeta_1 = require("./removeMeta");
const dlv_1 = require("dlv");
const css_escape_1 = require("css.escape");
const array_1 = require("./array");
const stringify_object_1 = require("stringify-object");
const isObject_1 = require("./isObject");
const pixelEquivalents_1 = require("./pixelEquivalents");
function stringifyConfigValue(x) {
    if ((0, isObject_1.default)(x))
        return `${Object.keys(x).length} values`;
    if (typeof x === 'function')
        return 'ƒ';
    return (0, stringify_object_1.default)(x, {
        inlineCharacterLimit: Infinity,
        singleQuotes: false,
        transform: (obj, prop, originalResult) => {
            if (typeof obj[prop] === 'function') {
                return 'ƒ';
            }
            return originalResult;
        },
    });
}
exports.stringifyConfigValue = stringifyConfigValue;
function stringifyCss(className, obj, settings) {
    if (obj.__rule !== true && !Array.isArray(obj))
        return null;
    if (Array.isArray(obj)) {
        const rules = obj.map((x) => stringifyCss(className, x, settings)).filter(Boolean);
        if (rules.length === 0)
            return null;
        return rules.join('\n\n');
    }
    let css = ``;
    const indent = ' '.repeat(settings.editor.tabSize);
    const context = (0, dlv_1.default)(obj, '__context', []);
    const props = Object.keys((0, removeMeta_1.default)(obj));
    if (props.length === 0)
        return null;
    for (let i = 0; i < context.length; i++) {
        css += `${indent.repeat(i)}${context[i]} {\n`;
    }
    const indentStr = indent.repeat(context.length);
    const decls = props.reduce((acc, curr, i) => {
        const propStr = (0, array_1.ensureArray)(obj[curr])
            .map((val) => `${indentStr + indent}${curr}: ${val};`)
            .join('\n');
        return `${acc}${i === 0 ? '' : '\n'}${propStr}`;
    }, '');
    css += `${indentStr}${augmentClassName(className, obj)} {\n${decls}\n${indentStr}}`;
    for (let i = context.length - 1; i >= 0; i--) {
        css += `${indent.repeat(i)}\n}`;
    }
    if (settings.tailwindCSS.showPixelEquivalents) {
        return (0, pixelEquivalents_1.addPixelEquivalentsToCss)(css, settings.tailwindCSS.rootFontSize);
    }
    return css;
}
exports.stringifyCss = stringifyCss;
function augmentClassName(className, obj) {
    const pseudo = obj.__pseudo.join('');
    const scope = obj.__scope ? `${obj.__scope} ` : '';
    return `${scope}.${(0, css_escape_1.default)(className)}${pseudo}`;
}
//# sourceMappingURL=stringify.js.map