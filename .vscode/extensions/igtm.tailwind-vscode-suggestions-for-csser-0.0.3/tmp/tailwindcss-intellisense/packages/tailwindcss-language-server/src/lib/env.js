"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const module_1 = require("module");
const path = require("path");
const resolveFrom_1 = require("../util/resolveFrom");
const is_builtin_module_1 = require("is-builtin-module");
process.env.TAILWIND_MODE = 'build';
process.env.TAILWIND_DISABLE_TOUCH = 'true';
let oldResolveFilename = module_1.default._resolveFilename;
module_1.default._resolveFilename = (id, parent) => {
    if (typeof id === 'string' && (0, is_builtin_module_1.default)(id)) {
        return oldResolveFilename(id, parent);
    }
    return (0, resolveFrom_1.default)(path.dirname(parent.id), id);
};
//# sourceMappingURL=env.js.map