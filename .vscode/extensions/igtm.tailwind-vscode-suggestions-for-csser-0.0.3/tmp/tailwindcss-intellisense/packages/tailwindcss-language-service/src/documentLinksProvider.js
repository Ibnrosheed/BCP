"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocumentLinks = void 0;
const css_1 = require("./util/css");
const getLanguageBoundaries_1 = require("./util/getLanguageBoundaries");
const find_1 = require("./util/find");
const doc_1 = require("./util/doc");
const absoluteRange_1 = require("./util/absoluteRange");
const semver = require("./util/semver");
function getDocumentLinks(state, document, resolveTarget) {
    return getConfigDirectiveLinks(state, document, resolveTarget);
}
exports.getDocumentLinks = getDocumentLinks;
function getConfigDirectiveLinks(state, document, resolveTarget) {
    if (!semver.gte(state.version, '3.2.0')) {
        return [];
    }
    let links = [];
    let ranges = [];
    if ((0, css_1.isCssDoc)(state, document)) {
        ranges.push(undefined);
    }
    else {
        let boundaries = (0, getLanguageBoundaries_1.getLanguageBoundaries)(state, document);
        if (!boundaries)
            return [];
        ranges.push(...boundaries.filter((b) => b.type === 'css').map(({ range }) => range));
    }
    for (let range of ranges) {
        let text = (0, doc_1.getTextWithoutComments)(document, 'css', range);
        let matches = (0, find_1.findAll)(/@config\s*(?<path>'[^']+'|"[^"]+")/g, text);
        for (let match of matches) {
            links.push({
                target: resolveTarget(match.groups.path.slice(1, -1)),
                range: (0, absoluteRange_1.absoluteRange)({
                    start: (0, find_1.indexToPosition)(text, match.index + match[0].length - match.groups.path.length),
                    end: (0, find_1.indexToPosition)(text, match.index + match[0].length),
                }, range),
            });
        }
    }
    return links;
}
//# sourceMappingURL=documentLinksProvider.js.map