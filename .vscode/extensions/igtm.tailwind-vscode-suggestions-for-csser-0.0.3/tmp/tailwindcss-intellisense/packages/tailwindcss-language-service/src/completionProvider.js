"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveCompletionItem = exports.doComplete = exports.completionsFromClassList = void 0;
const dlv_1 = require("dlv");
const removeMeta_1 = require("./util/removeMeta");
const color_1 = require("./util/color");
const html_1 = require("./util/html");
const css_1 = require("./util/css");
const find_1 = require("./util/find");
const stringify_1 = require("./util/stringify");
const screens_1 = require("./util/screens");
const isObject_1 = require("./util/isObject");
const emmetHelper = require("vscode-emmet-helper-bundled");
const isValidLocationForEmmetAbbreviation_1 = require("./util/isValidLocationForEmmetAbbreviation");
const js_1 = require("./util/js");
const naturalExpand_1 = require("./util/naturalExpand");
const semver = require("./util/semver");
const docsUrl_1 = require("./util/docsUrl");
const array_1 = require("./util/array");
const lexers_1 = require("./util/lexers");
const validateApply_1 = require("./util/validateApply");
const flagEnabled_1 = require("./util/flagEnabled");
const jit = require("./util/jit");
const getVariantsFromClassName_1 = require("./util/getVariantsFromClassName");
const culori = require("culori");
const becke_ch__regex__s0_0_v1__base__pl__lib_1 = require("becke-ch--regex--s0-0-v1--base--pl--lib");
const pixelEquivalents_1 = require("./util/pixelEquivalents");
let isUtil = (className) => Array.isArray(className.__info)
    ? className.__info.some((x) => x.__source === 'utilities')
    : className.__info.__source === 'utilities';
