"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
/* --------------------------------------------------------------------------------------------
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 * ------------------------------------------------------------------------------------------ */
const path = require("path");
const vscode_1 = require("vscode");
const node_1 = require("vscode-languageclient/node");
const languages_1 = require("tailwindcss-language-service/src/util/languages");
const semver = require("tailwindcss-language-service/src/util/semver");
const isObject_1 = require("tailwindcss-language-service/src/util/isObject");
const array_1 = require("tailwindcss-language-service/src/util/array");
const color_name_1 = require("color-name");
const minimatch_1 = require("minimatch");
const constants_1 = require("tailwindcss-language-server/src/lib/constants");
const braces_1 = require("braces");
const normalize_path_1 = require("normalize-path");
const colorNames = Object.keys(color_name_1.default);
const CLIENT_ID = 'tailwindcss-intellisense';
const CLIENT_NAME = 'Tailwind CSS IntelliSense';
let clients = new Map();
let languages = new Map();
let searchedFolders = new Set();
let _sortedWorkspaceFolders;
function sortedWorkspaceFolders() {
    if (_sortedWorkspaceFolders === void 0) {
        _sortedWorkspaceFolders = vscode_1.workspace.workspaceFolders
            ? vscode_1.workspace.workspaceFolders
                .map((folder) => {
                let result = folder.uri.toString();
                if (result.charAt(result.length - 1) !== '/') {
                    result = result + '/';
                }
                return result;
            })
                .sort((a, b) => {
                return a.length - b.length;
            })
            : [];
    }
    return _sortedWorkspaceFolders;
}
function getUserLanguages(folder) {
    const langs = vscode_1.workspace.getConfiguration('tailwindCSS', folder).includeLanguages;
    return (0, isObject_1.default)(langs) ? langs : {};
}
function getGlobalExcludePatterns(scope) {
    return Object.entries(vscode_1.workspace.getConfiguration('files', scope).get('exclude'))
        .filter(([, value]) => value === true)
        .map(([key]) => key)
        .filter(Boolean);
}
function getExcludePatterns(scope) {
    return [
        ...getGlobalExcludePatterns(scope),
        ...vscode_1.workspace.getConfiguration('tailwindCSS', scope).get('files.exclude').filter(Boolean),
    ];
}
function isExcluded(file, folder) {
    let exclude = getExcludePatterns(folder);
    for (let pattern of exclude) {
        if ((0, minimatch_1.default)(file, path.join(folder.uri.fsPath, pattern))) {
            return true;
        }
    }
    return false;
}
function mergeExcludes(settings, scope) {
    return {
        ...settings,
        files: {
            ...settings.files,
            exclude: getExcludePatterns(scope),
        },
    };
}
async function fileContainsAtConfig(uri) {
    let contents = (await vscode_1.workspace.fs.readFile(uri)).toString();
    return /@config\s*['"]/.test(contents);
}
function selectionsAreEqual(aSelections, bSelections) {
    if (aSelections.length !== bSelections.length) {
        return false;
    }
    for (let i = 0; i < aSelections.length; i++) {
        if (!aSelections[i].isEqual(bSelections[i])) {
            return false;
        }
    }
    return true;
}
async function getActiveTextEditorProject() {
    if (clients.size === 0) {
        return null;
    }
    let editor = vscode_1.window.activeTextEditor;
    if (!editor) {
        return null;
    }
    let uri = editor.document.uri;
    let folder = vscode_1.workspace.getWorkspaceFolder(uri);
    if (!folder) {
        return null;
    }
    let client = clients.get(folder.uri.toString());
    if (!client) {
        return null;
    }
    if (isExcluded(uri.fsPath, folder)) {
        return null;
    }
    try {
        let project = await client.sendRequest('@/tailwindCSS/getProject', {
            uri: uri.toString(),
        });
        return project;
    }
    catch {
        return null;
    }
}
async function activeTextEditorSupportsClassSorting() {
    let project = await getActiveTextEditorProject();
    if (!project) {
        return false;
    }
    return semver.gte(project.version, '3.0.0');
}
async function updateActiveTextEditorContext() {
    vscode_1.commands.executeCommand('setContext', 'tailwindCSS.activeTextEditorSupportsClassSorting', await activeTextEditorSupportsClassSorting());
}
function resetActiveTextEditorContext() {
    vscode_1.commands.executeCommand('setContext', 'tailwindCSS.activeTextEditorSupportsClassSorting', false);
}
async function activate(context) {
    let module = context.asAbsolutePath(path.join('dist', 'server.js'));
    let prod = path.join('dist', 'tailwindServer.js');
    try {
        await vscode_1.workspace.fs.stat(vscode_1.Uri.joinPath(context.extensionUri, prod));
        module = context.asAbsolutePath(prod);
    }
    catch (_) { }
    let outputChannel;
    context.subscriptions.push(vscode_1.commands.registerCommand('tailwindCSS.showOutput', () => {
        if (outputChannel) {
            outputChannel.show();
        }
    }));
    async function sortSelection() {
        let { document, selections } = vscode_1.window.activeTextEditor;
        if (selections.length === 0) {
            return;
        }
        let initialSelections = selections;
        let folder = vscode_1.workspace.getWorkspaceFolder(document.uri);
        if (clients.size === 0 || !folder || isExcluded(document.uri.fsPath, folder)) {
            throw Error(`No active Tailwind project found for file ${document.uri.fsPath}`);
        }
        let client = clients.get(folder.uri.toString());
        if (!client) {
            throw Error(`No active Tailwind project found for file ${document.uri.fsPath}`);
        }
        let result = await client.sendRequest('@/tailwindCSS/sortSelection', {
            uri: document.uri.toString(),
            classLists: selections.map((selection) => document.getText(selection)),
        });
        if (vscode_1.window.activeTextEditor.document !== document ||
            !selectionsAreEqual(initialSelections, vscode_1.window.activeTextEditor.selections)) {
            return;
        }
        if ('error' in result) {
            throw Error({
                'no-project': `No active Tailwind project found for file ${document.uri.fsPath}`,
            }[result.error] ?? 'An unknown error occurred.');
        }
        let sortedClassLists = result.classLists;
        vscode_1.window.activeTextEditor.edit((builder) => {
            for (let i = 0; i < selections.length; i++) {
                builder.replace(selections[i], sortedClassLists[i]);
            }
        });
    }
    context.subscriptions.push(vscode_1.commands.registerCommand('tailwindCSS.sortSelection', async () => {
        try {
            await sortSelection();
        }
        catch (error) {
            vscode_1.window.showWarningMessage(`Couldn’t sort Tailwind classes: ${error.message}`);
        }
    }));
    context.subscriptions.push(vscode_1.window.onDidChangeActiveTextEditor(async () => {
        await updateActiveTextEditorContext();
    }));
    // context.subscriptions.push(
    //   commands.registerCommand(
    //     'tailwindCSS.onInsertArbitraryVariantSnippet',
    //     (
    //       variantName: string,
    //       range: {
    //         start: { line: number; character: number }
    //         end: { line: number; character: number }
    //       }
    //     ) => {
    //       let listener = Window.onDidChangeTextEditorSelection((event) => {
    //         if (event.selections.length !== 1) {
    //           listener.dispose()
    //           return
    //         }
    //         let document = event.textEditor.document
    //         let selection = event.selections[0]
    //         let line = document.lineAt(range.start.line)
    //         let lineRangeFromCompletion = new Range(
    //           range.start.line,
    //           range.start.character,
    //           line.range.end.line,
    //           line.range.end.character
    //         )
    //         let lineText = document.getText(lineRangeFromCompletion)
    //         let match = lineText.match(/^(\S+)]:/)
    //         if (!match) {
    //           listener.dispose()
    //           return
    //         }
    //         let arbitraryValueRange = new Range(
    //           lineRangeFromCompletion.start.translate(0, variantName.length + 2),
    //           lineRangeFromCompletion.start.translate(0, match[1].length)
    //         )
    //         if (!arbitraryValueRange.contains(selection)) {
    //           listener.dispose()
    //         }
    //         if (
    //           event.kind === TextEditorSelectionChangeKind.Command &&
    //           selection.isEmpty &&
    //           selection.start.isEqual(arbitraryValueRange.end.translate(0, 2))
    //         ) {
    //           commands.executeCommand('editor.action.triggerSuggest')
    //         }
    //       })
    //       context.subscriptions.push(listener)
    //     }
    //   )
    // )
    let configWatcher = vscode_1.workspace.createFileSystemWatcher(`**/${constants_1.CONFIG_GLOB}`, false, true, true);
    configWatcher.onDidCreate((uri) => {
        let folder = vscode_1.workspace.getWorkspaceFolder(uri);
        if (!folder || isExcluded(uri.fsPath, folder)) {
            return;
        }
        bootWorkspaceClient(folder);
    });
    context.subscriptions.push(configWatcher);
    let cssWatcher = vscode_1.workspace.createFileSystemWatcher(`**/${constants_1.CSS_GLOB}`, false, false, true);
    async function bootClientIfCssFileContainsAtConfig(uri) {
        let folder = vscode_1.workspace.getWorkspaceFolder(uri);
        if (!folder || isExcluded(uri.fsPath, folder)) {
            return;
        }
        if (await fileContainsAtConfig(uri)) {
            bootWorkspaceClient(folder);
        }
    }
    cssWatcher.onDidCreate(bootClientIfCssFileContainsAtConfig);
    cssWatcher.onDidChange(bootClientIfCssFileContainsAtConfig);
    context.subscriptions.push(cssWatcher);
    // TODO: check if the actual language MAPPING changed
    // not just the language IDs
    // e.g. "plaintext" already exists but you change it from "html" to "css"
    context.subscriptions.push(vscode_1.workspace.onDidChangeConfiguration((event) => {
        let toReboot = new Set();
        vscode_1.workspace.textDocuments.forEach((document) => {
            let folder = vscode_1.workspace.getWorkspaceFolder(document.uri);
            if (!folder)
                return;
            if (event.affectsConfiguration('tailwindCSS.experimental.configFile', folder)) {
                toReboot.add(folder);
            }
        });
        [...clients].forEach(([key, client]) => {
            const folder = vscode_1.workspace.getWorkspaceFolder(vscode_1.Uri.parse(key));
            let reboot = false;
            if (event.affectsConfiguration('tailwindCSS.includeLanguages', folder)) {
                const userLanguages = getUserLanguages(folder);
                if (userLanguages) {
                    const userLanguageIds = Object.keys(userLanguages);
                    const newLanguages = (0, array_1.dedupe)([...languages_1.languages, ...userLanguageIds]);
                    if (!(0, array_1.equal)(newLanguages, languages.get(folder.uri.toString()))) {
                        languages.set(folder.uri.toString(), newLanguages);
                        reboot = true;
                    }
                }
            }
            if (event.affectsConfiguration('tailwindCSS.experimental.configFile', folder)) {
                reboot = true;
            }
            if (reboot && client) {
                toReboot.add(folder);
            }
        });
        for (let folder of toReboot) {
            clients.get(folder.uri.toString())?.stop();
            clients.delete(folder.uri.toString());
            bootClientForFolderIfNeeded(folder);
        }
    }));
    let cssServerBooted = false;
    async function bootCssServer() {
        if (cssServerBooted)
            return;
        cssServerBooted = true;
        let module = context.asAbsolutePath(path.join('dist', 'cssServer.js'));
        let prod = path.join('dist', 'tailwindModeServer.js');
        try {
            await vscode_1.workspace.fs.stat(vscode_1.Uri.joinPath(context.extensionUri, prod));
            module = context.asAbsolutePath(prod);
        }
        catch (_) { }
        let client = new node_1.LanguageClient('tailwindcss-intellisense-css', 'Tailwind CSS', {
            run: {
                module,
                transport: node_1.TransportKind.ipc,
            },
            debug: {
                module,
                transport: node_1.TransportKind.ipc,
                options: {
                    execArgv: ['--nolazy', '--inspect=6051'],
                },
            },
        }, {
            documentSelector: [{ language: 'tailwindcss' }],
            outputChannelName: 'Tailwind CSS Language Mode',
            synchronize: { configurationSection: ['css'] },
            middleware: {
                provideCompletionItem(document, position, context, token, next) {
                    function updateRanges(item) {
                        const range = item.range;
                        if (range instanceof vscode_1.Range &&
                            range.end.isAfter(position) &&
                            range.start.isBeforeOrEqual(position)) {
                            item.range = { inserting: new vscode_1.Range(range.start, position), replacing: range };
                        }
                    }
                    function updateLabel(item) {
                        if (item.kind === vscode_1.CompletionItemKind.Color) {
                            item.label = {
                                label: item.label,
                                description: item.documentation,
                            };
                        }
                    }
                    function updateProposals(r) {
                        if (r) {
                            ;
                            (Array.isArray(r) ? r : r.items).forEach(updateRanges);
                            (Array.isArray(r) ? r : r.items).forEach(updateLabel);
                        }
                        return r;
                    }
                    const isThenable = (obj) => obj && obj['then'];
                    const r = next(document, position, context, token);
                    if (isThenable(r)) {
                        return r.then(updateProposals);
                    }
                    return updateProposals(r);
                },
            },
        });
        await client.start();
        context.subscriptions.push(initCompletionProvider());
        function initCompletionProvider() {
            const regionCompletionRegExpr = /^(\s*)(\/(\*\s*(#\w*)?)?)?$/;
            return vscode_1.languages.registerCompletionItemProvider(['tailwindcss'], {
                provideCompletionItems(doc, pos) {
                    let lineUntilPos = doc.getText(new vscode_1.Range(new vscode_1.Position(pos.line, 0), pos));
                    let match = lineUntilPos.match(regionCompletionRegExpr);
                    if (match) {
                        let range = new vscode_1.Range(new vscode_1.Position(pos.line, match[1].length), pos);
                        let beginProposal = new vscode_1.CompletionItem('#region', vscode_1.CompletionItemKind.Snippet);
                        beginProposal.range = range;
                        vscode_1.TextEdit.replace(range, '/* #region */');
                        beginProposal.insertText = new vscode_1.SnippetString('/* #region $1*/');
                        beginProposal.documentation = 'Folding Region Start';
                        beginProposal.filterText = match[2];
                        beginProposal.sortText = 'za';
                        let endProposal = new vscode_1.CompletionItem('#endregion', vscode_1.CompletionItemKind.Snippet);
                        endProposal.range = range;
                        endProposal.insertText = '/* #endregion */';
                        endProposal.documentation = 'Folding Region End';
                        endProposal.sortText = 'zb';
                        endProposal.filterText = match[2];
                        return [beginProposal, endProposal];
                    }
                    return null;
                },
            });
        }
    }
    function bootWorkspaceClient(folder) {
        if (clients.has(folder.uri.toString())) {
            return;
        }
        let colorDecorationType;
        function clearColors() {
            if (colorDecorationType) {
                colorDecorationType.dispose();
                colorDecorationType = undefined;
            }
        }
        context.subscriptions.push({
            dispose() {
                if (colorDecorationType) {
                    colorDecorationType.dispose();
                }
            },
        });
        // placeholder so we don't boot another server before this one is ready
        clients.set(folder.uri.toString(), null);
        if (!languages.has(folder.uri.toString())) {
            languages.set(folder.uri.toString(), (0, array_1.dedupe)([...languages_1.languages, ...Object.keys(getUserLanguages(folder))]));
        }
        if (!outputChannel) {
            outputChannel = vscode_1.window.createOutputChannel(CLIENT_NAME);
            context.subscriptions.push(outputChannel);
            vscode_1.commands.executeCommand('setContext', 'tailwindCSS.hasOutputChannel', true);
        }
        let configuration = {
            editor: vscode_1.workspace.getConfiguration('editor', folder),
            tailwindCSS: mergeExcludes(vscode_1.workspace.getConfiguration('tailwindCSS', folder), folder),
        };
        let inspectPort = configuration.tailwindCSS.get('inspectPort');
        let serverOptions = {
            run: {
                module,
                transport: node_1.TransportKind.ipc,
                options: { execArgv: inspectPort === null ? [] : [`--inspect=${inspectPort}`] },
            },
            debug: {
                module,
                transport: node_1.TransportKind.ipc,
                options: {
                    execArgv: ['--nolazy', `--inspect=${6011 + clients.size}`],
                },
            },
        };
        let clientOptions = {
            documentSelector: languages.get(folder.uri.toString()).map((language) => ({
                scheme: 'file',
                language,
                pattern: (0, normalize_path_1.default)(`${folder.uri.fsPath.replace(/[\[\]\{\}]/g, '?')}/**/*`),
            })),
            diagnosticCollectionName: CLIENT_ID,
            workspaceFolder: folder,
            outputChannel: outputChannel,
            revealOutputChannelOn: node_1.RevealOutputChannelOn.Never,
            middleware: {
                provideCompletionItem(document, position, context, token, next) {
                    let workspaceFolder = vscode_1.workspace.getWorkspaceFolder(document.uri);
                    if (workspaceFolder !== folder) {
                        return null;
                    }
                    return next(document, position, context, token);
                },
                provideHover(document, position, token, next) {
                    let workspaceFolder = vscode_1.workspace.getWorkspaceFolder(document.uri);
                    if (workspaceFolder !== folder) {
                        return null;
                    }
                    return next(document, position, token);
                },
                handleDiagnostics(uri, diagnostics, next) {
                    let workspaceFolder = vscode_1.workspace.getWorkspaceFolder(uri);
                    if (workspaceFolder !== folder) {
                        return;
                    }
                    next(uri, diagnostics);
                },
                provideCodeActions(document, range, context, token, next) {
                    let workspaceFolder = vscode_1.workspace.getWorkspaceFolder(document.uri);
                    if (workspaceFolder !== folder) {
                        return null;
                    }
                    return next(document, range, context, token);
                },
                async resolveCompletionItem(item, token, next) {
                    let result = await next(item, token);
                    let selections = vscode_1.window.activeTextEditor.selections;
                    if (result['data'] === 'variant' &&
                        selections.length > 1 &&
                        result.additionalTextEdits?.length > 0) {
                        let length = selections[0].start.character - result.additionalTextEdits[0].range.start.character;
                        let prefixLength = result.additionalTextEdits[0].range.end.character -
                            result.additionalTextEdits[0].range.start.character;
                        let ranges = selections.map((selection) => {
                            return new vscode_1.Range(new vscode_1.Position(selection.start.line, selection.start.character - length), new vscode_1.Position(selection.start.line, selection.start.character - length + prefixLength));
                        });
                        if (ranges
                            .map((range) => vscode_1.window.activeTextEditor.document.getText(range))
                            .every((text, _index, arr) => arr.indexOf(text) === 0)) {
                            // all the same
                            result.additionalTextEdits = ranges.map((range) => {
                                return { range, newText: result.additionalTextEdits[0].newText };
                            });
                        }
                        else {
                            result.insertText =
                                typeof result.label === 'string' ? result.label : result.label.label;
                            result.additionalTextEdits = [];
                        }
                    }
                    return result;
                },
                async provideDocumentColors(document, token, next) {
                    let workspaceFolder = vscode_1.workspace.getWorkspaceFolder(document.uri);
                    if (workspaceFolder !== folder) {
                        return null;
                    }
                    let colors = await next(document, token);
                    let editableColors = colors.filter((color) => {
                        let text = vscode_1.workspace.textDocuments.find((doc) => doc === document)?.getText(color.range) ?? '';
                        return new RegExp(`-\\[(${colorNames.join('|')}|((?:#|rgba?\\(|hsla?\\())[^\\]]+)\\]$`).test(text);
                    });
                    let nonEditableColors = colors.filter((color) => !editableColors.includes(color));
                    if (!colorDecorationType) {
                        colorDecorationType = vscode_1.window.createTextEditorDecorationType({
                            before: {
                                width: '0.8em',
                                height: '0.8em',
                                contentText: ' ',
                                border: '0.1em solid',
                                margin: '0.1em 0.2em 0',
                            },
                            dark: {
                                before: {
                                    borderColor: '#eeeeee',
                                },
                            },
                            light: {
                                before: {
                                    borderColor: '#000000',
                                },
                            },
                        });
                    }
                    vscode_1.window.visibleTextEditors
                        .find((editor) => editor.document === document)
                        ?.setDecorations(colorDecorationType, nonEditableColors.map(({ range, color }) => ({
                        range,
                        renderOptions: {
                            before: {
                                backgroundColor: `rgba(${color.red * 255}, ${color.green * 255}, ${color.blue * 255}, ${color.alpha})`,
                            },
                        },
                    })));
                    return editableColors;
                },
                workspace: {
                    configuration: (params) => {
                        return params.items.map(({ section, scopeUri }) => {
                            let scope = folder;
                            if (scopeUri) {
                                let doc = vscode_1.workspace.textDocuments.find((doc) => doc.uri.toString() === scopeUri);
                                if (doc) {
                                    scope = {
                                        uri: vscode_1.Uri.parse(scopeUri),
                                        languageId: doc.languageId,
                                    };
                                }
                            }
                            let settings = vscode_1.workspace.getConfiguration(section, scope);
                            if (section === 'tailwindCSS') {
                                return mergeExcludes(settings, scope);
                            }
                            return settings;
                        });
                    },
                },
            },
            initializationOptions: {
                userLanguages: getUserLanguages(folder),
                workspaceFile: vscode_1.workspace.workspaceFile?.scheme === 'file' ? vscode_1.workspace.workspaceFile.fsPath : undefined,
            },
            synchronize: {
                configurationSection: ['files', 'editor', 'tailwindCSS'],
            },
        };
        let client = new node_1.LanguageClient(CLIENT_ID, CLIENT_NAME, serverOptions, clientOptions);
        client.onNotification('@/tailwindCSS/error', async ({ message }) => {
            let action = await vscode_1.window.showErrorMessage(message, 'Go to output');
            if (action === 'Go to output') {
                vscode_1.commands.executeCommand('tailwindCSS.showOutput');
            }
        });
        client.onNotification('@/tailwindCSS/clearColors', () => clearColors());
        client.onNotification('@/tailwindCSS/projectInitialized', async () => {
            await updateActiveTextEditorContext();
        });
        client.onNotification('@/tailwindCSS/projectReset', async () => {
            await updateActiveTextEditorContext();
        });
        client.onNotification('@/tailwindCSS/projectsDestroyed', () => {
            resetActiveTextEditorContext();
        });
        client.onRequest('@/tailwindCSS/getDocumentSymbols', async ({ uri }) => {
            return vscode_1.commands.executeCommand('vscode.executeDocumentSymbolProvider', vscode_1.Uri.parse(uri));
        });
        client.onDidChangeState(({ newState }) => {
            if (newState === node_1.State.Stopped) {
                clearColors();
            }
        });
        client.start();
        clients.set(folder.uri.toString(), client);
    }
    async function bootClientForFolderIfNeeded(folder) {
        let settings = vscode_1.workspace.getConfiguration('tailwindCSS', folder);
        if (settings.get('experimental.configFile') !== null) {
            bootWorkspaceClient(folder);
            return;
        }
        let exclude = `{${getExcludePatterns(folder)
            .flatMap((pattern) => braces_1.default.expand(pattern))
            .join(',')
            .replace(/{/g, '%7B')
            .replace(/}/g, '%7D')}}`;
        let [configFile] = await vscode_1.workspace.findFiles(new vscode_1.RelativePattern(folder, `**/${constants_1.CONFIG_GLOB}`), exclude, 1);
        if (configFile) {
            bootWorkspaceClient(folder);
            return;
        }
        let cssFiles = await vscode_1.workspace.findFiles(new vscode_1.RelativePattern(folder, `**/${constants_1.CSS_GLOB}`), exclude);
        for (let cssFile of cssFiles) {
            if (await fileContainsAtConfig(cssFile)) {
                bootWorkspaceClient(folder);
                return;
            }
        }
    }
    async function didOpenTextDocument(document) {
        if (document.languageId === 'tailwindcss') {
            bootCssServer();
        }
        // We are only interested in language mode text
        if (document.uri.scheme !== 'file') {
            return;
        }
        let uri = document.uri;
        let folder = vscode_1.workspace.getWorkspaceFolder(uri);
        // Files outside a folder can't be handled. This might depend on the language.
        // Single file languages like JSON might handle files outside the workspace folders.
        if (!folder) {
            return;
        }
        if (searchedFolders.has(folder.uri.toString())) {
            return;
        }
        searchedFolders.add(folder.uri.toString());
        await bootClientForFolderIfNeeded(folder);
    }
    context.subscriptions.push(vscode_1.workspace.onDidOpenTextDocument(didOpenTextDocument));
    vscode_1.workspace.textDocuments.forEach(didOpenTextDocument);
    context.subscriptions.push(vscode_1.workspace.onDidChangeWorkspaceFolders((event) => {
        _sortedWorkspaceFolders = undefined;
        for (let folder of event.removed) {
            let client = clients.get(folder.uri.toString());
            if (client) {
                searchedFolders.delete(folder.uri.toString());
                clients.delete(folder.uri.toString());
                client.stop();
            }
        }
    }));
}
exports.activate = activate;
function deactivate() {
    let promises = [];
    for (let client of clients.values()) {
        promises.push(client.stop());
    }
    return Promise.all(promises).then(() => undefined);
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map