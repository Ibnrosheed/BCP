"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFileFsPath = exports.normalizeFileNameToFsPath = void 0;
const vscode_uri_1 = require("vscode-uri");
function normalizeFileNameToFsPath(fileName) {
    return vscode_uri_1.URI.file(fileName).fsPath;
}
exports.normalizeFileNameToFsPath = normalizeFileNameToFsPath;
function getFileFsPath(documentUri) {
    return vscode_uri_1.URI.parse(documentUri).fsPath;
}
exports.getFileFsPath = getFileFsPath;
//# sourceMappingURL=uri.js.map