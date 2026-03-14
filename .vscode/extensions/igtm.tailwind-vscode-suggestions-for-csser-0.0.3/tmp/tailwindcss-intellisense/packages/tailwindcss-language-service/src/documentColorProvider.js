"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocumentColors = void 0;
const find_1 = require("./util/find");
const color_1 = require("./util/color");
const stringToPath_1 = require("./util/stringToPath");
const dlv_1 = require("dlv");
const array_1 = require("./util/array");
async function getDocumentColors(state, document) {
    let colors = [];
    if (!state.enabled)
        return colors;
    let settings = await state.editor.getConfiguration(document.uri);
    if (settings.tailwindCSS.colorDecorators === false)
        return colors;
    let classLists = await (0, find_1.findClassListsInDocument)(state, document);
    classLists.forEach((classList) => {
        let classNames = (0, find_1.getClassNamesInClassList)(classList, state.blocklist);
        classNames.forEach((className) => {
            let color = (0, color_1.getColor)(state, className.className);
            if (color === null || typeof color === 'string' || (color.alpha ?? 1) === 0) {
                return;
            }
            colors.push({
                range: className.range,
                color: (0, color_1.culoriColorToVscodeColor)(color),
            });
        });
    });
    let helperFns = (0, find_1.findHelperFunctionsInDocument)(state, document);
    helperFns.forEach((fn) => {
        let keys = (0, stringToPath_1.stringToPath)(fn.path);
        let base = fn.helper === 'theme' ? ['theme'] : [];
        let value = (0, dlv_1.default)(state.config, [...base, ...keys]);
        let color = (0, color_1.getColorFromValue)(value);
        if (color && typeof color !== 'string' && (color.alpha ?? 1) !== 0) {
            colors.push({ range: fn.ranges.path, color: (0, color_1.culoriColorToVscodeColor)(color) });
        }
    });
    return (0, array_1.dedupeByRange)(colors);
}
exports.getDocumentColors = getDocumentColors;
//# sourceMappingURL=documentColorProvider.js.map