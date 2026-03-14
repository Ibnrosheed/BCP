"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setPnpApi = void 0;
const fs = require("fs");
const enhanced_resolve_301_1 = require("enhanced-resolve-301");
const array_1 = require("tailwindcss-language-service/src/util/array");
let pnpApi;
let extensions = Object.keys(require.extensions);
function createResolver(options = {}) {
    return enhanced_resolve_301_1.ResolverFactory.createResolver({
        fileSystem: new enhanced_resolve_301_1.CachedInputFileSystem(fs, 4000),
        useSyncFileSystemCalls: true,
        // cachePredicate: () => false,
        conditionNames: ['node', 'require'],
        extensions,
        pnpApi,
        ...options,
    });
}
let resolver = createResolver();
function setPnpApi(newPnpApi) {
    pnpApi = newPnpApi;
    resolver = createResolver();
}
exports.setPnpApi = setPnpApi;
function resolveFrom(from, id) {
    if (id.startsWith('\\\\'))
        return id;
    let newExtensions = Object.keys(require.extensions);
    if (!(0, array_1.equal)(newExtensions, extensions)) {
        extensions = newExtensions;
        resolver = createResolver();
    }
    let result = resolver.resolveSync({}, from, id);
    if (result === false)
        throw Error();
    // https://github.com/webpack/enhanced-resolve/issues/282
    return result.replace(/\0#/g, '#');
}
exports.default = resolveFrom;
//# sourceMappingURL=resolveFrom.js.map