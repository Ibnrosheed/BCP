"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.culoriColorToVscodeColor = exports.getColorFromValue = exports.getColor = void 0;
const dlv_1 = require("dlv");
const removeMeta_1 = require("./removeMeta");
const array_1 = require("./array");
const getClassNameAtPosition_1 = require("./getClassNameAtPosition");
const jit = require("./jit");
const culori = require("culori");
const color_name_1 = require("color-name");
const COLOR_PROPS = [
    'accent-color',
    'caret-color',
    'color',
    'column-rule-color',
    'background-color',
    'border-color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'fill',
    'outline-color',
    'stop-color',
    'stroke',
    'text-decoration-color',
];
function getKeywordColor(value) {
    if (typeof value !== 'string')
        return null;
    let lowercased = value.toLowerCase();
    if (lowercased === 'transparent') {
        return 'transparent';
    }
    if (lowercased === 'currentcolor') {
        return 'currentColor';
    }
    return null;
}
// https://github.com/khalilgharbaoui/coloregex
const colorRegex = new RegExp(`(?:^|\\s|\\(|,)(#(?:[0-9a-f]{2}){2,4}|(#[0-9a-f]{3})|(rgb|hsl)a?\\(\\s*(-?[\\d.]+%?(\\s*[,/]\\s*|\\s+)+){2,3}\\s*([\\d.]+%?|var\\([^)]+\\))?\\)|transparent|currentColor|${Object.keys(color_name_1.default).join('|')})(?:$|\\s|\\)|,)`, 'gi');
function replaceColorVarsWithTheirDefaults(str) {
    // rgb(var(--primary, 66 66 66))
    // -> rgb(66 66 66)
    return str.replace(/((?:rgb|hsl)a?\(\s*)var\([^,]+,\s*([^)]+)\)/gi, '$1$2');
}
function getColorsInString(str) {
    if (/(?:box|drop)-shadow/.test(str))
        return [];
    return Array.from(replaceColorVarsWithTheirDefaults(str).matchAll(colorRegex), (match) => {
        let color = match[1].replace(/var\([^)]+\)/, '1');
        return getKeywordColor(color) ?? culori.parse(color);
    }).filter(Boolean);
}
function getColorFromDecls(decls) {
    let props = Object.keys(decls).filter((prop) => {
        // ignore content: "";
        if (prop === 'content' &&
            (decls[prop] === '""' || decls[prop] === "''" || decls[prop] === 'var(--tw-content)')) {
            return false;
        }
        return true;
    });
    if (props.length === 0)
        return null;
    const nonCustomProps = props.filter((prop) => !prop.startsWith('--'));
    const areAllCustom = nonCustomProps.length === 0;
    if (!areAllCustom && nonCustomProps.some((prop) => !COLOR_PROPS.includes(prop))) {
        // they should all be color-based props
        return null;
    }
    const propsToCheck = areAllCustom ? props : nonCustomProps;
    const colors = propsToCheck.flatMap((prop) => (0, array_1.ensureArray)(decls[prop]).flatMap(getColorsInString));
    // check that all of the values are valid colors
    // if (colors.some((color) => color instanceof TinyColor && !color.isValid)) {
    //   return null
    // }
    // check that all of the values are the same color, ignoring alpha
    const colorStrings = (0, array_1.dedupe)(colors.map((color) => typeof color === 'string' ? color : culori.formatRgb({ ...color, alpha: undefined })));
    if (colorStrings.length !== 1) {
        return null;
    }
    let keyword = getKeywordColor(colorStrings[0]);
    if (keyword) {
        return keyword;
    }
    const nonKeywordColors = colors.filter((color) => typeof color !== 'string');
    const alphas = (0, array_1.dedupe)(nonKeywordColors.map((color) => color.alpha ?? 1));
    if (alphas.length === 1) {
        return nonKeywordColors[0];
    }
    if (alphas.length === 2 && alphas.includes(0)) {
        return nonKeywordColors.find((color) => (color.alpha ?? 1) !== 0);
    }
    return null;
}
function getColor(state, className) {
    if (state.jit) {
        if (state.classNames) {
            const item = (0, dlv_1.default)(state.classNames.classNames, [className, '__info']);
            if (item && item.__rule) {
                return getColorFromDecls((0, removeMeta_1.default)(item));
            }
        }
        let { root, rules } = jit.generateRules(state, [className]);
        if (rules.length === 0)
            return null;
        let decls = {};
        root.walkDecls((decl) => {
            let value = decls[decl.prop];
            if (value) {
                if (Array.isArray(value)) {
                    value.push(decl.value);
                }
                else {
                    decls[decl.prop] = [value, decl.value];
                }
            }
            else {
                decls[decl.prop] = decl.value;
            }
        });
        return getColorFromDecls(decls);
    }
    let parts = (0, getClassNameAtPosition_1.getClassNameParts)(state, className);
    if (!parts)
        return null;
    const item = (0, dlv_1.default)(state.classNames.classNames, [...parts, '__info']);
    if (!item.__rule)
        return null;
    return getColorFromDecls((0, removeMeta_1.default)(item));
}
exports.getColor = getColor;
function getColorFromValue(value) {
    if (typeof value !== 'string')
        return null;
    const trimmedValue = value.trim();
    if (trimmedValue.toLowerCase() === 'transparent') {
        return 'transparent';
    }
    if (trimmedValue.toLowerCase() === 'currentcolor') {
        return 'currentColor';
    }
    if (!/^\s*(?:rgba?|hsla?)\s*\([^)]+\)\s*$/.test(trimmedValue) &&
        !/^\s*#[0-9a-f]+\s*$/i.test(trimmedValue) &&
        !Object.keys(color_name_1.default).includes(trimmedValue)) {
        return null;
    }
    const color = culori.parse(trimmedValue);
    return color ?? null;
}
exports.getColorFromValue = getColorFromValue;
let toRgb = culori.converter('rgb');
function culoriColorToVscodeColor(color) {
    let rgb = toRgb(color);
    return { red: rgb.r, green: rgb.g, blue: rgb.b, alpha: rgb.alpha ?? 1 };
}
exports.culoriColorToVscodeColor = culoriColorToVscodeColor;
//# sourceMappingURL=color.js.map