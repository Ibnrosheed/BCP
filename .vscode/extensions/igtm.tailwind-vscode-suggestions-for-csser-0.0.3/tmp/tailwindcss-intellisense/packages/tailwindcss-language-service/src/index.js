"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocumentColors = exports.doCodeActions = exports.doHover = exports.doValidate = exports.completionsFromClassList = exports.resolveCompletionItem = exports.doComplete = void 0;
var completionProvider_1 = require("./completionProvider");
Object.defineProperty(exports, "doComplete", { enumerable: true, get: function () { return completionProvider_1.doComplete; } });
Object.defineProperty(exports, "resolveCompletionItem", { enumerable: true, get: function () { return completionProvider_1.resolveCompletionItem; } });
Object.defineProperty(exports, "completionsFromClassList", { enumerable: true, get: function () { return completionProvider_1.completionsFromClassList; } });
var diagnosticsProvider_1 = require("./diagnostics/diagnosticsProvider");
Object.defineProperty(exports, "doValidate", { enumerable: true, get: function () { return diagnosticsProvider_1.doValidate; } });
var hoverProvider_1 = require("./hoverProvider");
Object.defineProperty(exports, "doHover", { enumerable: true, get: function () { return hoverProvider_1.doHover; } });
var codeActionProvider_1 = require("./codeActions/codeActionProvider");
Object.defineProperty(exports, "doCodeActions", { enumerable: true, get: function () { return codeActionProvider_1.doCodeActions; } });
var documentColorProvider_1 = require("./documentColorProvider");
Object.defineProperty(exports, "getDocumentColors", { enumerable: true, get: function () { return documentColorProvider_1.getDocumentColors; } });
__exportStar(require("./util/state"), exports);
__exportStar(require("./diagnostics/types"), exports);
__exportStar(require("./util/color"), exports);
//# sourceMappingURL=index.js.map