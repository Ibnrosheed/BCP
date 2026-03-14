"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCssConflictDiagnostics = void 0;
const joinWithAnd_1 = require("../util/joinWithAnd");
const types_1 = require("./types");
const find_1 = require("../util/find");
const getClassNameDecls_1 = require("../util/getClassNameDecls");
const getClassNameMeta_1 = require("../util/getClassNameMeta");
const array_1 = require("../util/array");
const jit = require("../util/jit");
function isCustomProperty(property) {
    return property.startsWith('--');
}
function isAtRule(node) {
    return node.type === 'atrule';
}
function isKeyframes(rule) {
    let parent = rule.parent;
    if (!parent) {
        return false;
    }
    if (isAtRule(parent) && parent.name === 'keyframes') {
        return true;
    }
    return false;
}
function getRuleProperties(rule) {
    let properties = [];
    rule.walkDecls(({ prop }) => {
        properties.push(prop);
    });
    // if (properties.findIndex((p) => !isCustomProperty(p)) > -1) {
    //   properties = properties.filter((p) => !isCustomProperty(p))
    // }
    return properties;
}
async function getCssConflictDiagnostics(state, document, settings) {
    let severity = settings.tailwindCSS.lint.cssConflict;
    if (severity === 'ignore')
        return [];
    let diagnostics = [];
    const classLists = await (0, find_1.findClassListsInDocument)(state, document);
    classLists.forEach((classList) => {
        const classNames = (0, find_1.getClassNamesInClassList)(classList, state.blocklist);
        classNames.forEach((className, index) => {
            if (state.jit) {
                let { rules } = jit.generateRules(state, [className.className], (rule) => !isKeyframes(rule));
                if (rules.length === 0) {
                    return;
                }
                let info = rules.map((rule) => {
                    let properties = getRuleProperties(rule);
                    let context = jit.getRuleContext(state, rule, className.className);
                    return { context, properties };
                });
                let otherClassNames = classNames.filter((_className, i) => i !== index);
                let conflictingClassNames = otherClassNames.filter((otherClassName) => {
                    let { rules: otherRules } = jit.generateRules(state, [otherClassName.className], (rule) => !isKeyframes(rule));
                    if (otherRules.length !== rules.length) {
                        return false;
                    }
                    let propertiesAreComparable = false;
                    for (let i = 0; i < otherRules.length; i++) {
                        let otherRule = otherRules[i];
                        let properties = getRuleProperties(otherRule);
                        if (info[i].properties.length > 0 && properties.length > 0) {
                            propertiesAreComparable = true;
                        }
                        if (!(0, array_1.equal)(info[i].properties, properties)) {
                            return false;
                        }
                        let context = jit.getRuleContext(state, otherRule, otherClassName.className);
                        if (!(0, array_1.equal)(info[i].context, context)) {
                            return false;
                        }
                    }
                    if (!propertiesAreComparable) {
                        return false;
                    }
                    return true;
                });
                if (conflictingClassNames.length === 0)
                    return;
                diagnostics.push({
                    code: types_1.DiagnosticKind.CssConflict,
                    className,
                    otherClassNames: conflictingClassNames,
                    range: className.range,
                    severity: severity === 'error'
                        ? 1 /* DiagnosticSeverity.Error */
                        : 2 /* DiagnosticSeverity.Warning */,
                    message: `'${className.className}' applies the same CSS properties as ${(0, joinWithAnd_1.joinWithAnd)(conflictingClassNames.map((conflictingClassName) => `'${conflictingClassName.className}'`))}.`,
                    relatedInformation: conflictingClassNames.map((conflictingClassName) => {
                        return {
                            message: conflictingClassName.className,
                            location: {
                                uri: document.uri,
                                range: conflictingClassName.range,
                            },
                        };
                    }),
                });
                return;
            }
            let decls = (0, getClassNameDecls_1.getClassNameDecls)(state, className.className);
            if (!decls)
                return;
            let properties = Object.keys(decls);
            let meta = (0, getClassNameMeta_1.getClassNameMeta)(state, className.className);
            let otherClassNames = classNames.filter((_className, i) => i !== index);
            let conflictingClassNames = otherClassNames.filter((otherClassName) => {
                let otherDecls = (0, getClassNameDecls_1.getClassNameDecls)(state, otherClassName.className);
                if (!otherDecls)
                    return false;
                let otherMeta = (0, getClassNameMeta_1.getClassNameMeta)(state, otherClassName.className);
                return ((0, array_1.equal)(properties, Object.keys(otherDecls)) &&
                    !Array.isArray(meta) &&
                    !Array.isArray(otherMeta) &&
                    (0, array_1.equal)(meta.context, otherMeta.context) &&
                    (0, array_1.equal)(meta.pseudo, otherMeta.pseudo) &&
                    meta.scope === otherMeta.scope);
            });
            if (conflictingClassNames.length === 0)
                return;
            diagnostics.push({
                code: types_1.DiagnosticKind.CssConflict,
                className,
                otherClassNames: conflictingClassNames,
                range: className.range,
                severity: severity === 'error'
                    ? 1 /* DiagnosticSeverity.Error */
                    : 2 /* DiagnosticSeverity.Warning */,
                message: `'${className.className}' applies the same CSS ${properties.length === 1 ? 'property' : 'properties'} as ${(0, joinWithAnd_1.joinWithAnd)(conflictingClassNames.map((conflictingClassName) => `'${conflictingClassName.className}'`))}.`,
                relatedInformation: conflictingClassNames.map((conflictingClassName) => {
                    return {
                        message: conflictingClassName.className,
                        location: {
                            uri: document.uri,
                            range: conflictingClassName.range,
                        },
                    };
                }),
            });
        });
    });
    return diagnostics;
}
exports.getCssConflictDiagnostics = getCssConflictDiagnostics;
//# sourceMappingURL=getCssConflictDiagnostics.js.map