function completionsFromClassList(state, classList, classListRange, rootFontSize, filter, context) {
    let classNames = classList.split(/[\s+]/);
    const partialClassName = classNames[classNames.length - 1];
    let sep = state.separator;
    let parts = partialClassName.split(sep);
    let subset;
    let subsetKey = [];
    let isSubset = false;
    let replacementRange = {
        ...classListRange,
        start: {
            ...classListRange.start,
            character: classListRange.end.character - partialClassName.length,
        },
    };
    if (state.jit) {
        let { variants: existingVariants, offset } = (0, getVariantsFromClassName_1.getVariantsFromClassName)(state, partialClassName);
        if (context &&
            (context.triggerKind === 1 ||
                (context.triggerKind === 2 && context.triggerCharacter === '/')) &&
            partialClassName.includes('/')) {
            // modifiers
            let modifiers;
            let beforeSlash = partialClassName.split('/').slice(0, -1).join('/');
            if (state.classListContainsMetadata) {
                let baseClassName = beforeSlash.slice(offset);
                modifiers = state.classList.find((cls) => Array.isArray(cls) && cls[0] === baseClassName)?.[1]?.modifiers;
            }
            else {
                let testClass = beforeSlash + '/[0]';
                let { rules } = jit.generateRules(state, [testClass]);
                if (rules.length > 0) {
                    let opacities = (0, dlv_1.default)(state.config, 'theme.opacity', {});
                    if (!(0, isObject_1.default)(opacities)) {
                        opacities = {};
                    }
                    modifiers = Object.keys(opacities);
                }
            }
            if (modifiers) {
                return withDefaults({
                    isIncomplete: false,
                    items: modifiers.map((modifier, index) => {
                        let className = `${beforeSlash}/${modifier}`;
                        let kind = 21;
                        let documentation;
                        const color = (0, color_1.getColor)(state, className);
                        if (color !== null) {
                            kind = 16;
                            if (typeof color !== 'string' && (color.alpha ?? 1) !== 0) {
                                documentation = culori.formatRgb(color);
                            }
                        }
                        return {
                            label: className,
                            ...(documentation ? { documentation } : {}),
                            kind,
                            sortText: (0, naturalExpand_1.naturalExpand)(index),
                        };
                    }),
                }, {
                    range: replacementRange,
                    data: state.completionItemData,
                }, state.editor.capabilities.itemDefaults);
            }
        }
        replacementRange.start.character += offset;
        let important = partialClassName.substr(offset).startsWith('!');
        if (important) {
            replacementRange.start.character += 1;
        }
        let items = [];
        if (!important) {
            let variantOrder = 0;
            function variantItem(item) {
                return {
                    kind: 9,
                    data: {
                        ...(state.completionItemData ?? {}),
                        _type: 'variant',
                    },
                    command: item.insertTextFormat === 2 // Snippet
                        ? undefined
                        : {
                            title: '',
                            command: 'editor.action.triggerSuggest',
                        },
                    sortText: '-' + (0, naturalExpand_1.naturalExpand)(variantOrder++),
                    ...item,
                };
            }
            items.push(...state.variants.flatMap((variant) => {
                let items = [];
                if (variant.isArbitrary) {
                    items.push(variantItem({
                        label: `${variant.name}${variant.hasDash ? '-' : ''}[]${sep}`,
                        insertTextFormat: 2,
                        textEditText: `${variant.name}${variant.hasDash ? '-' : ''}[\${1}]${sep}\${0}`,
                        // command: {
                        //   title: '',
                        //   command: 'tailwindCSS.onInsertArbitraryVariantSnippet',
                        //   arguments: [variant.name, replacementRange],
                        // },
                    }));
                }
                else if (!existingVariants.includes(variant.name)) {
                    let shouldSortVariants = !semver.gte(state.version, '2.99.0');
                    let resultingVariants = [...existingVariants, variant.name];
                    if (shouldSortVariants) {
                        let allVariants = state.variants.map(({ name }) => name);
                        resultingVariants = resultingVariants.sort((a, b) => allVariants.indexOf(b) - allVariants.indexOf(a));
                    }
                    items.push(variantItem({
                        label: `${variant.name}${sep}`,
                        detail: variant
                            .selectors()
                            .map((selector) => (0, pixelEquivalents_1.addPixelEquivalentsToMediaQuery)(selector, rootFontSize))
                            .join(', '),
                        textEditText: resultingVariants[resultingVariants.length - 1] + sep,
                        additionalTextEdits: shouldSortVariants && resultingVariants.length > 1
                            ? [
                                {
                                    newText: resultingVariants.slice(0, resultingVariants.length - 1).join(sep) +
                                        sep,
                                    range: {
                                        start: {
                                            ...classListRange.start,
                                            character: classListRange.end.character - partialClassName.length,
                                        },
                                        end: {
                                            ...replacementRange.start,
                                            character: replacementRange.start.character,
                                        },
                                    },
                                },
                            ]
                            : [],
                    }));
                }
                if (variant.values.length) {
                    items.push(...variant.values
                        .filter((value) => !existingVariants.includes(`${variant.name}-${value}`))
                        .map((value) => variantItem({
                        label: value === 'DEFAULT'
                            ? `${variant.name}${sep}`
                            : `${variant.name}${variant.hasDash ? '-' : ''}${value}${sep}`,
                        detail: variant.selectors({ value }).join(', '),
                    })));
                }
                return items;
            }));
        }
        if (state.classList) {
            return withDefaults({
                isIncomplete: false,
                items: items.concat(state.classList.reduce((items, [className, { color }], index) => {
                    if (state.blocklist?.includes([...existingVariants, className].join(state.separator))) {
                        return items;
                    }
                    let kind = color ? 16 : 21;
                    let documentation;
                    if (color && typeof color !== 'string') {
                        documentation = culori.formatRgb(color);
                    }
                    items.push({
                        label: className,
                        kind,
                        ...(documentation ? { documentation } : {}),
                        sortText: (0, naturalExpand_1.naturalExpand)(index, state.classList.length),
                    });
                    return items;
                }, [])),
            }, {
                data: {
                    ...(state.completionItemData ?? {}),
                    ...(important ? { important } : {}),
                    variants: existingVariants,
                },
                range: replacementRange,
            }, state.editor.capabilities.itemDefaults);
        }
        return withDefaults({
            isIncomplete: false,
            items: items
                .concat(Object.keys(state.classNames.classNames)
                .filter((className) => {
                let item = state.classNames.classNames[className];
                if (existingVariants.length === 0) {
                    return item.__info;
                }
                return item.__info && isUtil(item);
            })
                .map((className, index, classNames) => {
                let kind = 21;
                let documentation;
                const color = (0, color_1.getColor)(state, className);
                if (color !== null) {
                    kind = 16;
                    if (typeof color !== 'string' && (color.alpha ?? 1) !== 0) {
                        documentation = culori.formatRgb(color);
                    }
                }
                return {
                    label: className,
                    kind,
                    ...(documentation ? { documentation } : {}),
                    sortText: (0, naturalExpand_1.naturalExpand)(index, classNames.length),
                };
            }))
                .filter((item) => {
                if (item === null) {
                    return false;
                }
                if (filter && !filter(item)) {
                    return false;
                }
                return true;
            }),
        }, {
            range: replacementRange,
            data: {
                ...(state.completionItemData ?? {}),
                variants: existingVariants,
                ...(important ? { important } : {}),
            },
        }, state.editor.capabilities.itemDefaults);
    }
    for (let i = parts.length - 1; i > 0; i--) {
        let keys = parts.slice(0, i).filter(Boolean);
        subset = (0, dlv_1.default)(state.classNames.classNames, keys);
        if (typeof subset !== 'undefined' && typeof (0, dlv_1.default)(subset, ['__info', '__rule']) === 'undefined') {
            isSubset = true;
            subsetKey = keys;
            replacementRange = {
                ...replacementRange,
                start: {
                    ...replacementRange.start,
                    character: replacementRange.start.character + keys.join(sep).length + sep.length,
                },
            };
            break;
        }
    }
    return withDefaults({
        isIncomplete: false,
        items: Object.keys(isSubset ? subset : state.classNames.classNames)
            .filter((k) => k !== '__info')
            .filter((className) => isContextItem(state, [...subsetKey, className]))
            .map((className, index, classNames) => {
            return {
                label: className + sep,
                kind: 9,
                command: {
                    title: '',
                    command: 'editor.action.triggerSuggest',
                },
                sortText: '-' + (0, naturalExpand_1.naturalExpand)(index, classNames.length),
                data: {
                    ...(state.completionItemData ?? {}),
                    className,
                    variants: subsetKey,
                },
            };
        })
            .concat(Object.keys(isSubset ? subset : state.classNames.classNames)
            .filter((className) => (0, dlv_1.default)(state.classNames.classNames, [...subsetKey, className, '__info']))
            .map((className, index, classNames) => {
            let kind = 21;
            let documentation;
            const color = (0, color_1.getColor)(state, className);
            if (color !== null) {
                kind = 16;
                if (typeof color !== 'string' && (color.alpha ?? 1) !== 0) {
                    documentation = culori.formatRgb(color);
                }
            }
            return {
                label: className,
                kind,
                ...(documentation ? { documentation } : {}),
                sortText: (0, naturalExpand_1.naturalExpand)(index, classNames.length),
            };
        }))
            .filter((item) => {
            if (item === null) {
                return false;
            }
            if (filter && !filter(item)) {
                return false;
            }
            return true;
        }),
    }, {
        range: replacementRange,
        data: {
            ...(state.completionItemData ?? {}),
            variants: subsetKey,
        },
    }, state.editor.capabilities.itemDefaults);
}
exports.completionsFromClassList = completionsFromClassList;
async function provideClassAttributeCompletions(state, document, position, context) {
    let str = document.getText({
        start: document.positionAt(Math.max(0, document.offsetAt(position) - 2000)),
        end: position,
    });
    let settings = (await state.editor.getConfiguration(document.uri)).tailwindCSS;
    let matches = (0, find_1.matchClassAttributes)(str, settings.classAttributes);
    if (matches.length === 0) {
        return null;
    }
    let match = matches[matches.length - 1];
    const lexer = match[0][0] === ':' || (match[1].startsWith('[') && match[1].endsWith(']'))
        ? (0, lexers_1.getComputedClassAttributeLexer)()
        : (0, lexers_1.getClassAttributeLexer)();
    lexer.reset(str.substr(match.index + match[0].length - 1));
    try {
        let tokens = Array.from(lexer);
        let last = tokens[tokens.length - 1];
        if (last.type.startsWith('start') || last.type === 'classlist' || last.type.startsWith('arb')) {
            let classList = '';
            for (let i = tokens.length - 1; i >= 0; i--) {
                if (tokens[i].type === 'classlist' || tokens[i].type.startsWith('arb')) {
                    classList = tokens[i].value + classList;
                }
                else {
                    break;
                }
            }
            return completionsFromClassList(state, classList, {
                start: {
                    line: position.line,
                    character: position.character - classList.length,
                },
                end: position,
            }, settings.rootFontSize, undefined, context);
        }
    }
    catch (_) { }
    return null;
}
async function provideCustomClassNameCompletions(state, document, position, context) {
    const settings = await state.editor.getConfiguration(document.uri);
    const regexes = settings.tailwindCSS.experimental.classRegex;
    if (regexes.length === 0)
        return null;
    const positionOffset = document.offsetAt(position);
    const searchRange = {
        start: document.positionAt(0),
        end: document.positionAt(positionOffset + 2000),
    };
    let str = document.getText(searchRange);
    for (let i = 0; i < regexes.length; i++) {
        try {
            let [containerRegexString, classRegexString] = Array.isArray(regexes[i])
                ? regexes[i]
                : [regexes[i]];
            let containerRegex = new becke_ch__regex__s0_0_v1__base__pl__lib_1.default(containerRegexString, 'g');
            let containerMatch;
            while ((containerMatch = containerRegex.exec(str)) !== null) {
                const searchStart = document.offsetAt(searchRange.start);
                const matchStart = searchStart + containerMatch.index[1];
                const matchEnd = matchStart + containerMatch[1].length;
                const cursor = document.offsetAt(position);
                if (cursor >= matchStart && cursor <= matchEnd) {
                    let classList;
                    if (classRegexString) {
                        let classRegex = new becke_ch__regex__s0_0_v1__base__pl__lib_1.default(classRegexString, 'g');
                        let classMatch;
                        while ((classMatch = classRegex.exec(containerMatch[1])) !== null) {
                            const classMatchStart = matchStart + classMatch.index[1];
                            const classMatchEnd = classMatchStart + classMatch[1].length;
                            if (cursor >= classMatchStart && cursor <= classMatchEnd) {
                                classList = classMatch[1].substr(0, cursor - classMatchStart);
                            }
                        }
                        if (typeof classList === 'undefined') {
                            throw Error();
                        }
                    }
                    else {
                        classList = containerMatch[1].substr(0, cursor - matchStart);
                    }
                    return completionsFromClassList(state, classList, {
                        start: {
                            line: position.line,
                            character: position.character - classList.length,
                        },
                        end: position,
                    }, settings.tailwindCSS.rootFontSize, undefined, context);
                }
            }
        }
        catch (_) { }
    }
    return null;
}
async function provideAtApplyCompletions(state, document, position, context) {
    let settings = (await state.editor.getConfiguration(document.uri)).tailwindCSS;
    let str = document.getText({
        start: { line: Math.max(position.line - 30, 0), character: 0 },
        end: position,
    });
    const match = (0, find_1.findLast)(/@apply\s+(?<classList>[^;}]*)$/gi, str);
    if (match === null) {
        return null;
    }
    const classList = match.groups.classList;
    return completionsFromClassList(state, classList, {
        start: {
            line: position.line,
            character: position.character - classList.length,
        },
        end: position,
    }, settings.rootFontSize, (item) => {
        if (item.kind === 9) {
            return (semver.gte(state.version, '2.0.0-alpha.1') || (0, flagEnabled_1.flagEnabled)(state, 'applyComplexClasses'));
        }
        let variants = item.data?.variants ?? [];
        let className = item.data?.className ?? item.label;
        let validated = (0, validateApply_1.validateApply)(state, [...variants, className]);
        return validated !== null && validated.isApplyable === true;
    }, context);
}
const NUMBER_REGEX = /^(\d+\.?|\d*\.\d+)$/;
function isNumber(str) {
    return NUMBER_REGEX.test(str);
}
async function provideClassNameCompletions(state, document, position, context) {
    if ((0, css_1.isCssContext)(state, document, position)) {
        return provideAtApplyCompletions(state, document, position, context);
    }
    if ((0, html_1.isHtmlContext)(state, document, position) || (0, js_1.isJsxContext)(state, document, position)) {
        return provideClassAttributeCompletions(state, document, position, context);
    }
    return null;
}
function provideCssHelperCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        // read one extra character so we can see if it's a ] later
        end: { line: position.line, character: position.character + 1 },
    });
    const match = text
        .substr(0, text.length - 1) // don't include that extra character from earlier
        .match(/[\s:;/*(){}](?<helper>config|theme)\(\s*['"]?(?<path>[^)'"]*)$/);
    if (match === null) {
        return null;
    }
    let alpha;
    let path = match.groups.path.replace(/^['"]+/g, '');
    let matches = path.match(/^([^\s]+)(?![^\[]*\])(?:\s*\/\s*([^\/\s]*))$/);
    if (matches) {
        path = matches[1];
        alpha = matches[2];
    }
    if (alpha !== undefined) {
        return null;
    }
    let base = match.groups.helper === 'config' ? state.config : (0, dlv_1.default)(state.config, 'theme', {});
    let parts = path.split(/([\[\].]+)/);
    let keys = parts.filter((_, i) => i % 2 === 0);
    let separators = parts.filter((_, i) => i % 2 !== 0);
    // let obj =
    //   keys.length === 1 ? base : dlv(base, keys.slice(0, keys.length - 1), {})
    // if (!isObject(obj)) return null
    function totalLength(arr) {
        return arr.reduce((acc, cur) => acc + cur.length, 0);
    }
    let obj;
    let offset = keys[keys.length - 1].length;
    let separator = separators.length ? separators[separators.length - 1] : null;
    if (keys.length === 1) {
        obj = base;
    }
    else {
        for (let i = keys.length - 1; i > 0; i--) {
            let o = (0, dlv_1.default)(base, keys.slice(0, i));
            if ((0, isObject_1.default)(o)) {
                obj = o;
                offset = totalLength(parts.slice(i * 2));
                separator = separators[i - 1];
                break;
            }
        }
    }
    if (!obj)
        return null;
    let editRange = {
        start: {
            line: position.line,
            character: position.character - offset,
        },
        end: position,
    };
    return withDefaults({
        isIncomplete: false,
        items: Object.keys(obj)
            .sort((a, z) => {
            let aIsNumber = isNumber(a);
            let zIsNumber = isNumber(z);
            if (aIsNumber && !zIsNumber) {
                return -1;
            }
            if (!aIsNumber && zIsNumber) {
                return 1;
            }
            if (aIsNumber && zIsNumber) {
                return parseFloat(a) - parseFloat(z);
            }
            return 0;
        })
            .map((item, index, items) => {
            let color = (0, color_1.getColorFromValue)(obj[item]);
            const replaceDot = item.indexOf('.') !== -1 && separator && separator.endsWith('.');
            const insertClosingBrace = text.charAt(text.length - 1) !== ']' &&
                (replaceDot || (separator && separator.endsWith('[')));
            const detail = (0, stringify_1.stringifyConfigValue)(obj[item]);
            return {
                label: item,
                sortText: (0, naturalExpand_1.naturalExpand)(index, items.length),
                commitCharacters: [!item.includes('.') && '.', !item.includes('[') && '['].filter(Boolean),
                kind: color ? 16 : (0, isObject_1.default)(obj[item]) ? 9 : 10,
                // VS Code bug causes some values to not display in some cases
                detail: detail === '0' || detail === 'transparent' ? `${detail} ` : detail,
                ...(color && typeof color !== 'string' && (color.alpha ?? 1) !== 0
                    ? { documentation: culori.formatRgb(color) }
                    : {}),
                ...(insertClosingBrace ? { textEditText: `${item}]` } : {}),
                additionalTextEdits: replaceDot
                    ? [
                        {
                            newText: '[',
                            range: {
                                start: {
                                    ...editRange.start,
                                    character: editRange.start.character - 1,
                                },
                                end: editRange.start,
                            },
                        },
                    ]
                    : [],
            };
        }),
    }, {
        range: editRange,
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'helper',
        },
    }, state.editor.capabilities.itemDefaults);
}
function provideTailwindDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        end: position,
    });
    const match = text.match(/^\s*@tailwind\s+(?<partial>[^\s]*)$/i);
    if (match === null)
        return null;
    let items = [
        semver.gte(state.version, '1.0.0-beta.1')
            ? {
                label: 'base',
                documentation: {
                    kind: 'markdown',
                    value: `This injects Tailwind’s base styles and any base styles registered by plugins.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
                },
            }
            : {
                label: 'preflight',
                documentation: {
                    kind: 'markdown',
                    value: `This injects Tailwind’s base styles, which is a combination of Normalize.css and some additional base styles.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
                },
            },
        {
            label: 'components',
            documentation: {
                kind: 'markdown',
                value: `This injects Tailwind’s component classes and any component classes registered by plugins.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
            },
        },
        {
            label: 'utilities',
            documentation: {
                kind: 'markdown',
                value: `This injects Tailwind’s utility classes and any utility classes registered by plugins.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
            },
        },
        state.jit && semver.gte(state.version, '2.1.99')
            ? {
                label: 'variants',
                documentation: {
                    kind: 'markdown',
                    value: `Use this directive to control where Tailwind injects the utility variants.\n\nThis directive is considered an advanced escape hatch and it is recommended to omit it whenever possible. If omitted, Tailwind will append these classes to the very end of your stylesheet by default.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'just-in-time-mode#variants-are-inserted-at-tailwind-variants')})`,
                },
            }
            : {
                label: 'screens',
                documentation: {
                    kind: 'markdown',
                    value: `Use this directive to control where Tailwind injects the responsive variations of each utility.\n\nIf omitted, Tailwind will append these classes to the very end of your stylesheet by default.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
                },
            },
    ];
    return withDefaults({
        isIncomplete: false,
        items: items.map((item) => ({
            ...item,
            kind: 21,
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: '@tailwind',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - match.groups.partial.length,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
function provideVariantsDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    if (semver.gte(state.version, '2.99.0')) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        end: position,
    });
    const match = text.match(/^\s*@variants\s+(?<partial>[^}]*)$/i);
    if (match === null)
        return null;
    const parts = match.groups.partial.split(/\s*,\s*/);
    if (/\s+/.test(parts[parts.length - 1]))
        return null;
    let possibleVariants = state.variants.flatMap((variant) => {
        if (variant.values.length) {
            return variant.values.map((value) => value === 'DEFAULT' ? variant.name : `${variant.name}${variant.hasDash ? '-' : ''}${value}`);
        }
        return [variant.name];
    });
    const existingVariants = parts.slice(0, parts.length - 1);
    if (state.jit) {
        possibleVariants.unshift('responsive');
        possibleVariants = possibleVariants.filter((v) => !state.screens.includes(v));
    }
    return withDefaults({
        isIncomplete: false,
        items: possibleVariants
            .filter((v) => existingVariants.indexOf(v) === -1)
            .map((variant, index, variants) => ({
            // TODO: detail
            label: variant,
            kind: 21,
            sortText: (0, naturalExpand_1.naturalExpand)(index, variants.length),
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'variant',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - parts[parts.length - 1].length,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
function provideLayerDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        end: position,
    });
    const match = text.match(/^\s*@layer\s+(?<partial>[^\s]*)$/i);
    if (match === null)
        return null;
    return withDefaults({
        isIncomplete: false,
        items: ['base', 'components', 'utilities'].map((layer, index, layers) => ({
            label: layer,
            kind: 21,
            sortText: (0, naturalExpand_1.naturalExpand)(index, layers.length),
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'layer',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - match.groups.partial.length,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
function withDefaults(completionList, defaults, supportedDefaults) {
    let defaultData = supportedDefaults.includes('data');
    let defaultRange = supportedDefaults.includes('editRange');
    return {
        ...completionList,
        ...(defaultData || defaultRange
            ? {
                itemDefaults: {
                    ...(defaultData && defaults.data ? { data: defaults.data } : {}),
                    ...(defaultRange && defaults.range ? { editRange: defaults.range } : {}),
                },
            }
            : {}),
        items: defaultData && defaultRange
            ? completionList.items
            : completionList.items.map(({ textEditText, ...item }) => ({
                ...item,
                ...(defaultData || !defaults.data || item.data ? {} : { data: defaults.data }),
                ...(defaultRange || !defaults.range
                    ? textEditText
                        ? { textEditText }
                        : {}
                    : {
                        textEdit: {
                            newText: textEditText ?? item.label,
                            range: defaults.range,
                        },
                    }),
            })),
    };
}
function provideScreenDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        end: position,
    });
    const match = text.match(/^\s*@screen\s+(?<partial>[^\s]*)$/i);
    if (match === null)
        return null;
    const screens = (0, dlv_1.default)(state.config, ['screens'], (0, dlv_1.default)(state.config, ['theme', 'screens'], {}));
    if (!(0, isObject_1.default)(screens))
        return null;
    return withDefaults({
        isIncomplete: false,
        items: Object.keys(screens).map((screen, index) => ({
            label: screen,
            kind: 21,
            sortText: (0, naturalExpand_1.naturalExpand)(index),
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'screen',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - match.groups.partial.length,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
function provideCssDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    let text = document.getText({
        start: { line: position.line, character: 0 },
        end: position,
    });
    const match = text.match(/^\s*@(?<partial>[a-z]*)$/i);
    if (match === null)
        return null;
    const items = [
        {
            label: '@tailwind',
            documentation: {
                kind: 'markdown',
                value: `Use the \`@tailwind\` directive to insert Tailwind’s \`base\`, \`components\`, \`utilities\` and \`${state.jit && semver.gte(state.version, '2.1.99') ? 'variants' : 'screens'}\` styles into your CSS.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#tailwind')})`,
            },
        },
        {
            label: '@screen',
            documentation: {
                kind: 'markdown',
                value: `The \`@screen\` directive allows you to create media queries that reference your breakpoints by name instead of duplicating their values in your own CSS.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#screen')})`,
            },
        },
        {
            label: '@apply',
            documentation: {
                kind: 'markdown',
                value: `Use \`@apply\` to inline any existing utility classes into your own custom CSS.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#apply')})`,
            },
        },
        ...(semver.gte(state.version, '1.8.0')
            ? [
                {
                    label: '@layer',
                    documentation: {
                        kind: 'markdown',
                        value: `Use the \`@layer\` directive to tell Tailwind which "bucket" a set of custom styles belong to. Valid layers are \`base\`, \`components\`, and \`utilities\`.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#layer')})`,
                    },
                },
            ]
            : []),
        ...(semver.gte(state.version, '2.99.0')
            ? []
            : [
                {
                    label: '@variants',
                    documentation: {
                        kind: 'markdown',
                        value: `You can generate \`responsive\`, \`hover\`, \`focus\`, \`active\`, and other variants of your own utilities by wrapping their definitions in the \`@variants\` directive.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#variants')})`,
                    },
                },
                {
                    label: '@responsive',
                    documentation: {
                        kind: 'markdown',
                        value: `You can generate responsive variants of your own classes by wrapping their definitions in the \`@responsive\` directive.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#responsive')})`,
                    },
                },
            ]),
        ...(semver.gte(state.version, '3.2.0')
            ? [
                {
                    label: '@config',
                    documentation: {
                        kind: 'markdown',
                        value: `Use the \`@config\` directive to specify which config file Tailwind should use when compiling that CSS file.\n\n[Tailwind CSS Documentation](${(0, docsUrl_1.docsUrl)(state.version, 'functions-and-directives/#config')})`,
                    },
                },
            ]
            : []),
    ];
    return withDefaults({
        isIncomplete: false,
        items: items.map((item) => ({
            ...item,
            kind: 14,
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'directive',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - match.groups.partial.length - 1,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
async function provideConfigDirectiveCompletions(state, document, position) {
    if (!(0, css_1.isCssContext)(state, document, position)) {
        return null;
    }
    if (!semver.gte(state.version, '3.2.0')) {
        return null;
    }
    let text = document.getText({ start: { line: position.line, character: 0 }, end: position });
    let match = text.match(/@config\s*(?<partial>'[^']*|"[^"]*)$/);
    if (!match) {
        return null;
    }
    let partial = match.groups.partial.slice(1); // remove quote
    let valueBeforeLastSlash = partial.substring(0, partial.lastIndexOf('/'));
    let valueAfterLastSlash = partial.substring(partial.lastIndexOf('/') + 1);
    return withDefaults({
        isIncomplete: false,
        items: (await state.editor.readDirectory(document, valueBeforeLastSlash || '.'))
            .filter(([name, type]) => type.isDirectory || /\.c?js$/.test(name))
            .map(([name, type]) => ({
            label: type.isDirectory ? name + '/' : name,
            kind: type.isDirectory ? 19 : 17,
            command: type.isDirectory
                ? { command: 'editor.action.triggerSuggest', title: '' }
                : undefined,
        })),
    }, {
        data: {
            ...(state.completionItemData ?? {}),
            _type: 'filesystem',
        },
        range: {
            start: {
                line: position.line,
                character: position.character - valueAfterLastSlash.length,
            },
            end: position,
        },
    }, state.editor.capabilities.itemDefaults);
}
async function provideEmmetCompletions(state, document, position) {
    let settings = await state.editor.getConfiguration(document.uri);
    if (settings.tailwindCSS.emmetCompletions !== true)
        return null;
    const isHtml = !(0, js_1.isJsDoc)(state, document) && (0, html_1.isHtmlContext)(state, document, position);
    const isJs = (0, js_1.isJsDoc)(state, document) || (0, js_1.isJsxContext)(state, document, position);
    const syntax = isHtml ? 'html' : isJs ? 'jsx' : null;
    if (syntax === null) {
        return null;
    }
    const extractAbbreviationResults = emmetHelper.extractAbbreviation(document, position, true);
    if (!extractAbbreviationResults ||
        !emmetHelper.isAbbreviationValid(syntax, extractAbbreviationResults.abbreviation)) {
        return null;
    }
    if (!(0, isValidLocationForEmmetAbbreviation_1.isValidLocationForEmmetAbbreviation)(document, extractAbbreviationResults.abbreviationRange)) {
        return null;
    }
    if (isJs) {
        const abbreviation = extractAbbreviationResults.abbreviation;
        if (abbreviation.startsWith('this.')) {
            return null;
        }
        const symbols = await state.editor.getDocumentSymbols(document.uri);
        if (symbols &&
            symbols.find((symbol) => abbreviation === symbol.name ||
                (abbreviation.startsWith(symbol.name + '.') && !/>|\*|\+/.test(abbreviation)))) {
            return null;
        }
    }
    const emmetItems = emmetHelper.doComplete(document, position, syntax, {});
    if (!emmetItems || !emmetItems.items || emmetItems.items.length !== 1) {
        return null;
    }
    // https://github.com/microsoft/vscode/issues/86941
    if (emmetItems.items[0].label === 'widows: ;') {
        return null;
    }
    const parts = emmetItems.items[0].label.split('.');
    if (parts.length < 2)
        return null;
    return completionsFromClassList(state, parts[parts.length - 1], {
        start: {
            line: position.line,
            character: position.character - parts[parts.length - 1].length,
        },
        end: position,
    }, settings.tailwindCSS.rootFontSize);
}
async function doComplete(state, document, position, context) {
    if (state === null)
        return { items: [], isIncomplete: false };
    const result = (await provideClassNameCompletions(state, document, position, context)) ||
        provideCssHelperCompletions(state, document, position) ||
        provideCssDirectiveCompletions(state, document, position) ||
        provideScreenDirectiveCompletions(state, document, position) ||
        provideVariantsDirectiveCompletions(state, document, position) ||
        provideTailwindDirectiveCompletions(state, document, position) ||
        provideLayerDirectiveCompletions(state, document, position) ||
        (await provideConfigDirectiveCompletions(state, document, position)) ||
        (await provideCustomClassNameCompletions(state, document, position, context));
    if (result)
        return result;
    return provideEmmetCompletions(state, document, position);
}
exports.doComplete = doComplete;
async function resolveCompletionItem(state, item) {
    if (['helper', 'directive', 'variant', 'layer', '@tailwind', 'filesystem'].includes(item.data?._type)) {
        return item;
    }
    if (item.data?._type === 'screen') {
        let screens = (0, dlv_1.default)(state.config, ['theme', 'screens'], (0, dlv_1.default)(state.config, ['screens'], {}));
        if (!(0, isObject_1.default)(screens))
            screens = {};
        item.detail = (0, screens_1.stringifyScreen)(screens[item.label]);
        return item;
    }
    let className = item.data?.className ?? item.label;
    if (item.data?.important) {
        className = `!${className}`;
    }
    let variants = item.data?.variants ?? [];
    if (state.jit) {
        if (item.kind === 9)
            return item;
        if (item.detail && item.documentation)
            return item;
        let { root, rules } = jit.generateRules(state, [[...variants, className].join(state.separator)]);
        if (rules.length === 0)
            return item;
        if (!item.detail) {
            if (rules.length === 1) {
                item.detail = await jit.stringifyDecls(state, rules[0]);
            }
            else {
                item.detail = `${rules.length} rules`;
            }
        }
        if (!item.documentation) {
            item.documentation = {
                kind: 'markdown',
                value: ['```css', await jit.stringifyRoot(state, root), '```'].join('\n'),
            };
        }
        return item;
    }
    const rules = (0, dlv_1.default)(state.classNames.classNames, [...variants, className, '__info']);
    if (item.kind === 9) {
        item.detail = state.classNames.context[className].join(', ');
    }
    else {
        item.detail = await getCssDetail(state, rules);
        if (!item.documentation) {
            const settings = await state.editor.getConfiguration();
            const css = (0, stringify_1.stringifyCss)([...variants, className].join(':'), rules, settings);
            if (css) {
                item.documentation = {
                    kind: 'markdown',
                    value: ['```css', css, '```'].join('\n'),
                };
            }
        }
    }
    return item;
}
exports.resolveCompletionItem = resolveCompletionItem;
function isContextItem(state, keys) {
    const item = (0, dlv_1.default)(state.classNames.classNames, [keys]);
    if (!(0, isObject_1.default)(item)) {
        return false;
    }
    if (!state.classNames.context[keys[keys.length - 1]]) {
        return false;
    }
    if (Object.keys(item).filter((x) => x !== '__info').length > 0) {
        return true;
    }
    return (0, isObject_1.default)(item.__info) && !item.__info.__rule;
}
function stringifyDecls(obj, settings) {
    let props = Object.keys(obj);
    let nonCustomProps = props.filter((prop) => !prop.startsWith('--'));
    if (props.length !== nonCustomProps.length && nonCustomProps.length !== 0) {
        props = nonCustomProps;
    }
    return props
        .map((prop) => (0, array_1.ensureArray)(obj[prop])
        .map((value) => {
        if (settings.tailwindCSS.showPixelEquivalents) {
            value = (0, pixelEquivalents_1.addPixelEquivalentsToValue)(value, settings.tailwindCSS.rootFontSize);
        }
        return `${prop}: ${value};`;
    })
        .join(' '))
        .join(' ');
}
async function getCssDetail(state, className) {
    if (Array.isArray(className)) {
        return `${className.length} rules`;
    }
    if (className.__rule === true) {
        const settings = await state.editor.getConfiguration();
        return stringifyDecls((0, removeMeta_1.default)(className), settings);
    }
    return null;
}
//# sourceMappingURL=completionProvider.js.map