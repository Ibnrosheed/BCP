"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvalidConfigPathDiagnostics = exports.validateConfigPath = void 0;
const types_1 = require("./types");
const find_1 = require("../util/find");
const stringToPath_1 = require("../util/stringToPath");
const isObject_1 = require("../util/isObject");
const closest_1 = require("../util/closest");
const combinations_1 = require("../util/combinations");
const dlv_1 = require("dlv");
function pathToString(path) {
    if (typeof path === 'string')
        return path;
    return path.reduce((acc, cur, i) => {
        if (i === 0)
            return cur;
        if (cur.includes('.'))
            return `${acc}[${cur}]`;
        return `${acc}.${cur}`;
    }, '');
}
function validateConfigPath(state, path, base = []) {
    let keys = Array.isArray(path) ? path : (0, stringToPath_1.stringToPath)(path);
    let value = (0, dlv_1.default)(state.config, [...base, ...keys]);
    let suggestions = [];
    function findAlternativePath() {
        let points = (0, combinations_1.combinations)('123456789'.substr(0, keys.length - 1)).map((x) => x.split('').map((x) => parseInt(x, 10)));
        let possibilities = points
            .map((p) => {
            let result = [];
            let i = 0;
            p.forEach((x) => {
                result.push(keys.slice(i, x).join('.'));
                i = x;
            });
            result.push(keys.slice(i).join('.'));
            return result;
        })
            .slice(1); // skip original path
        return possibilities.find((possibility) => validateConfigPath(state, possibility, base).isValid);
    }
    if (typeof value === 'undefined') {
        let reason = `'${pathToString(path)}' does not exist in your theme config.`;
        let parentPath = [...base, ...keys.slice(0, keys.length - 1)];
        let parentValue = (0, dlv_1.default)(state.config, parentPath);
        if ((0, isObject_1.default)(parentValue)) {
            let closestValidKey = (0, closest_1.closest)(keys[keys.length - 1], Object.keys(parentValue).filter((key) => validateConfigPath(state, [...parentPath, key]).isValid));
            if (closestValidKey) {
                suggestions.push(pathToString([...keys.slice(0, keys.length - 1), closestValidKey]));
                reason += ` Did you mean '${suggestions[0]}'?`;
            }
        }
        else {
            let altPath = findAlternativePath();
            if (altPath) {
                return {
                    isValid: false,
                    reason: `${reason} Did you mean '${pathToString(altPath)}'?`,
                    suggestions: [pathToString(altPath)],
                };
            }
        }
        return {
            isValid: false,
            reason,
            suggestions,
        };
    }
    if (!(typeof value === 'string' ||
        typeof value === 'number' ||
        value instanceof String ||
        value instanceof Number ||
        Array.isArray(value) ||
        typeof value === 'function')) {
        let reason = `'${pathToString(path)}' was found but does not resolve to a valid theme value.`;
        if ((0, isObject_1.default)(value)) {
            let validKeys = Object.keys(value).filter((key) => validateConfigPath(state, [...keys, key], base).isValid);
            if (validKeys.length) {
                suggestions.push(...validKeys.map((validKey) => pathToString([...keys, validKey])));
                reason += ` Did you mean something like '${suggestions[0]}'?`;
            }
        }
        return {
            isValid: false,
            reason,
            suggestions,
        };
    }
    // The value resolves successfully, but we need to check that there
    // wasn't any funny business. If you have a theme object:
    // { msg: 'hello' } and do theme('msg.0')
    // this will resolve to 'h', which is probably not intentional, so we
    // check that all of the keys are object or array keys (i.e. not string
    // indexes)
    let isValid = true;
    for (let i = keys.length - 1; i >= 0; i--) {
        let key = keys[i];
        let parentValue = (0, dlv_1.default)(state.config, [...base, ...keys.slice(0, i)]);
        if (/^[0-9]+$/.test(key)) {
            if (!(0, isObject_1.default)(parentValue) && !Array.isArray(parentValue)) {
                isValid = false;
                break;
            }
        }
        else if (!(0, isObject_1.default)(parentValue)) {
            isValid = false;
            break;
        }
    }
    if (!isValid) {
        let reason = `'${pathToString(path)}' does not exist in your theme config.`;
        let altPath = findAlternativePath();
        if (altPath) {
            return {
                isValid: false,
                reason: `${reason} Did you mean '${pathToString(altPath)}'?`,
                suggestions: [pathToString(altPath)],
            };
        }
        return {
            isValid: false,
            reason,
            suggestions: [],
        };
    }
    return {
        isValid: true,
        value,
    };
}
exports.validateConfigPath = validateConfigPath;
function getInvalidConfigPathDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.invalidConfigPath;
    if (severity === 'ignore')
        return [];
    let diagnostics = [];
    (0, find_1.findHelperFunctionsInDocument)(state, document).forEach((helperFn) => {
        let base = helperFn.helper === 'theme' ? ['theme'] : [];
        let result = validateConfigPath(state, helperFn.path, base);
        if (result.isValid === true) {
            return;
        }
        diagnostics.push({
            code: types_1.DiagnosticKind.InvalidConfigPath,
            range: helperFn.ranges.path,
            severity: severity === 'error'
                ? 1 /* DiagnosticSeverity.Error */
                : 2 /* DiagnosticSeverity.Warning */,
            message: result.reason,
            suggestions: result.suggestions,
        });
    });
    return diagnostics;
}
exports.getInvalidConfigPathDiagnostics = getInvalidConfigPathDiagnostics;
//# sourceMappingURL=getInvalidConfigPathDiagnostics.js.map