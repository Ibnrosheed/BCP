"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const vscode = require("vscode");
// custom files
const class_matcher_1 = require("./class-matcher");
const provider_1 = require("./provider");
const settings_1 = require("./settings");
// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
function activate(context) {
    // possibly conflicts with tailwindcss intellisense
    // @see https://stackoverflow.com/a/67279173
    const config = vscode.workspace.getConfiguration("tailwindCSSForCSSer");
    const suggestionsClassAttributes = config.get("suggestions.classAttributes");
    const suggestionsAtApply = config.get("suggestions.atApply");
    // 1. class attribute
    if (suggestionsClassAttributes)
        context.subscriptions.push((0, provider_1.makeCompletionItemProvider)((0, settings_1.getLanguagesClassAttributes)(config), class_matcher_1.matchClass));
    // 2. @apply
    if (suggestionsAtApply)
        context.subscriptions.push((0, provider_1.makeCompletionItemProvider)((0, settings_1.getLanguagesAtApply)(config), class_matcher_1.matchClassINCSSFile));
}
exports.activate = activate;
// This method is called when your extension is deactivated
function deactivate() { }
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map