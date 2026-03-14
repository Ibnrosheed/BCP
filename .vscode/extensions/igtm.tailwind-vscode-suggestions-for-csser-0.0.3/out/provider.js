"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeCompletionItemProvider = void 0;
const vscode = require("vscode");
const vscode_1 = require("vscode");
const suggestList_1 = require("./data/suggestList");
const colorList_1 = require("./data/colorList");
function makeCompletionItem(tailwindClassName, css) {
    const completion = new vscode.CompletionItem(`${css} (🌊${tailwindClassName})`, vscode.CompletionItemKind.Event);
    completion.insertText = new vscode.SnippetString(tailwindClassName);
    completion.documentation = new vscode.MarkdownString(css);
    return completion;
}
const colors = [
    "inherit",
    "current",
    "transparent",
    "black",
    "white",
    "slate",
    "gray",
    "zinc",
    "neutral",
    "stone",
    "red",
    "orange",
    "amber",
    "yellow",
    "lime",
    "green",
    "emerald",
    "teal",
    "cyan",
    "sky",
    "blue",
    "indigo",
    "violet",
    "purple",
    "fuchsia",
    "pink",
    "rose",
];
const modifier = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const colorSnippet = `\${1|${colors.join(",")}|}-\${2|${modifier.join(",")}|}`;
function makeCompletionSnippetItem(tailwindClassNamePrefix, // e.g. bg
css // e.g. background-color:[color]
) {
    const completion = new vscode.CompletionItem(`${css} (🌊${tailwindClassNamePrefix}-[color])`, vscode.CompletionItemKind.Event);
    completion.insertText = new vscode.SnippetString(`${tailwindClassNamePrefix}-${colorSnippet}`);
    completion.documentation = new vscode.MarkdownString(css);
    return completion;
}
function makeCompletionItemProvider(languages, pred) {
    return vscode.languages.registerCompletionItemProvider(languages, {
        provideCompletionItems(document, position, token, context) {
            let lineUntilPos = document.getText(new vscode_1.Range(new vscode_1.Position(position.line, 0), position));
            if (pred(lineUntilPos)) {
                return [
                    ...Object.entries(suggestList_1.suggestList).map(([cssProperties, tailwindClassName]) => {
                        return makeCompletionItem(tailwindClassName, cssProperties);
                    }),
                    ...Object.entries(colorList_1.colorList).map(([cssProperties, tailwindClassName]) => {
                        return makeCompletionSnippetItem(tailwindClassName, cssProperties);
                    }),
                ];
            }
        },
    }, ...[" ", '"', "'"]);
}
exports.makeCompletionItemProvider = makeCompletionItemProvider;
// "a",
// "b",
// "c",
// "d",
// "e",
// "f",
// "g",
// "h",
// "i",
// "j",
// "k",
// "l",
// "m",
// "n",
// "o",
// "p",
// "q",
// "r",
// "s",
// "t",
// "u",
// "v",
// "w",
// "x",
// "y",
// "z",
//# sourceMappingURL=provider.js.map