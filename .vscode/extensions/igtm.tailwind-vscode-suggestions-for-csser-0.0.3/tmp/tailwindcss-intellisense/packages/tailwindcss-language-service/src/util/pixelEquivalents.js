"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addPixelEquivalentsToMediaQuery = exports.addPixelEquivalentsToCss = exports.addPixelEquivalentsToValue = void 0;
const postcss_value_parser_1 = require("postcss-value-parser");
const media_query_list_parser_1 = require("@csstools/media-query-list-parser");
const postcss_1 = require("postcss");
const css_parser_algorithms_1 = require("@csstools/css-parser-algorithms");
function addPixelEquivalentsToValue(value, rootFontSize) {
    if (!value.includes('rem')) {
        return value;
    }
    (0, postcss_value_parser_1.default)(value).walk((node) => {
        if (node.type !== 'word') {
            return true;
        }
        let unit = postcss_value_parser_1.default.unit(node.value);
        if (!unit || unit.unit !== 'rem') {
            return false;
        }
        let commentStr = `/* ${parseFloat(unit.number) * rootFontSize}px */`;
        value = value.slice(0, node.sourceEndIndex) + commentStr + value.slice(node.sourceEndIndex);
        return false;
    });
    return value;
}
exports.addPixelEquivalentsToValue = addPixelEquivalentsToValue;
function addPixelEquivalentsToCss(css, rootFontSize) {
    if (!css.includes('em')) {
        return css;
    }
    let comments = [];
    try {
        (0, postcss_1.default)([postcssPlugin({ comments, rootFontSize })]).process(css, { from: undefined }).css;
    }
    catch {
        return css;
    }
    return applyComments(css, comments);
}
exports.addPixelEquivalentsToCss = addPixelEquivalentsToCss;
function applyComments(str, comments) {
    let offset = 0;
    for (let comment of comments) {
        let index = comment.index + offset;
        let commentStr = `/* ${comment.value} */`;
        str = str.slice(0, index) + commentStr + str.slice(index);
        offset += commentStr.length;
    }
    return str;
}
function getPixelEquivalentsForMediaQuery(params, rootFontSize) {
    let comments = [];
    try {
        (0, media_query_list_parser_1.parse)(params).forEach((mediaQuery) => {
            mediaQuery.walk(({ node }) => {
                if ((0, css_parser_algorithms_1.isTokenNode)(node) &&
                    node.type === 'token' &&
                    node.value[0] === 'dimension-token' &&
                    (node.value[4].type === 'integer' || node.value[4].type === 'number') &&
                    (node.value[4].unit === 'rem' || node.value[4].unit === 'em')) {
                    comments.push({
                        index: params.length - (params.length - node.value[3] - 1),
                        value: `${node.value[4].value * rootFontSize}px`,
                    });
                }
            });
        });
    }
    catch { }
    return comments;
}
function addPixelEquivalentsToMediaQuery(query, rootFontSize) {
    return query.replace(/(?<=^\s*@media\s*).*?$/, (params) => {
        let comments = getPixelEquivalentsForMediaQuery(params, rootFontSize);
        return applyComments(params, comments);
    });
}
exports.addPixelEquivalentsToMediaQuery = addPixelEquivalentsToMediaQuery;
function postcssPlugin({ comments, rootFontSize, }) {
    return {
        postcssPlugin: 'plugin',
        AtRule: {
            media(atRule) {
                if (!atRule.params.includes('em')) {
                    return;
                }
                comments.push(...getPixelEquivalentsForMediaQuery(atRule.params, rootFontSize).map(({ index, value }) => ({
                    index: index + atRule.source.start.offset + `@media${atRule.raws.afterName}`.length,
                    value,
                })));
            },
        },
        Declaration(decl) {
            if (!decl.value.includes('rem')) {
                return;
            }
            (0, postcss_value_parser_1.default)(decl.value).walk((node) => {
                if (node.type !== 'word') {
                    return true;
                }
                let unit = postcss_value_parser_1.default.unit(node.value);
                if (!unit || unit.unit !== 'rem') {
                    return false;
                }
                comments.push({
                    index: decl.source.start.offset +
                        `${decl.prop}${decl.raws.between}`.length +
                        node.sourceEndIndex,
                    value: `${parseFloat(unit.number) * rootFontSize}px`,
                });
                return false;
            });
        },
    };
}
postcssPlugin.postcss = true;
//# sourceMappingURL=pixelEquivalents.js.map