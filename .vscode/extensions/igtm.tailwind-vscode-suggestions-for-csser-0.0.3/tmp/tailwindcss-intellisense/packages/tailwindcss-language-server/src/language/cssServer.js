"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cssLanguageService_1 = require("vscode-css-languageservice/lib/esm/cssLanguageService");
const node_1 = require("vscode-languageserver/node");
const vscode_languageserver_textdocument_1 = require("vscode-languageserver-textdocument");
const vscode_uri_1 = require("vscode-uri");
const languageModelCache_1 = require("./languageModelCache");
const dlv_1 = require("dlv");
let connection = (0, node_1.createConnection)(node_1.ProposedFeatures.all);
console.log = connection.console.log.bind(connection.console);
console.error = connection.console.error.bind(connection.console);
function formatError(message, err) {
    if (err instanceof Error) {
        let error = err;
        return `${message}: ${error.message}\n${error.stack}`;
    }
    else if (typeof err === 'string') {
        return `${message}: ${err}`;
    }
    else if (err) {
        return `${message}: ${err.toString()}`;
    }
    return message;
}
process.on('unhandledRejection', (e) => {
    connection.console.error(formatError(`Unhandled exception`, e));
});
let documents = new node_1.TextDocuments(vscode_languageserver_textdocument_1.TextDocument);
let cssLanguageService = (0, cssLanguageService_1.getCSSLanguageService)();
let workspaceFolders;
let foldingRangeLimit = Number.MAX_VALUE;
const MEDIA_MARKER = '℘';
const stylesheets = (0, languageModelCache_1.getLanguageModelCache)(10, 60, (document) => cssLanguageService.parseStylesheet(document));
documents.onDidClose(({ document }) => {
    stylesheets.onDocumentRemoved(document);
});
connection.onShutdown(() => {
    stylesheets.dispose();
});
connection.onInitialize((params) => {
    workspaceFolders = params.workspaceFolders;
    if (!Array.isArray(workspaceFolders)) {
        workspaceFolders = [];
        if (params.rootPath) {
            workspaceFolders.push({ name: '', uri: vscode_uri_1.URI.file(params.rootPath).toString() });
        }
    }
    foldingRangeLimit = (0, dlv_1.default)(params.capabilities, 'textDocument.foldingRange.rangeLimit', Number.MAX_VALUE);
    return {
        capabilities: {
            textDocumentSync: node_1.TextDocumentSyncKind.Full,
            completionProvider: { resolveProvider: false, triggerCharacters: ['/', '-', ':'] },
            hoverProvider: true,
            foldingRangeProvider: true,
            colorProvider: {},
            definitionProvider: true,
            documentHighlightProvider: true,
            documentSymbolProvider: true,
            selectionRangeProvider: true,
            referencesProvider: true,
            codeActionProvider: true,
            documentLinkProvider: { resolveProvider: false },
            renameProvider: true,
        },
    };
});
function getDocumentContext(documentUri, workspaceFolders) {
    function getRootFolder() {
        for (let folder of workspaceFolders) {
            let folderURI = folder.uri;
            if (!folderURI.endsWith('/')) {
                folderURI = folderURI + '/';
            }
            if (documentUri.startsWith(folderURI)) {
                return folderURI;
            }
        }
        return undefined;
    }
    return {
        resolveReference: (ref, base = documentUri) => {
            if (ref[0] === '/') {
                // resolve absolute path against the current workspace folder
                let folderUri = getRootFolder();
                if (folderUri) {
                    return folderUri + ref.substr(1);
                }
            }
            base = base.substr(0, base.lastIndexOf('/') + 1);
            return vscode_uri_1.Utils.resolvePath(vscode_uri_1.URI.parse(base), ref).toString();
        },
    };
}
async function withDocumentAndSettings(uri, callback) {
    let document = documents.get(uri);
    if (!document) {
        return null;
    }
    return await callback({
        document: createVirtualCssDocument(document),
        settings: await getDocumentSettings(document),
    });
}
connection.onCompletion(async ({ textDocument, position }, _token) => withDocumentAndSettings(textDocument.uri, async ({ document, settings }) => {
    let result = await cssLanguageService.doComplete2(document, position, stylesheets.get(document), getDocumentContext(document.uri, workspaceFolders), settings?.completion);
    return {
        isIncomplete: result.isIncomplete,
        items: result.items.flatMap((item) => {
            // Add the `theme()` function
            if (item.kind === node_1.CompletionItemKind.Function && item.label === 'calc()') {
                return [
                    item,
                    {
                        ...item,
                        label: 'theme()',
                        filterText: 'theme',
                        documentation: {
                            kind: 'markdown',
                            value: 'Use the `theme()` function to access your Tailwind config values using dot notation.',
                        },
                        command: {
                            title: '',
                            command: 'editor.action.triggerSuggest',
                        },
                        textEdit: {
                            ...item.textEdit,
                            newText: item.textEdit.newText.replace(/^calc\(/, 'theme('),
                        },
                    },
                ];
            }
            return item;
        }),
    };
}));
connection.onHover(({ textDocument, position }, _token) => withDocumentAndSettings(textDocument.uri, ({ document, settings }) => cssLanguageService.doHover(document, position, stylesheets.get(document), settings?.hover)));
connection.onFoldingRanges(({ textDocument }, _token) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.getFoldingRanges(document, { rangeLimit: foldingRangeLimit })));
connection.onDocumentColor(({ textDocument }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findDocumentColors(document, stylesheets.get(document))));
connection.onColorPresentation(({ textDocument, color, range }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.getColorPresentations(document, stylesheets.get(document), color, range)));
connection.onDefinition(({ textDocument, position }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findDefinition(document, position, stylesheets.get(document))));
connection.onDocumentHighlight(({ textDocument, position }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findDocumentHighlights(document, position, stylesheets.get(document))));
connection.onDocumentSymbol(({ textDocument }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findDocumentSymbols(document, stylesheets.get(document)).map((symbol) => {
    if (symbol.name === `@media (${MEDIA_MARKER})`) {
        let doc = documents.get(symbol.location.uri);
        let text = doc.getText(symbol.location.range);
        let match = text.trim().match(/^(@[^\s]+)([^{]+){/);
        if (match) {
            symbol.name = `${match[1]} ${match[2].trim()}`;
        }
    }
    return symbol;
})));
connection.onSelectionRanges(({ textDocument, positions }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.getSelectionRanges(document, positions, stylesheets.get(document))));
connection.onReferences(({ textDocument, position }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findReferences(document, position, stylesheets.get(document))));
connection.onCodeAction(({ textDocument, range, context }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.doCodeActions2(document, range, context, stylesheets.get(document))));
connection.onDocumentLinks(({ textDocument }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.findDocumentLinks2(document, stylesheets.get(document), getDocumentContext(document.uri, workspaceFolders))));
connection.onRenameRequest(({ textDocument, position, newName }) => withDocumentAndSettings(textDocument.uri, ({ document }) => cssLanguageService.doRename(document, position, newName, stylesheets.get(document))));
let documentSettings = {};
documents.onDidClose((e) => {
    delete documentSettings[e.document.uri];
});
function getDocumentSettings(textDocument) {
    let promise = documentSettings[textDocument.uri];
    if (!promise) {
        const configRequestParam = {
            items: [{ scopeUri: textDocument.uri, section: 'css' }],
        };
        promise = connection
            .sendRequest(node_1.ConfigurationRequest.type, configRequestParam)
            .then((s) => s[0]);
        documentSettings[textDocument.uri] = promise;
    }
    return promise;
}
connection.onDidChangeConfiguration((change) => {
    updateConfiguration(change.settings.css);
});
function updateConfiguration(settings) {
    cssLanguageService.configure(settings);
    // reset all document settings
    documentSettings = {};
    documents.all().forEach(triggerValidation);
}
const pendingValidationRequests = {};
const validationDelayMs = 500;
const timer = {
    setTimeout(callback, ms, ...args) {
        const handle = setTimeout(callback, ms, ...args);
        return { dispose: () => clearTimeout(handle) };
    },
};
documents.onDidChangeContent((change) => {
    triggerValidation(change.document);
});
documents.onDidClose((event) => {
    cleanPendingValidation(event.document);
    connection.sendDiagnostics({ uri: event.document.uri, diagnostics: [] });
});
function cleanPendingValidation(textDocument) {
    const request = pendingValidationRequests[textDocument.uri];
    if (request) {
        request.dispose();
        delete pendingValidationRequests[textDocument.uri];
    }
}
function triggerValidation(textDocument) {
    cleanPendingValidation(textDocument);
    pendingValidationRequests[textDocument.uri] = timer.setTimeout(() => {
        delete pendingValidationRequests[textDocument.uri];
        validateTextDocument(textDocument);
    }, validationDelayMs);
}
function replace(delta = 0) {
    return (_match, p1) => {
        let lines = p1.split('\n');
        if (lines.length > 1) {
            return `@media(${MEDIA_MARKER})${'\n'.repeat(lines.length - 1)}${' '.repeat(lines[lines.length - 1].length)}{`;
        }
        return `@media(${MEDIA_MARKER})${' '.repeat(p1.length + delta)}{`;
    };
}
function createVirtualCssDocument(textDocument) {
    return vscode_languageserver_textdocument_1.TextDocument.create(textDocument.uri, textDocument.languageId, textDocument.version, textDocument
        .getText()
        .replace(/@screen(\s+[^{]+){/g, replace(-2))
        .replace(/@variants(\s+[^{]+){/g, replace())
        .replace(/@responsive(\s*){/g, replace())
        .replace(/@layer(\s+[^{]{2,}){/g, replace(-3))
        .replace(/@media(\s+screen\s*\([^)]+\))/g, (_match, screen) => `@media (${MEDIA_MARKER})${' '.repeat(screen.length - 4)}`)
        .replace(/(?<=\b(?:theme|config)\([^)]*)[.[\]]/g, '_'));
}
async function validateTextDocument(textDocument) {
    textDocument = createVirtualCssDocument(textDocument);
    let settings = await getDocumentSettings(textDocument);
    // let stylesheet = cssLanguageService.parseStylesheet(textDocument) as any
    // stylesheet.acceptVisitor({
    //   visitNode(node) {
    //     if (node instanceof nodes.UnknownAtRule) {
    //       console.log(
    //         node.accept((node) => {
    //           console.log(node)
    //         })
    //       )
    //     }
    //     if (node.getText().includes('base')) {
    //       // console.log(node)
    //     }
    //     return true
    //   },
    // })
    let diagnostics = cssLanguageService
        .doValidation(textDocument, cssLanguageService.parseStylesheet(textDocument), settings)
        .filter((diagnostic) => {
        if (diagnostic.code === 'unknownAtRules' &&
            /Unknown at rule @(tailwind|apply|config)/.test(diagnostic.message)) {
            return false;
        }
        return true;
    });
    connection.sendDiagnostics({ uri: textDocument.uri, diagnostics });
}
documents.listen(connection);
connection.listen();
//# sourceMappingURL=cssServer.js.map