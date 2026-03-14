"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.provideInvalidApplyCodeActions = void 0;
const css_1 = require("../util/css");
const getLanguageBoundaries_1 = require("../util/getLanguageBoundaries");
const getClassNameMeta_1 = require("../util/getClassNameMeta");
const getClassNameAtPosition_1 = require("../util/getClassNameAtPosition");
const validateApply_1 = require("../util/validateApply");
const isWithinRange_1 = require("../util/isWithinRange");
const dlv_1 = require("dlv");
const absoluteRange_1 = require("../util/absoluteRange");
const removeRangesFromString_1 = require("../util/removeRangesFromString");
const detect_indent_1 = require("detect-indent");
const cssObjToAst_1 = require("../util/cssObjToAst");
const dset_1 = require("dset");
const postcss_selector_parser_1 = require("postcss-selector-parser");
const array_1 = require("../util/array");
const doc_1 = require("../util/doc");
async function provideInvalidApplyCodeActions(state, document, diagnostic) {
    if (!document)
        return [];
    let documentText = (0, doc_1.getTextWithoutComments)(document, 'css');
    let cssRange;
    let cssText = documentText;
    const { postcss } = state.modules;
    let changes = [];
    let totalClassNamesInClassList = diagnostic.className.classList.classList.split(/\s+/).length;
    let className = diagnostic.className.className;
    let classNameParts = (0, getClassNameAtPosition_1.getClassNameParts)(state, className);
    let classNameInfo = (0, dlv_1.default)(state.classNames.classNames, classNameParts);
    if (Array.isArray(classNameInfo)) {
        return [];
    }
    if (!(0, css_1.isCssDoc)(state, document)) {
        let languageBoundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, document);
        if (!languageBoundaries)
            return [];
        cssRange = languageBoundaries
            .filter((b) => b.type === 'css')
            .find(({ range }) => (0, isWithinRange_1.isWithinRange)(diagnostic.range.start, range))?.range;
        if (!cssRange)
            return [];
        cssText = (0, doc_1.getTextWithoutComments)(document, 'css', cssRange);
    }
    try {
        await postcss
            .module([
            // TODO: use plain function?
            // @ts-ignore
            postcss.module.plugin('', (_options = {}) => {
                return (root) => {
                    root.walkRules((rule) => {
                        if (changes.length)
                            return false;
                        rule.walkAtRules('apply', (atRule) => {
                            let atRuleRange = postcssSourceToRange(atRule.source);
                            if (cssRange) {
                                atRuleRange = (0, absoluteRange_1.absoluteRange)(atRuleRange, cssRange);
                            }
                            if (!(0, isWithinRange_1.isWithinRange)(diagnostic.range.start, atRuleRange))
                                return undefined; // true
                            let ast = classNameToAst(state, classNameParts, rule.selector, diagnostic.className.classList.important);
                            if (!ast)
                                return false;
                            rule.after(ast.nodes);
                            let insertedRule = rule.next();
                            if (!insertedRule)
                                return false;
                            if (totalClassNamesInClassList === 1) {
                                atRule.remove();
                            }
                            else {
                                changes.push({
                                    range: diagnostic.className.classList.range,
                                    newText: (0, removeRangesFromString_1.removeRangesFromString)(diagnostic.className.classList.classList, diagnostic.className.relativeRange),
                                });
                            }
                            let ruleRange = postcssSourceToRange(rule.source);
                            if (cssRange) {
                                ruleRange = (0, absoluteRange_1.absoluteRange)(ruleRange, cssRange);
                            }
                            let outputIndent;
                            let documentIndent = (0, detect_indent_1.default)(cssText);
                            changes.push({
                                range: ruleRange,
                                newText: rule.toString() +
                                    (insertedRule.raws.before || '\n\n') +
                                    insertedRule
                                        .toString()
                                        .replace(/\n\s*\n/g, '\n')
                                        .replace(/(@apply [^;\n]+)$/gm, '$1;')
                                        .replace(/([^\s^]){$/gm, '$1 {')
                                        .replace(/^\s+/gm, (m) => {
                                        if (typeof outputIndent === 'undefined')
                                            outputIndent = m;
                                        return m.replace(new RegExp(outputIndent, 'g'), documentIndent.indent);
                                    })
                                        .replace(/^(\s+)(.*?[^{}]\n)([^\s}])/gm, '$1$2$1$3'),
                            });
                            return false;
                        });
                        return undefined; // true
                    });
                };
            }),
        ])
            .process(cssText, { from: undefined });
    }
    catch (_) {
        return [];
    }
    if (!changes.length) {
        return [];
    }
    return [
        {
            title: 'Extract to new rule',
            kind: 'quickfix',
            diagnostics: [diagnostic],
            edit: {
                changes: {
                    [document.uri]: changes,
                },
            },
        },
    ];
}
exports.provideInvalidApplyCodeActions = provideInvalidApplyCodeActions;
function postcssSourceToRange(source) {
    return {
        start: {
            line: source.start.line - 1,
            character: source.start.column - 1,
        },
        end: {
            line: source.end.line - 1,
            character: source.end.column,
        },
    };
}
function classNameToAst(state, classNameParts, selector, important = false) {
    const baseClassName = classNameParts[classNameParts.length - 1];
    const validatedBaseClassName = (0, validateApply_1.validateApply)(state, [baseClassName]);
    if (validatedBaseClassName === null || validatedBaseClassName.isApplyable === false) {
        return null;
    }
    const meta = (0, getClassNameMeta_1.getClassNameMeta)(state, classNameParts);
    if (Array.isArray(meta))
        return null;
    let context = meta.context;
    let pseudo = meta.pseudo;
    const globalContexts = state.classNames.context;
    const path = [];
    for (let i = 0; i < classNameParts.length - 1; i++) {
        let part = classNameParts[i];
        let common = globalContexts[part];
        if (!common)
            return null;
        if (state.screens.includes(part)) {
            path.push(`@screen ${part}`);
            context = context.filter((con) => !common.includes(con));
        }
    }
    path.push(...context);
    let obj = {};
    for (let i = 1; i <= path.length; i++) {
        (0, dset_1.dset)(obj, path.slice(0, i), {});
    }
    selector = appendPseudosToSelector(selector, pseudo);
    if (selector === null)
        return null;
    let rule = {
        [selector]: {
            [`@apply ${baseClassName}${important ? ' !important' : ''}`]: '',
        },
    };
    if (path.length) {
        (0, dset_1.dset)(obj, path, rule);
    }
    else {
        obj = rule;
    }
    return (0, cssObjToAst_1.cssObjToAst)(obj, state.modules.postcss);
}
function appendPseudosToSelector(selector, pseudos) {
    if (pseudos.length === 0)
        return selector;
    let canTransform = true;
    let transformedSelector = (0, postcss_selector_parser_1.default)((selectors) => {
        (0, array_1.flatten)(selectors.split((_) => true)).forEach((sel) => {
            // @ts-ignore
            for (let i = sel.nodes.length - 1; i >= 0; i--) {
                // @ts-ignore
                if (sel.nodes[i].type !== 'pseudo') {
                    break;
                    // @ts-ignore
                }
                else if (pseudos.includes(sel.nodes[i].value)) {
                    canTransform = false;
                    break;
                }
            }
            if (canTransform) {
                pseudos.forEach((p) => {
                    // @ts-ignore
                    sel.append(postcss_selector_parser_1.default.pseudo({ value: p }));
                });
            }
        });
    }).processSync(selector);
    if (!canTransform)
        return null;
    return transformedSelector;
}
//# sourceMappingURL=provideInvalidApplyCodeActions.js.map