"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findClassNameAtPosition = exports.indexToPosition = exports.findHelperFunctionsInRange = exports.findHelperFunctionsInDocument = exports.findClassListsInDocument = exports.findClassListsInRange = exports.findClassListsInHtmlRange = exports.matchClassAttributes = exports.findClassListsInCssRange = exports.findClassNamesInDocument = exports.findClassNamesInRange = exports.getClassNamesInClassList = exports.findLast = exports.findAll = void 0;
const line_column_1 = require("line-column");
const css_1 = require("./css");
const html_1 = require("./html");
const isWithinRange_1 = require("./isWithinRange");
const js_1 = require("./js");
const array_1 = require("./array");
const lexers_1 = require("./lexers");
const getLanguageBoundaries_1 = require("./getLanguageBoundaries");
const resolveRange_1 = require("./resolveRange");
const becke_ch__regex__s0_0_v1__base__pl__lib_1 = require("becke-ch--regex--s0-0-v1--base--pl--lib");
const doc_1 = require("./doc");
const languages_1 = require("./languages");
function findAll(re, str) {
    let match;
    let matches = [];
    while ((match = re.exec(str)) !== null) {
        matches.push({ ...match });
    }
    return matches;
}
exports.findAll = findAll;
function findLast(re, str) {
    const matches = findAll(re, str);
    if (matches.length === 0) {
        return null;
    }
    return matches[matches.length - 1];
}
exports.findLast = findLast;
function getClassNamesInClassList({ classList, range, important }, blocklist) {
    const parts = classList.split(/(\s+)/);
    const names = [];
    let index = 0;
    for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 0 && !blocklist.includes(parts[i])) {
            const start = indexToPosition(classList, index);
            const end = indexToPosition(classList, index + parts[i].length);
            names.push({
                className: parts[i],
                classList: {
                    classList,
                    range,
                    important,
                },
                relativeRange: {
                    start,
                    end,
                },
                range: {
                    start: {
                        line: range.start.line + start.line,
                        character: (end.line === 0 ? range.start.character : 0) + start.character,
                    },
                    end: {
                        line: range.start.line + end.line,
                        character: (end.line === 0 ? range.start.character : 0) + end.character,
                    },
                },
            });
        }
        index += parts[i].length;
    }
    return names;
}
exports.getClassNamesInClassList = getClassNamesInClassList;
async function findClassNamesInRange(state, doc, range, mode, includeCustom = true) {
    const classLists = await findClassListsInRange(state, doc, range, mode, includeCustom);
    return (0, array_1.flatten)(classLists.map((classList) => getClassNamesInClassList(classList, state.blocklist)));
}
exports.findClassNamesInRange = findClassNamesInRange;
async function findClassNamesInDocument(state, doc) {
    const classLists = await findClassListsInDocument(state, doc);
    return (0, array_1.flatten)(classLists.map((classList) => getClassNamesInClassList(classList, state.blocklist)));
}
exports.findClassNamesInDocument = findClassNamesInDocument;
function findClassListsInCssRange(state, doc, range) {
    const text = (0, doc_1.getTextWithoutComments)(doc, 'css', range);
    let regex = (0, languages_1.isSemicolonlessCssLanguage)(doc.languageId, state.editor?.userLanguages)
        ? /(@apply\s+)(?<classList>[^}\r\n]+?)(?<important>\s*!important)?(?:\r|\n|}|$)/g
        : /(@apply\s+)(?<classList>[^;}]+?)(?<important>\s*!important)?\s*[;}]/g;
    const matches = findAll(regex, text);
    const globalStart = range ? range.start : { line: 0, character: 0 };
    return matches.map((match) => {
        const start = indexToPosition(text, match.index + match[1].length);
        const end = indexToPosition(text, match.index + match[1].length + match.groups.classList.length);
        return {
            classList: match.groups.classList,
            important: Boolean(match.groups.important),
            range: {
                start: {
                    line: globalStart.line + start.line,
                    character: (end.line === 0 ? globalStart.character : 0) + start.character,
                },
                end: {
                    line: globalStart.line + end.line,
                    character: (end.line === 0 ? globalStart.character : 0) + end.character,
                },
            },
        };
    });
}
exports.findClassListsInCssRange = findClassListsInCssRange;
async function findCustomClassLists(state, doc, range) {
    const settings = await state.editor.getConfiguration(doc.uri);
    const regexes = settings.tailwindCSS.experimental.classRegex;
    if (!Array.isArray(regexes) || regexes.length === 0)
        return [];
    const text = doc.getText(range ? { ...range, start: doc.positionAt(0) } : undefined);
    const result = [];
    for (let i = 0; i < regexes.length; i++) {
        try {
            let [containerRegexString, classRegexString] = Array.isArray(regexes[i])
                ? regexes[i]
                : [regexes[i]];
            let containerRegex = new becke_ch__regex__s0_0_v1__base__pl__lib_1.default(containerRegexString, 'g');
            let containerMatch;
            while ((containerMatch = containerRegex.exec(text)) !== null) {
                const searchStart = doc.offsetAt({ line: 0, character: 0 });
                const matchStart = searchStart + containerMatch.index[1];
                const matchEnd = matchStart + containerMatch[1].length;
                if (classRegexString) {
                    let classRegex = new becke_ch__regex__s0_0_v1__base__pl__lib_1.default(classRegexString, 'g');
                    let classMatch;
                    while ((classMatch = classRegex.exec(containerMatch[1])) !== null) {
                        const classMatchStart = matchStart + classMatch.index[1];
                        const classMatchEnd = classMatchStart + classMatch[1].length;
                        result.push({
                            classList: classMatch[1],
                            range: {
                                start: doc.positionAt(classMatchStart),
                                end: doc.positionAt(classMatchEnd),
                            },
                        });
                    }
                }
                else {
                    result.push({
                        classList: containerMatch[1],
                        range: {
                            start: doc.positionAt(matchStart),
                            end: doc.positionAt(matchEnd),
                        },
                    });
                }
            }
        }
        catch (_) { }
    }
    return result;
}
function matchClassAttributes(text, attributes) {
    const attrs = attributes.filter((x) => typeof x === 'string').flatMap((a) => [a, `\\[${a}\\]`]);
    const re = /(?:\s|:|\()(ATTRS)\s*=\s*['"`{]/;
    return findAll(new RegExp(re.source.replace('ATTRS', attrs.join('|')), 'gi'), text);
}
exports.matchClassAttributes = matchClassAttributes;
async function findClassListsInHtmlRange(state, doc, type, range) {
    const text = (0, doc_1.getTextWithoutComments)(doc, type, range);
    const matches = matchClassAttributes(text, (await state.editor.getConfiguration(doc.uri)).tailwindCSS.classAttributes);
    const result = [];
    matches.forEach((match) => {
        const subtext = text.substr(match.index + match[0].length - 1);
        let lexer = match[0][0] === ':' || (match[1].startsWith('[') && match[1].endsWith(']'))
            ? (0, lexers_1.getComputedClassAttributeLexer)()
            : (0, lexers_1.getClassAttributeLexer)();
        lexer.reset(subtext);
        let classLists = [];
        let token;
        let currentClassList;
        try {
            for (let token of lexer) {
                if (token.type === 'classlist' || token.type.startsWith('arb')) {
                    if (currentClassList) {
                        currentClassList.value += token.value;
                    }
                    else {
                        currentClassList = {
                            value: token.value,
                            offset: token.offset,
                        };
                    }
                }
                else {
                    if (currentClassList) {
                        classLists.push({
                            value: currentClassList.value,
                            offset: currentClassList.offset,
                        });
                    }
                    currentClassList = undefined;
                }
            }
        }
        catch (_) { }
        if (currentClassList) {
            classLists.push({
                value: currentClassList.value,
                offset: currentClassList.offset,
            });
        }
        result.push(...classLists
            .map(({ value, offset }) => {
            if (value.trim() === '') {
                return null;
            }
            const before = value.match(/^\s*/);
            const beforeOffset = before === null ? 0 : before[0].length;
            const after = value.match(/\s*$/);
            const afterOffset = after === null ? 0 : -after[0].length;
            const start = indexToPosition(text, match.index + match[0].length - 1 + offset + beforeOffset);
            const end = indexToPosition(text, match.index + match[0].length - 1 + offset + value.length + afterOffset);
            return {
                classList: value.substr(beforeOffset, value.length + afterOffset),
                range: {
                    start: {
                        line: (range?.start.line || 0) + start.line,
                        character: (end.line === 0 ? range?.start.character || 0 : 0) + start.character,
                    },
                    end: {
                        line: (range?.start.line || 0) + end.line,
                        character: (end.line === 0 ? range?.start.character || 0 : 0) + end.character,
                    },
                },
            };
        })
            .filter((x) => x !== null));
    });
    return result;
}
exports.findClassListsInHtmlRange = findClassListsInHtmlRange;
async function findClassListsInRange(state, doc, range, mode, includeCustom = true) {
    let classLists = [];
    if (mode === 'css') {
        classLists = findClassListsInCssRange(state, doc, range);
    }
    else if (mode === 'html' || mode === 'jsx') {
        classLists = await findClassListsInHtmlRange(state, doc, mode, range);
    }
    return (0, array_1.dedupeByRange)([
        ...classLists,
        ...(includeCustom ? await findCustomClassLists(state, doc, range) : []),
    ]);
}
exports.findClassListsInRange = findClassListsInRange;
async function findClassListsInDocument(state, doc) {
    if ((0, css_1.isCssDoc)(state, doc)) {
        return findClassListsInCssRange(state, doc);
    }
    let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, doc);
    if (!boundaries)
        return [];
    return (0, array_1.dedupeByRange)((0, array_1.flatten)([
        ...(await Promise.all(boundaries
            .filter((b) => b.type === 'html' || b.type === 'jsx')
            .map(({ type, range }) => findClassListsInHtmlRange(state, doc, type === 'html' ? 'html' : 'jsx', range)))),
        ...boundaries
            .filter((b) => b.type === 'css')
            .map(({ range }) => findClassListsInCssRange(state, doc, range)),
        await findCustomClassLists(state, doc),
    ]));
}
exports.findClassListsInDocument = findClassListsInDocument;
function findHelperFunctionsInDocument(state, doc) {
    if ((0, css_1.isCssDoc)(state, doc)) {
        return findHelperFunctionsInRange(doc);
    }
    let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, doc);
    if (!boundaries)
        return [];
    return (0, array_1.flatten)(boundaries
        .filter((b) => b.type === 'css')
        .map(({ range }) => findHelperFunctionsInRange(doc, range)));
}
exports.findHelperFunctionsInDocument = findHelperFunctionsInDocument;
function getFirstCommaIndex(str) {
    let quoteChar;
    for (let i = 0; i < str.length; i++) {
        let char = str[i];
        if (char === ',' && !quoteChar) {
            return i;
        }
        if (!quoteChar && (char === '"' || char === "'")) {
            quoteChar = char;
        }
        else if (char === quoteChar) {
            quoteChar = undefined;
        }
    }
    return null;
}
function findHelperFunctionsInRange(doc, range) {
    const text = (0, doc_1.getTextWithoutComments)(doc, 'css', range);
    let matches = findAll(/(?<prefix>[\s:;/*(){}])(?<helper>config|theme)(?<innerPrefix>\(\s*)(?<path>[^)]*?)\s*\)/g, text);
    return matches.map((match) => {
        let quotesBefore = '';
        let path = match.groups.path;
        let commaIndex = getFirstCommaIndex(path);
        if (commaIndex !== null) {
            path = path.slice(0, commaIndex).trimEnd();
        }
        path = path.replace(/['"]+$/, '').replace(/^['"]+/, (m) => {
            quotesBefore = m;
            return '';
        });
        let matches = path.match(/^([^\s]+)(?![^\[]*\])(?:\s*\/\s*([^\/\s]+))$/);
        if (matches) {
            path = matches[1];
        }
        path = path.replace(/['"]*\s*$/, '');
        let startIndex = match.index +
            match.groups.prefix.length +
            match.groups.helper.length +
            match.groups.innerPrefix.length;
        return {
            helper: match.groups.helper === 'theme' ? 'theme' : 'config',
            path,
            ranges: {
                full: (0, resolveRange_1.resolveRange)({
                    start: indexToPosition(text, startIndex),
                    end: indexToPosition(text, startIndex + match.groups.path.length),
                }, range),
                path: (0, resolveRange_1.resolveRange)({
                    start: indexToPosition(text, startIndex + quotesBefore.length),
                    end: indexToPosition(text, startIndex + quotesBefore.length + path.length),
                }, range),
            },
        };
    });
}
exports.findHelperFunctionsInRange = findHelperFunctionsInRange;
function indexToPosition(str, index) {
    const { line, col } = (0, line_column_1.default)(str + '\n', index);
    return { line: line - 1, character: col - 1 };
}
exports.indexToPosition = indexToPosition;
async function findClassNameAtPosition(state, doc, position) {
    let classNames = [];
    const positionOffset = doc.offsetAt(position);
    const searchRange = {
        start: doc.positionAt(Math.max(0, positionOffset - 2000)),
        end: doc.positionAt(positionOffset + 2000),
    };
    if ((0, css_1.isCssContext)(state, doc, position)) {
        classNames = await findClassNamesInRange(state, doc, searchRange, 'css');
    }
    else if ((0, html_1.isHtmlContext)(state, doc, position)) {
        classNames = await findClassNamesInRange(state, doc, searchRange, 'html');
    }
    else if ((0, js_1.isJsxContext)(state, doc, position)) {
        classNames = await findClassNamesInRange(state, doc, searchRange, 'jsx');
    }
    else {
        classNames = await findClassNamesInRange(state, doc, searchRange);
    }
    if (classNames.length === 0) {
        return null;
    }
    const className = classNames.find(({ range }) => (0, isWithinRange_1.isWithinRange)(position, range));
    if (!className)
        return null;
    return className;
}
exports.findClassNameAtPosition = findClassNameAtPosition;
//# sourceMappingURL=find.js.map