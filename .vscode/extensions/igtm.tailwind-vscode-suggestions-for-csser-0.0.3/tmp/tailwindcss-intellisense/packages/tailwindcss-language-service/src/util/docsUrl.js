"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.docsUrl = void 0;
const semver = require("./semver");
function docsUrl(version, paths) {
    let major = 0;
    let url = 'https://tailwindcss-v0.netlify.app/docs/';
    if (semver.gte(version, '0.99.0')) {
        major = 1;
        url = 'https://v1.tailwindcss.com/docs/';
    }
    if (semver.gte(version, '1.99.0')) {
        major = 2;
        url = 'https://tailwindcss.com/docs/';
    }
    const path = Array.isArray(paths) ? paths[major] || paths[paths.length - 1] : paths;
    return `${url}${path}`;
}
exports.docsUrl = docsUrl;
//# sourceMappingURL=docsUrl.js.map