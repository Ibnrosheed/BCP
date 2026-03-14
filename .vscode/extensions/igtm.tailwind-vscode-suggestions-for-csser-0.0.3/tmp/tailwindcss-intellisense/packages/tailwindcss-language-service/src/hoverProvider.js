"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.doHover = void 0;
const stringify_1 = require("./util/stringify");
const dlv_1 = require("dlv");
const css_1 = require("./util/css");
const find_1 = require("./util/find");
const validateApply_1 = require("./util/validateApply");
const getClassNameAtPosition_1 = require("./util/getClassNameAtPosition");
const jit = require("./util/jit");
const getInvalidConfigPathDiagnostics_1 = require("./diagnostics/getInvalidConfigPathDiagnostics");
const isWithinRange_1 = require("./util/isWithinRange");
async function doHover(state, document, position) {
    return ((await provideClassNameHover(state, document, position)) ||
        provideCssHelperHover(state, document, position));
}
exports.doHover = doHover;
function provideCssHelperHover(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let helperFns = (0, find_1.findHelperFunctionsInRange)(document, {
        start: { line: position.line, character: 0 },
        end: { line: position.line + 1, character: 0 },
    });
    for (let helperFn of helperFns) {
        if ((0, isWithinRange_1.isWithinRange)(position, helperFn.ranges.path)) {
            let validated = (0, getInvalidConfigPathDiagnostics_1.validateConfigPath)(state, helperFn.path, helperFn.helper === 'theme' ? ['theme'] : []);
            let value = validated.isValid ? (0, stringify_1.stringifyConfigValue)(validated.value) : null;
            if (value === null) {
                return null;
            }
            return {
                contents: { kind: 'markdown', value: ['```plaintext', value, '```'].join('\n') },
                range: helperFn.ranges.path,
            };
        }
    }
    return null;
}
async function provideClassNameHover(state, document, position) {
    let className = await (0, find_1.findClassNameAtPosition)(state, document, position);
    if (className === null)
        return null;
    if (state.jit) {
        let { root, rules } = jit.generateRules(state, [className.className]);
        if (rules.length === 0) {
            return null;
        }
        return {
            contents: {
                language: 'css',
                value: await jit.stringifyRoot(state, root, document.uri),
            },
            range: className.range,
        };
    }
    const parts = (0, getClassNameAtPosition_1.getClassNameParts)(state, className.className);
    if (!parts)
        return null;
    if ((0, css_1.isCssContext)(state, document, position)) {
        let validated = (0, validateApply_1.validateApply)(state, parts);
        if (validated === null || validated.isApplyable === false) {
            return null;
        }
    }
    const settings = await state.editor.getConfiguration(document.uri);
    const css = (0, stringify_1.stringifyCss)(className.className, (0, dlv_1.default)(state.classNames.classNames, [...parts, '__info']), settings);
    if (!css)
        return null;
    return {
        contents: {
            language: 'css',
            value: css,
        },
        range: className.range,
    };
}
//# sourceMappingURL=hoverProvider.js.map