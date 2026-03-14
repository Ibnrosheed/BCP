"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vscode_1 = require("vscode");
function activate(context) {
    const COMPLETION_TRIGGER = ":";
    const SUPPORTED_CSS = [
        // "*"
        "css", "scss",
    ];
    const cssSuggestions = require('../css_suggestion.json');
    let completion = new Completion(cssSuggestions);
    let completionController = new CompletionController(completion);
    context.subscriptions.push(completion);
    context.subscriptions.push(completionController);
    for (var support of SUPPORTED_CSS) {
        context.subscriptions.push(vscode_1.languages.registerCompletionItemProvider(support, {
            provideCompletionItems: (document, position, token) => {
                return completion.performCompletion(document, position);
            }, resolveCompletionItem: (item, token) => {
                return item;
            }
        }, COMPLETION_TRIGGER));
    }
}
exports.activate = activate;
class Completion {
    constructor(cssSuggestions) {
        this.cssSuggestions = cssSuggestions;
    }
    performCompletion(document, position) {
        var result = [];
        var lineText = document.lineAt(position.line).text.trim();
        this.matchPropertyValue = lineText.replace(/:/g, "");
        if (this.matchPropertyValue !== "") {
            for (var key in this.cssSuggestions.properties) {
                var obj = Object.keys(this.cssSuggestions.properties[key][0]);
                var targetValue = this.matchPropertyValue;
                if (obj[0] === targetValue) {
                    for (var valueIndex in this.cssSuggestions.properties[key][0][targetValue].values) {
                        var newValue = this.cssSuggestions.properties[key][0][targetValue].values[valueIndex];
                        var newItem = new vscode_1.CompletionItem(" " + newValue + ";", vscode_1.CompletionItemKind.Value);
                        result.push(newItem);
                    }
                }
            }
        }
        else {
            for (var key in this.cssSuggestions.properties) {
                var obj = Object.keys(this.cssSuggestions.properties[key][0]);
                var propertyName = obj[0].toString();
                var newItem = new vscode_1.CompletionItem(propertyName, vscode_1.CompletionItemKind.Field);
                var newRange = new vscode_1.Range(position.translate(0, -1), position);
                // Unfortunately this interferes with suggestions.
                newItem.filterText = ":";
                newItem.insertText = propertyName;
                newItem.range = newRange;
                result.push(newItem);
            }
        }
        return result;
    }
    dispose() {
    }
}
class CompletionController {
    constructor(completion) {
        this.completion = completion;
        let subscriptions = [];
        this.disposable = vscode_1.Disposable.from(...subscriptions);
    }
    dispose() {
        this.completion.dispose();
        this.disposable.dispose();
    }
}
//# sourceMappingURL=extension.js.map