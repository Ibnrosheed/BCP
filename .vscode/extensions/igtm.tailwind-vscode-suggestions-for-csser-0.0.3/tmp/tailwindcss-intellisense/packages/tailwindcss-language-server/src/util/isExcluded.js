"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const minimatch_1 = require("minimatch");
const path = require("path");
const uri_1 = require("./uri");
async function isExcluded(state, document, file = (0, uri_1.getFileFsPath)(document.uri)) {
    let settings = await state.editor.getConfiguration(document.uri);
    for (let pattern of settings.tailwindCSS.files.exclude) {
        if ((0, minimatch_1.default)(file, path.join(state.editor.folder, pattern))) {
            return true;
        }
    }
    return false;
}
exports.default = isExcluded;
//# sourceMappingURL=isExcluded.js.map