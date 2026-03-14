"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRuleContext = exports.stringifyDecls = exports.stringifyRules = exports.stringifyRoot = exports.generateRules = exports.bigSign = void 0;
const pixelEquivalents_1 = require("./pixelEquivalents");
function bigSign(bigIntValue) {
    // @ts-ignore
    return (bigIntValue > 0n) - (bigIntValue < 0n);
}
exports.bigSign = bigSign;
function generateRules(state, classNames, filter = () => true) {
    let rules = state.modules.jit.generateRules
        .module(new Set(classNames), state.jitContext)
        .sort(([a], [z]) => bigSign(a - z));
    let root = state.modules.postcss.module.root({ nodes: rules.map(([, rule]) => rule) });
    state.modules.jit.expandApplyAtRules.module(state.jitContext)(root);
    state.modules.jit.evaluateTailwindFunctions?.module?.(state.jitContext)(root);
    let actualRules = [];
    root.walkRules((subRule) => {
        if (filter(subRule)) {
            actualRules.push(subRule);
        }
    });
    return {
        root,
        rules: actualRules,
    };
}
exports.generateRules = generateRules;
async function stringifyRoot(state, root, uri) {
    let settings = await state.editor.getConfiguration(uri);
    let clone = root.clone();
    clone.walkAtRules('defaults', (node) => {
        node.remove();
    });
    let css = clone.toString();
    if (settings.tailwindCSS.showPixelEquivalents) {
        css = (0, pixelEquivalents_1.addPixelEquivalentsToCss)(css, settings.tailwindCSS.rootFontSize);
    }
    return css
        .replace(/([^;{}\s])(\n\s*})/g, (_match, before, after) => `${before};${after}`)
        .replace(/^(?:    )+/gm, (indent) => ' '.repeat((indent.length / 4) * settings.editor.tabSize));
}
exports.stringifyRoot = stringifyRoot;
function stringifyRules(state, rules, tabSize = 2) {
    return rules
        .map((rule) => rule.toString().replace(/([^}{;])$/gm, '$1;'))
        .join('\n\n')
        .replace(/^(?:    )+/gm, (indent) => ' '.repeat((indent.length / 4) * tabSize));
}
exports.stringifyRules = stringifyRules;
async function stringifyDecls(state, rule, uri) {
    let settings = await state.editor.getConfiguration(uri);
    let result = [];
    rule.walkDecls(({ prop, value }) => {
        if (settings.tailwindCSS.showPixelEquivalents) {
            value = (0, pixelEquivalents_1.addPixelEquivalentsToValue)(value, settings.tailwindCSS.rootFontSize);
        }
        result.push(`${prop}: ${value};`);
    });
    return result.join(' ');
}
exports.stringifyDecls = stringifyDecls;
function replaceClassName(state, selector, find, replace) {
    const transform = (selectors) => {
        selectors.walkClasses((className) => {
            if (className.value === find) {
                className.value = replace;
            }
        });
    };
    return state.modules.postcssSelectorParser.module(transform).processSync(selector);
}
function isAtRule(node) {
    return node.type === 'atrule';
}
function getRuleContext(state, rule, className) {
    let context = [replaceClassName(state, rule.selector, className, '__placeholder__')];
    let p = rule;
    while (p.parent && p.parent.type !== 'root') {
        p = p.parent;
        if (isAtRule(p)) {
            context.unshift(`@${p.name} ${p.params}`);
        }
    }
    return context;
}
exports.getRuleContext = getRuleContext;
//# sourceMappingURL=jit.js.map