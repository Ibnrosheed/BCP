"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("./lib/env");
const node_1 = require("vscode-languageserver/node");
const vscode_languageserver_textdocument_1 = require("vscode-languageserver-textdocument");
const vscode_uri_1 = require("vscode-uri");
const error_1 = require("./util/error");
const fast_glob_1 = require("fast-glob");
const normalize_path_1 = require("normalize-path");
const path = require("path");
const os = require("os");
const fs = require("fs");
const find_up_1 = require("find-up");
const minimatch_1 = require("minimatch");
const resolveFrom_1 = require("./util/resolveFrom");
const module_1 = require("module");
const hook_1 = require("./lib/hook");
const semver = require("tailwindcss-language-service/src/util/semver");
const dlv_1 = require("dlv");
const dset_1 = require("dset");
const pkg_up_1 = require("pkg-up");
const stack_trace_1 = require("stack-trace");
const extractClassNames_1 = require("./lib/extractClassNames");
const full_1 = require("klona/full");
const hoverProvider_1 = require("tailwindcss-language-service/src/hoverProvider");
const completionProvider_1 = require("tailwindcss-language-service/src/completionProvider");
const diagnosticsProvider_1 = require("./lsp/diagnosticsProvider");
const codeActionProvider_1 = require("tailwindcss-language-service/src/codeActions/codeActionProvider");
const documentColorProvider_1 = require("tailwindcss-language-service/src/documentColorProvider");
const documentLinksProvider_1 = require("tailwindcss-language-service/src/documentLinksProvider");
const debounce_1 = require("debounce");
const getModuleDependencies_1 = require("./util/getModuleDependencies");
const assert_1 = require("assert");
// import postcssLoadConfig from 'postcss-load-config'
const parcel = require("./watcher/index.js");
const jit_1 = require("tailwindcss-language-service/src/util/jit");
const color_1 = require("tailwindcss-language-service/src/util/color");
const culori = require("culori");
const color_name_1 = require("color-name");
const plugins_1 = require("./lib/plugins");
const isExcluded_1 = require("./util/isExcluded");
const uri_1 = require("./util/uri");
const array_1 = require("tailwindcss-language-service/src/util/array");
const preflight_css_1 = require("tailwindcss/lib/css/preflight.css");
const deepmerge_1 = require("deepmerge");
const doc_1 = require("tailwindcss-language-service/src/util/doc");
const constants_1 = require("./lib/constants");
// @ts-ignore
global.__preflight = preflight_css_1.default;
new Function('require', '__dirname', `
    let oldReadFileSync = require('fs').readFileSync
    require('fs').readFileSync = function (filename, ...args) {
      if (filename === require('path').join(__dirname, 'css/preflight.css')) {
        return global.__preflight
      }
      return oldReadFileSync(filename, ...args)
    }
  `)(require, __dirname);
const TRIGGER_CHARACTERS = [
    // class attributes
    '"',
    "'",
    '`',
    // between class names
    ' ',
    // @apply and emmet-style
    '.',
    // config/theme helper
    '(',
    '[',
    // JIT "important" prefix
    '!',
    // JIT opacity modifiers
    '/',
];
const colorNames = Object.keys(color_name_1.default);
const connection = process.argv.length <= 2 ? (0, node_1.createConnection)(process.stdin, process.stdout) : (0, node_1.createConnection)();
console.log = connection.console.log.bind(connection.console);
console.error = connection.console.error.bind(connection.console);
process.on('unhandledRejection', (e) => {
    connection.console.error((0, error_1.formatError)(`Unhandled exception`, e));
});
function deletePropertyPath(obj, path) {
    if (typeof path === 'string') {
        path = path.split('.');
    }
    for (let i = 0; i < path.length - 1; i++) {
        obj = obj[path[i]];
        if (typeof obj === 'undefined') {
            return;
        }
    }
    delete obj[path.pop()];
}
function getConfigId(configPath, configDependencies) {
    return JSON.stringify([configPath, ...configDependencies].map((file) => [file, fs.statSync(file).mtimeMs]));
}
function first(...options) {
    for (let i = 0; i < options.length; i++) {
        let option = options[i];
        if (i === options.length - 1) {
            return option();
        }
        else {
            try {
                return option();
            }
            catch (_) { }
        }
    }
}
function firstOptional(...options) {
    for (let i = 0; i < options.length; i++) {
        let option = options[i];
        try {
            return option();
        }
        catch (_) { }
    }
}
var DocumentSelectorPriority;
(function (DocumentSelectorPriority) {
    DocumentSelectorPriority[DocumentSelectorPriority["USER_CONFIGURED"] = 0] = "USER_CONFIGURED";
    DocumentSelectorPriority[DocumentSelectorPriority["CONFIG_FILE"] = 0] = "CONFIG_FILE";
    DocumentSelectorPriority[DocumentSelectorPriority["CSS_FILE"] = 0] = "CSS_FILE";
    DocumentSelectorPriority[DocumentSelectorPriority["CONTENT_FILE"] = 1] = "CONTENT_FILE";
    DocumentSelectorPriority[DocumentSelectorPriority["CSS_DIRECTORY"] = 2] = "CSS_DIRECTORY";
    DocumentSelectorPriority[DocumentSelectorPriority["CONFIG_DIRECTORY"] = 3] = "CONFIG_DIRECTORY";
    DocumentSelectorPriority[DocumentSelectorPriority["PACKAGE_DIRECTORY"] = 4] = "PACKAGE_DIRECTORY";
    DocumentSelectorPriority[DocumentSelectorPriority["ROOT_DIRECTORY"] = 5] = "ROOT_DIRECTORY";
})(DocumentSelectorPriority || (DocumentSelectorPriority = {}));
function getMode(config) {
    if (typeof config.mode !== 'undefined') {
        return config.mode;
    }
    if (Array.isArray(config.presets)) {
        for (let i = config.presets.length - 1; i >= 0; i--) {
            let mode = getMode(config.presets[i]);
            if (typeof mode !== 'undefined') {
                return mode;
            }
        }
    }
}
function deleteMode(config) {
    delete config.mode;
    if (Array.isArray(config.presets)) {
        for (let preset of config.presets) {
            deleteMode(preset);
        }
    }
}
const documentSettingsCache = new Map();
async function getConfiguration(uri) {
    if (documentSettingsCache.has(uri)) {
        return documentSettingsCache.get(uri);
    }
    let [editor, tailwindCSS] = await Promise.all([
        connection.workspace.getConfiguration({
            section: 'editor',
            scopeUri: uri,
        }),
        connection.workspace.getConfiguration({
            section: 'tailwindCSS',
            scopeUri: uri,
        }),
    ]);
    editor = isObject(editor) ? editor : {};
    tailwindCSS = isObject(tailwindCSS) ? tailwindCSS : {};
    let config = (0, deepmerge_1.default)({
        editor: { tabSize: 2 },
        tailwindCSS: {
            emmetCompletions: false,
            classAttributes: ['class', 'className', 'ngClass'],
            codeActions: true,
            hovers: true,
            suggestions: true,
            validate: true,
            colorDecorators: true,
            rootFontSize: 16,
            lint: {
                cssConflict: 'warning',
                invalidApply: 'error',
                invalidScreen: 'error',
                invalidVariant: 'error',
                invalidConfigPath: 'error',
                invalidTailwindDirective: 'error',
                recommendedVariantOrder: 'warning',
            },
            showPixelEquivalents: true,
            includeLanguages: {},
            files: { exclude: ['**/.git/**', '**/node_modules/**', '**/.hg/**', '**/.svn/**'] },
            experimental: {
                classRegex: [],
                configFile: null,
            },
        },
    }, { editor, tailwindCSS }, { arrayMerge: (_destinationArray, sourceArray, _options) => sourceArray });
    documentSettingsCache.set(uri, config);
    return config;
}
function clearRequireCache() {
    Object.keys(require.cache).forEach((key) => {
        if (!key.endsWith('.node')) {
            delete require.cache[key];
        }
    });
    Object.keys(module_1.default._pathCache).forEach((key) => {
        delete module_1.default._pathCache[key];
    });
}
function withoutLogs(getter) {
    let fns = {
        log: console.log,
        warn: console.warn,
        error: console.error,
    };
    for (let key in fns) {
        console[key] = () => { };
    }
    try {
        return getter();
    }
    finally {
        for (let key in fns) {
            console[key] = fns[key];
        }
    }
}
function withFallback(getter, fallback) {
    try {
        return getter();
    }
    catch (e) {
        return fallback;
    }
}
function dirContains(dir, file) {
    let relative = path.relative(dir, file);
    return !!relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}
function changeAffectsFile(change, files) {
    for (let file of files) {
        if (change === file || dirContains(change, file)) {
            return true;
        }
    }
    return false;
}
// We need to add parent directories to the watcher:
// https://github.com/microsoft/vscode/issues/60813
function getWatchPatternsForFile(file, root) {
    let tmp;
    let dir = path.dirname(file);
    let patterns = [file, dir];
    if (dir === root) {
        return patterns;
    }
    while (true) {
        dir = path.dirname((tmp = dir));
        if (tmp === dir) {
            break;
        }
        else {
            patterns.push(dir);
            if (dir === root) {
                break;
            }
        }
    }
    return patterns;
}
async function createProjectService(projectKey, projectConfig, connection, params, documentService, updateCapabilities, checkOpenDocuments, refreshDiagnostics, watchPatterns, initialTailwindVersion) {
    let enabled = false;
    const folder = projectConfig.folder;
    const disposables = [];
    let documentSelector = projectConfig.documentSelector;
    let itemDefaults = params.capabilities.textDocument?.completion?.completionList?.itemDefaults ?? [];
    // VS Code _does_ support `itemDefaults.data` since at least 1.67.0 (this extension's min version)
    // but it doesn't advertise it in its capabilities. So we manually add it here.
    // See also: https://github.com/microsoft/vscode-languageserver-node/issues/1181
    if (params.clientInfo?.name?.includes('Visual Studio Code') && !itemDefaults.includes('data')) {
        itemDefaults.push('data');
    }
    let state = {
        enabled: false,
        completionItemData: {
            _projectKey: projectKey,
        },
        editor: {
            connection,
            folder,
            userLanguages: params.initializationOptions?.userLanguages
                ? params.initializationOptions.userLanguages
                : {},
            // TODO
            capabilities: {
                configuration: true,
                diagnosticRelatedInformation: true,
                itemDefaults,
            },
            getConfiguration,
            getDocumentSymbols: (uri) => {
                return connection.sendRequest('@/tailwindCSS/getDocumentSymbols', { uri });
            },
            async readDirectory(document, directory) {
                try {
                    directory = path.resolve(path.dirname((0, uri_1.getFileFsPath)(document.uri)), directory);
                    let dirents = await fs.promises.readdir(directory, { withFileTypes: true });
                    let result = await Promise.all(dirents.map(async (dirent) => {
                        let isDirectory = dirent.isDirectory();
                        return (await (0, isExcluded_1.default)(state, document, path.join(directory, dirent.name, isDirectory ? '/' : '')))
                            ? null
                            : [dirent.name, { isDirectory }];
                    }));
                    return result.filter((item) => item !== null);
                }
                catch {
                    return [];
                }
            },
        },
    };
    if (projectConfig.configPath) {
        let deps = [];
        try {
            deps = (0, getModuleDependencies_1.getModuleDependencies)(projectConfig.configPath);
        }
        catch { }
        watchPatterns([
            ...getWatchPatternsForFile(projectConfig.configPath, projectConfig.folder),
            ...deps.flatMap((dep) => getWatchPatternsForFile(dep, projectConfig.folder)),
        ]);
    }
    function log(...args) {
        console.log(`[${path.relative(projectConfig.folder, projectConfig.configPath)}] ${args.join(' ')}`);
    }
    function onFileEvents(changes) {
        let needsInit = false;
        let needsRebuild = false;
        for (let change of changes) {
            let file = (0, normalize_path_1.default)(change.file);
            let isConfigFile = changeAffectsFile(file, [projectConfig.configPath]);
            let isDependency = changeAffectsFile(file, state.dependencies ?? []);
            let isPackageFile = (0, minimatch_1.default)(file, `**/${constants_1.PACKAGE_LOCK_GLOB}`, { dot: true });
            if (!isConfigFile && !isDependency && !isPackageFile)
                continue;
            if (!enabled) {
                if (!projectConfig.isUserConfigured &&
                    projectConfig.configPath &&
                    (isConfigFile || isDependency)) {
                    documentSelector = [
                        ...documentSelector.filter(({ priority }) => priority !== DocumentSelectorPriority.CONTENT_FILE),
                        ...getContentDocumentSelectorFromConfigFile(projectConfig.configPath, initialTailwindVersion, projectConfig.folder),
                    ];
                    checkOpenDocuments();
                }
                continue;
            }
            if (change.type === node_1.FileChangeType.Created) {
                log('File created:', change.file);
                needsInit = true;
                break;
            }
            else if (change.type === node_1.FileChangeType.Changed) {
                log('File changed:', change.file);
                if (!state.enabled || isPackageFile) {
                    needsInit = true;
                    break;
                }
                else {
                    needsRebuild = true;
                }
            }
            else if (change.type === node_1.FileChangeType.Deleted) {
                log('File deleted:', change.file);
                if (!state.enabled || isConfigFile || isPackageFile) {
                    needsInit = true;
                    break;
                }
                else {
                    needsRebuild = true;
                }
            }
        }
        if (needsInit) {
            tryInit();
        }
        else if (needsRebuild) {
            tryRebuild();
        }
    }
    function resetState() {
        // clearAllDiagnostics(state)
        Object.keys(state).forEach((key) => {
            // Keep `dependencies` to ensure that they are still watched
            if (key !== 'editor' && key !== 'dependencies') {
                delete state[key];
            }
        });
        state.enabled = false;
        refreshDiagnostics();
        updateCapabilities();
        connection.sendNotification('@/tailwindCSS/projectReset');
    }
    async function tryInit() {
        if (!enabled) {
            return;
        }
        try {
            await init();
            connection.sendNotification('@/tailwindCSS/projectInitialized');
        }
        catch (error) {
            resetState();
            (0, error_1.showError)(connection, error);
        }
    }
    async function tryRebuild() {
        if (!enabled) {
            return;
        }
        try {
            await rebuild();
        }
        catch (error) {
            resetState();
            (0, error_1.showError)(connection, error);
        }
    }
    async function init() {
        log('Initializing...');
        clearRequireCache();
        let configPath = projectConfig.configPath;
        if (!configPath) {
            throw new error_1.SilentError('No config file found.');
        }
        watchPatterns(getWatchPatternsForFile(configPath, projectConfig.folder));
        const pnpPath = find_up_1.default.sync((dir) => {
            let pnpFile = path.join(dir, '.pnp.js');
            if (find_up_1.default.sync.exists(pnpFile)) {
                return pnpFile;
            }
            pnpFile = path.join(dir, '.pnp.cjs');
            if (find_up_1.default.sync.exists(pnpFile)) {
                return pnpFile;
            }
            if (dir === path.normalize(folder)) {
                return find_up_1.default.stop;
            }
        }, { cwd: folder });
        if (pnpPath) {
            let pnpApi = require(pnpPath);
            pnpApi.setup();
            (0, resolveFrom_1.setPnpApi)(pnpApi);
        }
        const configDependencies = (0, getModuleDependencies_1.getModuleDependencies)(configPath);
        const configId = getConfigId(configPath, configDependencies);
        const configDir = path.dirname(configPath);
        let tailwindcss;
        let postcss;
        let postcssSelectorParser;
        let jitModules;
        let tailwindcssVersion;
        let postcssVersion;
        let pluginVersions;
        let browserslist;
        let resolveConfigFn;
        let loadConfigFn;
        let featureFlags = { future: [], experimental: [] };
        let applyComplexClasses;
        try {
            const tailwindcssPath = (0, resolveFrom_1.default)(configDir, 'tailwindcss');
            const tailwindcssPkgPath = (0, resolveFrom_1.default)(configDir, 'tailwindcss/package.json');
            const tailwindDir = path.dirname(tailwindcssPkgPath);
            const postcssPath = (0, resolveFrom_1.default)(tailwindDir, 'postcss');
            const postcssPkgPath = (0, resolveFrom_1.default)(tailwindDir, 'postcss/package.json');
            const postcssDir = path.dirname(postcssPkgPath);
            const postcssSelectorParserPath = (0, resolveFrom_1.default)(tailwindDir, 'postcss-selector-parser');
            postcssVersion = require(postcssPkgPath).version;
            tailwindcssVersion = require(tailwindcssPkgPath).version;
            pluginVersions = Object.keys(plugins_1.default)
                .map((plugin) => {
                try {
                    return require((0, resolveFrom_1.default)(configDir, `${plugin}/package.json`)).version;
                }
                catch (_) {
                    return '';
                }
            })
                .join(',');
            if (state.enabled &&
                postcssVersion === state.modules.postcss.version &&
                tailwindcssVersion === state.modules.tailwindcss.version &&
                pluginVersions === state.pluginVersions &&
                configPath === state.configPath &&
                configId === state.configId) {
                return;
            }
            log(`Loaded Tailwind CSS config file: ${configPath}`);
            postcss = require(postcssPath);
            postcssSelectorParser = require(postcssSelectorParserPath);
            log(`Loaded postcss v${postcssVersion}: ${postcssDir}`);
            tailwindcss = require(tailwindcssPath);
            log(`Loaded tailwindcss v${tailwindcssVersion}: ${tailwindDir}`);
            try {
                resolveConfigFn = require((0, resolveFrom_1.default)(tailwindDir, './resolveConfig.js'));
            }
            catch (_) {
                try {
                    const resolveConfig = require((0, resolveFrom_1.default)(tailwindDir, './lib/util/resolveConfig.js'));
                    const defaultConfig = require((0, resolveFrom_1.default)(tailwindDir, './stubs/defaultConfig.stub.js'));
                    resolveConfigFn = (config) => resolveConfig([config, defaultConfig]);
                }
                catch (_) {
                    try {
                        const resolveConfig = require((0, resolveFrom_1.default)(tailwindDir, './lib/util/mergeConfigWithDefaults.js'));
                        const defaultConfig = require((0, resolveFrom_1.default)(tailwindDir, './defaultConfig.js'));
                        resolveConfigFn = (config) => resolveConfig.default(config, defaultConfig());
                    }
                    catch (_) {
                        throw Error('Failed to load resolveConfig function.');
                    }
                }
            }
            try {
                loadConfigFn = require((0, resolveFrom_1.default)(tailwindDir, './loadConfig.js'));
            }
            catch { }
            if (semver.gte(tailwindcssVersion, '1.4.0') && semver.lte(tailwindcssVersion, '1.99.0')) {
                const browserslistPath = (0, resolveFrom_1.default)(tailwindDir, 'browserslist');
                // TODO: set path to nearest dir with package.json?
                browserslist = require(browserslistPath)(undefined, { path: folder });
            }
            if (semver.gte(tailwindcssVersion, '1.99.0')) {
                applyComplexClasses = firstOptional(() => require((0, resolveFrom_1.default)(tailwindDir, './lib/lib/substituteClassApplyAtRules')));
            }
            else if (semver.gte(tailwindcssVersion, '1.7.0')) {
                applyComplexClasses = require((0, resolveFrom_1.default)(tailwindDir, './lib/flagged/applyComplexClasses'));
            }
            try {
                featureFlags = require((0, resolveFrom_1.default)(tailwindDir, './lib/featureFlags.js')).default;
            }
            catch (_) { }
            // stubs
            let tailwindDirectives = new Set();
            let root = postcss.root();
            let result = { opts: {}, messages: [] };
            let registerDependency = () => { };
            try {
                let createContext = first(() => {
                    let createContextFn = require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/lib/setupContextUtils')).createContext;
                    assert_1.default.strictEqual(typeof createContextFn, 'function');
                    return (state) => createContextFn(state.config);
                }, () => {
                    let createContextFn = require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/jit/lib/setupContextUtils')).createContext;
                    assert_1.default.strictEqual(typeof createContextFn, 'function');
                    return (state) => createContextFn(state.config);
                }, 
                // TODO: the next two are canary releases only so can probably be removed
                () => {
                    let setupTrackingContext = require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/jit/lib/setupTrackingContext')).default;
                    assert_1.default.strictEqual(typeof setupTrackingContext, 'function');
                    return (state) => setupTrackingContext(state.configPath, tailwindDirectives, registerDependency)(result, root);
                }, () => {
                    let setupContext = require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/jit/lib/setupContext')).default;
                    assert_1.default.strictEqual(typeof setupContext, 'function');
                    return (state) => setupContext(state.configPath, tailwindDirectives)(result, root);
                });
                jitModules = {
                    generateRules: {
                        module: first(() => require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/lib/generateRules')).generateRules, () => require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/jit/lib/generateRules'))
                            .generateRules),
                    },
                    createContext: {
                        module: createContext,
                    },
                    expandApplyAtRules: {
                        module: first(() => require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/lib/expandApplyAtRules')).default, () => require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/jit/lib/expandApplyAtRules'))
                            .default),
                    },
                    evaluateTailwindFunctions: {
                        module: firstOptional(() => require((0, resolveFrom_1.default)(configDir, 'tailwindcss/lib/lib/evaluateTailwindFunctions'))
                            .default),
                    },
                };
            }
            catch (_) {
                try {
                    let setupContext = require((0, resolveFrom_1.default)(configDir, 'tailwindcss/jit/lib/setupContext'));
                    jitModules = {
                        generateRules: {
                            module: require((0, resolveFrom_1.default)(configDir, 'tailwindcss/jit/lib/generateRules'))
                                .generateRules,
                        },
                        createContext: {
                            module: (state) => setupContext(state.configPath, tailwindDirectives)(result, root),
                        },
                        expandApplyAtRules: {
                            module: require((0, resolveFrom_1.default)(configDir, 'tailwindcss/jit/lib/expandApplyAtRules')),
                        },
                    };
                }
                catch (_) { }
            }
        }
        catch (error) {
            tailwindcss = require('tailwindcss');
            resolveConfigFn = require('tailwindcss/resolveConfig');
            loadConfigFn = require('tailwindcss/loadConfig');
            postcss = require('postcss');
            tailwindcssVersion = require('tailwindcss/package.json').version;
            postcssVersion = require('postcss/package.json').version;
            postcssSelectorParser = require('postcss-selector-parser');
            jitModules = {
                generateRules: { module: require('tailwindcss/lib/lib/generateRules').generateRules },
                createContext: {
                    module: (state) => require('tailwindcss/lib/lib/setupContextUtils').createContext(state.config),
                },
                expandApplyAtRules: {
                    module: require('tailwindcss/lib/lib/expandApplyAtRules').default,
                },
            };
            log('Failed to load workspace modules.');
            log(`Using bundled version of \`tailwindcss\`: v${tailwindcssVersion}`);
            log(`Using bundled version of \`postcss\`: v${postcssVersion}`);
        }
        state.configPath = configPath;
        state.modules = {
            tailwindcss: { version: tailwindcssVersion, module: tailwindcss },
            postcss: { version: postcssVersion, module: postcss },
            postcssSelectorParser: { module: postcssSelectorParser },
            resolveConfig: { module: resolveConfigFn },
            loadConfig: { module: loadConfigFn },
            jit: jitModules,
        };
        state.browserslist = browserslist;
        state.featureFlags = featureFlags;
        state.version = tailwindcssVersion;
        state.pluginVersions = pluginVersions;
        try {
            state.corePlugins = Object.keys(require((0, resolveFrom_1.default)(path.dirname(state.configPath), 'tailwindcss/lib/plugins/index.js')));
        }
        catch (_) { }
        if (applyComplexClasses && !applyComplexClasses.default.__patched) {
            let _applyComplexClasses = applyComplexClasses.default;
            applyComplexClasses.default = (config, ...args) => {
                if (state.jit) {
                    return state.modules.jit.expandApplyAtRules.module(state.jitContext);
                }
                let configClone = (0, full_1.klona)(config);
                configClone.separator = typeof state.separator === 'undefined' ? ':' : state.separator;
                let fn = _applyComplexClasses(configClone, ...args);
                return async (css) => {
                    css.walkRules((rule) => {
                        const newSelector = rule.selector.replace(/__TWSEP__(.*?)__TWSEP__/g, '$1');
                        if (newSelector !== rule.selector) {
                            rule.before(postcss.comment({
                                text: '__ORIGINAL_SELECTOR__:' + rule.selector,
                            }));
                            rule.selector = newSelector;
                        }
                    });
                    await fn(css);
                    css.walkComments((comment) => {
                        if (comment.text.startsWith('__ORIGINAL_SELECTOR__:')) {
                            comment.next().selector = comment.text.replace(/^__ORIGINAL_SELECTOR__:/, '');
                            comment.remove();
                        }
                    });
                    return css;
                };
            };
            applyComplexClasses.default.__patched = true;
        }
        // state.postcssPlugins = { before: [], after: [] }
        // try {
        //   let { plugins: postcssPlugins } = await postcssLoadConfig({ cwd: folder }, state.configPath)
        //   let tailwindIndex = postcssPlugins.findIndex((p) => {
        //     if (typeof p === 'function') {
        //       return (p as any)().postcssPlugin === 'tailwindcss'
        //     }
        //     return (p as any).postcssPlugin === 'tailwindcss'
        //   })
        //   console.log({ postcssPlugins })
        //   if (tailwindIndex !== -1) {
        //     console.log('here')
        //     state.postcssPlugins = {
        //       before: postcssPlugins.slice(0, tailwindIndex),
        //       after: postcssPlugins.slice(tailwindIndex + 1),
        //     }
        //   }
        // } catch (_error) {
        //   console.log(_error)
        // }
        await tryRebuild();
    }
    async function rebuild() {
        log('Building...');
        clearRequireCache();
        const { tailwindcss, postcss, resolveConfig, loadConfig } = state.modules;
        const sepLocation = semver.gte(tailwindcss.version, '0.99.0')
            ? ['separator']
            : ['options', 'separator'];
        let presetVariants = [];
        let originalConfig;
        let isV3 = semver.gte(tailwindcss.version, '2.99.0');
        let hook;
        if (loadConfig.module) {
            hook = new hook_1.default(fs.realpathSync(state.configPath));
            try {
                originalConfig = await loadConfig.module(state.configPath);
                originalConfig = originalConfig.default ?? originalConfig;
                state.jit = true;
            }
            finally {
                hook.unhook();
            }
        }
        else {
            hook = new hook_1.default(fs.realpathSync(state.configPath), (exports) => {
                originalConfig = (0, full_1.klona)(exports);
                let separator = (0, dlv_1.default)(exports, sepLocation);
                if (typeof separator !== 'string') {
                    separator = ':';
                }
                (0, dset_1.dset)(exports, sepLocation, `__TWSEP__${separator}__TWSEP__`);
                exports[isV3 ? 'content' : 'purge'] = [];
                let mode = getMode(exports);
                deleteMode(exports);
                let isJit = isV3 || (state.modules.jit && mode === 'jit');
                if (isJit) {
                    state.jit = true;
                    exports.variants = [];
                    if (Array.isArray(exports.presets)) {
                        for (let preset of exports.presets) {
                            presetVariants.push(preset.variants);
                            preset.variants = [];
                        }
                    }
                }
                else {
                    state.jit = false;
                }
                if (state.corePlugins) {
                    let corePluginsConfig = {};
                    for (let pluginName of state.corePlugins) {
                        corePluginsConfig[pluginName] = true;
                    }
                    exports.corePlugins = corePluginsConfig;
                }
                // inject JIT `matchUtilities` function
                if (Array.isArray(exports.plugins)) {
                    exports.plugins = exports.plugins.map((plugin) => {
                        if (plugin.__isOptionsFunction) {
                            plugin = plugin();
                        }
                        if (typeof plugin === 'function') {
                            let newPlugin = (...args) => {
                                if (!args[0].matchUtilities) {
                                    args[0].matchUtilities = () => { };
                                }
                                return plugin(...args);
                            };
                            // @ts-ignore
                            newPlugin.__intellisense_cache_bust = Math.random();
                            return newPlugin;
                        }
                        if (plugin.handler) {
                            return {
                                ...plugin,
                                handler: (...args) => {
                                    if (!args[0].matchUtilities) {
                                        args[0].matchUtilities = () => { };
                                    }
                                    return plugin.handler(...args);
                                },
                                __intellisense_cache_bust: Math.random(),
                            };
                        }
                        return plugin;
                    });
                }
                return exports;
            });
            try {
                require(state.configPath);
            }
            catch (error) {
                hook.unhook();
                throw error;
            }
        }
        if (!originalConfig) {
            throw new error_1.SilentError(`Failed to load config file: ${state.configPath}`);
        }
        /////////////////////
        if (!projectConfig.isUserConfigured) {
            documentSelector = [
                ...documentSelector.filter(({ priority }) => priority !== DocumentSelectorPriority.CONTENT_FILE),
                ...getContentDocumentSelectorFromConfigFile(state.configPath, tailwindcss.version, projectConfig.folder, originalConfig),
            ];
        }
        //////////////////////
        try {
            state.config = resolveConfig.module(originalConfig);
            state.separator = (0, dlv_1.default)(state.config, sepLocation);
            if (typeof state.separator !== 'string') {
                state.separator = ':';
            }
            state.blocklist = Array.isArray(state.config.blocklist) ? state.config.blocklist : [];
            delete state.config.blocklist;
            if (state.jit) {
                state.jitContext = state.modules.jit.createContext.module(state);
                state.jitContext.tailwindConfig.separator = state.config.separator;
                if (state.jitContext.getClassList) {
                    let classList = state.jitContext
                        .getClassList({ includeMetadata: true })
                        .filter((className) => className !== '*');
                    state.classListContainsMetadata = classList.some((cls) => Array.isArray(cls));
                    state.classList = classList.map((className) => {
                        if (Array.isArray(className)) {
                            return [
                                className[0],
                                { color: (0, color_1.getColor)(state, className[0]), ...(className[1] ?? {}) },
                            ];
                        }
                        return [className, { color: (0, color_1.getColor)(state, className) }];
                    });
                }
            }
            else {
                delete state.jitContext;
                delete state.classList;
            }
        }
        catch (error) {
            hook?.unhook();
            throw error;
        }
        let postcssResult;
        if (state.classList) {
            hook?.unhook();
        }
        else {
            try {
                postcssResult = await postcss
                    .module([
                    // ...state.postcssPlugins.before.map((x) => x()),
                    tailwindcss.module(state.configPath),
                    // ...state.postcssPlugins.after.map((x) => x()),
                ])
                    .process([
                    semver.gte(tailwindcss.version, '0.99.0') ? 'base' : 'preflight',
                    'components',
                    'utilities',
                ]
                    .map((x) => `/*__tw_intellisense_layer_${x}__*/\n@tailwind ${x};`)
                    .join('\n'), {
                    from: undefined,
                });
            }
            catch (error) {
                throw error;
            }
            finally {
                hook?.unhook();
            }
        }
        // if (state.dependencies) {
        //   chokidarWatcher?.unwatch(state.dependencies)
        // }
        state.dependencies = (0, getModuleDependencies_1.getModuleDependencies)(state.configPath);
        // chokidarWatcher?.add(state.dependencies)
        watchPatterns((state.dependencies ?? []).flatMap((dep) => getWatchPatternsForFile(dep, projectConfig.folder)));
        state.configId = getConfigId(state.configPath, state.dependencies);
        state.plugins = await getPlugins(originalConfig);
        if (postcssResult) {
            state.classNames = (await (0, extractClassNames_1.default)(postcssResult.root));
        }
        state.variants = getVariants(state);
        let screens = (0, dlv_1.default)(state.config, 'theme.screens', (0, dlv_1.default)(state.config, 'screens', {}));
        state.screens = isObject(screens) ? Object.keys(screens) : [];
        state.enabled = true;
        // updateAllDiagnostics(state)
        refreshDiagnostics();
        updateCapabilities();
    }
    return {
        projectConfig,
        enabled() {
            return enabled;
        },
        enable() {
            enabled = true;
        },
        state,
        documentSelector() {
            return documentSelector;
        },
        tryInit,
        async dispose() {
            state = { enabled: false };
            for (let disposable of disposables) {
                ;
                (await disposable).dispose();
            }
        },
        async onUpdateSettings(settings) {
            if (state.enabled) {
                refreshDiagnostics();
            }
            if (settings.editor.colorDecorators) {
                updateCapabilities();
            }
            else {
                connection.sendNotification('@/tailwindCSS/clearColors');
            }
        },
        onFileEvents,
        async onHover(params) {
            return withFallback(async () => {
                if (!state.enabled)
                    return null;
                let document = documentService.getDocument(params.textDocument.uri);
                if (!document)
                    return null;
                let settings = await state.editor.getConfiguration(document.uri);
                if (!settings.tailwindCSS.hovers)
                    return null;
                if (await (0, isExcluded_1.default)(state, document))
                    return null;
                return (0, hoverProvider_1.doHover)(state, document, params.position);
            }, null);
        },
        async onCompletion(params) {
            return withFallback(async () => {
                if (!state.enabled)
                    return null;
                let document = documentService.getDocument(params.textDocument.uri);
                if (!document)
                    return null;
                let settings = await state.editor.getConfiguration(document.uri);
                if (!settings.tailwindCSS.suggestions)
                    return null;
                if (await (0, isExcluded_1.default)(state, document))
                    return null;
                return (0, completionProvider_1.doComplete)(state, document, params.position, params.context);
            }, null);
        },
        onCompletionResolve(item) {
            return withFallback(() => {
                if (!state.enabled)
                    return null;
                return (0, completionProvider_1.resolveCompletionItem)(state, item);
            }, null);
        },
        async onCodeAction(params) {
            return withFallback(async () => {
                if (!state.enabled)
                    return null;
                let document = documentService.getDocument(params.textDocument.uri);
                if (!document)
                    return null;
                let settings = await state.editor.getConfiguration(document.uri);
                if (!settings.tailwindCSS.codeActions)
                    return null;
                return (0, codeActionProvider_1.doCodeActions)(state, params, document);
            }, null);
        },
        onDocumentLinks(params) {
            if (!state.enabled)
                return null;
            let document = documentService.getDocument(params.textDocument.uri);
            if (!document)
                return null;
            return (0, documentLinksProvider_1.getDocumentLinks)(state, document, (linkPath) => vscode_uri_1.URI.file(path.resolve(path.dirname(vscode_uri_1.URI.parse(document.uri).fsPath), linkPath)).toString());
        },
        provideDiagnostics: (0, debounce_1.debounce)((document) => {
            if (!state.enabled)
                return;
            (0, diagnosticsProvider_1.provideDiagnostics)(state, document);
        }, params.initializationOptions?.testMode ? 0 : 500),
        provideDiagnosticsForce: (document) => {
            if (!state.enabled)
                return;
            (0, diagnosticsProvider_1.provideDiagnostics)(state, document);
        },
        async onDocumentColor(params) {
            return withFallback(async () => {
                if (!state.enabled)
                    return [];
                let document = documentService.getDocument(params.textDocument.uri);
                if (!document)
                    return [];
                if (await (0, isExcluded_1.default)(state, document))
                    return null;
                return (0, documentColorProvider_1.getDocumentColors)(state, document);
            }, null);
        },
        async onColorPresentation(params) {
            let document = documentService.getDocument(params.textDocument.uri);
            if (!document)
                return [];
            let className = document.getText(params.range);
            let match = className.match(new RegExp(`-\\[(${colorNames.join('|')}|(?:(?:#|rgba?\\(|hsla?\\())[^\\]]+)\\]$`, 'i'));
            // let match = className.match(/-\[((?:#|rgba?\(|hsla?\()[^\]]+)\]$/i)
            if (match === null)
                return [];
            let currentColor = match[1];
            let isNamedColor = colorNames.includes(currentColor);
            let color = {
                mode: 'rgb',
                r: params.color.red,
                g: params.color.green,
                b: params.color.blue,
                alpha: params.color.alpha,
            };
            let hexValue = culori.formatHex8(color);
            if (!isNamedColor && (currentColor.length === 4 || currentColor.length === 5)) {
                let [, ...chars] = hexValue.match(/^#([a-f\d])\1([a-f\d])\2([a-f\d])\3(?:([a-f\d])\4)?$/i) ?? [];
                if (chars.length) {
                    hexValue = `#${chars.filter(Boolean).join('')}`;
                }
            }
            if (hexValue.length === 5) {
                hexValue = hexValue.replace(/f$/, '');
            }
            else if (hexValue.length === 9) {
                hexValue = hexValue.replace(/ff$/, '');
            }
            let prefix = className.substr(0, match.index);
            return [
                hexValue,
                culori.formatRgb(color).replace(/ /g, ''),
                culori
                    .formatHsl(color)
                    .replace(/ /g, '')
                    // round numbers
                    .replace(/\d+\.\d+(%?)/g, (value, suffix) => `${Math.round(parseFloat(value))}${suffix}`),
            ].map((value) => ({ label: `${prefix}-[${value}]` }));
        },
        sortClassLists(classLists) {
            if (!state.jit) {
                return classLists;
            }
            return classLists.map((classList) => {
                let result = '';
                let parts = classList.split(/(\s+)/);
                let classes = parts.filter((_, i) => i % 2 === 0);
                let whitespace = parts.filter((_, i) => i % 2 !== 0);
                if (classes[classes.length - 1] === '') {
                    classes.pop();
                }
                let classNamesWithOrder = state.jitContext.getClassOrder
                    ? state.jitContext.getClassOrder(classes)
                    : getClassOrderPolyfill(state, classes);
                classes = classNamesWithOrder
                    .sort(([, a], [, z]) => {
                    if (a === z)
                        return 0;
                    if (a === null)
                        return -1;
                    if (z === null)
                        return 1;
                    return (0, jit_1.bigSign)(a - z);
                })
                    .map(([className]) => className);
                for (let i = 0; i < classes.length; i++) {
                    result += `${classes[i]}${whitespace[i] ?? ''}`;
                }
                return result;
            });
        },
    };
}
function prefixCandidate(state, selector) {
    let prefix = state.config.prefix;
    return typeof prefix === 'function' ? prefix(selector) : prefix + selector;
}
function getClassOrderPolyfill(state, classes) {
    let parasiteUtilities = new Set([prefixCandidate(state, 'group'), prefixCandidate(state, 'peer')]);
    let classNamesWithOrder = [];
    for (let className of classes) {
        let order = state.modules.jit.generateRules
            .module(new Set([className]), state.jitContext)
            .sort(([a], [z]) => (0, jit_1.bigSign)(z - a))[0]?.[0] ?? null;
        if (order === null && parasiteUtilities.has(className)) {
            order = state.jitContext.layerOrder.components;
        }
        classNamesWithOrder.push([className, order]);
    }
    return classNamesWithOrder;
}
function isObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]';
}
function runPlugin(plugin, state, apiOverrides = {}) {
    let config = state.config;
    let postcss = state.modules.postcss.module;
    let browserslist = state.browserslist;
    const browserslistTarget = browserslist && browserslist.includes('ie 11') ? 'ie11' : 'relaxed';
    const pluginFn = typeof plugin === 'function' ? plugin : plugin.handler;
    try {
        pluginFn({
            addUtilities: () => { },
            addComponents: () => { },
            addBase: () => { },
            matchUtilities: () => { },
            addVariant: () => { },
            e: (x) => x,
            prefix: (x) => x,
            theme: (path, defaultValue) => (0, dlv_1.default)(config, `theme.${path}`, defaultValue),
            variants: () => [],
            config: (path, defaultValue) => (0, dlv_1.default)(config, path, defaultValue),
            corePlugins: (path) => {
                if (Array.isArray(config.corePlugins)) {
                    return config.corePlugins.includes(path);
                }
                return (0, dlv_1.default)(config, `corePlugins.${path}`, true);
            },
            target: (path) => {
                if (typeof config.target === 'string') {
                    return config.target === 'browserslist' ? browserslistTarget : config.target;
                }
                const [defaultTarget, targetOverrides] = (0, dlv_1.default)(config, 'target');
                const target = (0, dlv_1.default)(targetOverrides, path, defaultTarget);
                return target === 'browserslist' ? browserslistTarget : target;
            },
            postcss,
            ...apiOverrides,
        });
    }
    catch (_) { }
}
function isAtRule(node) {
    return node.type === 'atrule';
}
function getVariants(state) {
    if (state.jitContext?.getVariants) {
        return state.jitContext.getVariants();
    }
    if (state.jit) {
        let result = [];
        // [name, [sort, fn]]
        // [name, [[sort, fn]]]
        Array.from(state.jitContext.variantMap).forEach(([variantName, variantFnOrFns]) => {
            result.push({
                name: variantName,
                values: [],
                isArbitrary: false,
                hasDash: true,
                selectors: () => {
                    function escape(className) {
                        let node = state.modules.postcssSelectorParser.module.className();
                        node.value = className;
                        return (0, dlv_1.default)(node, 'raws.value', node.value);
                    }
                    let fns = (Array.isArray(variantFnOrFns[0]) ? variantFnOrFns : [variantFnOrFns]).map(([_sort, fn]) => fn);
                    let placeholder = '__variant_placeholder__';
                    let root = state.modules.postcss.module.root({
                        nodes: [
                            state.modules.postcss.module.rule({
                                selector: `.${escape(placeholder)}`,
                                nodes: [],
                            }),
                        ],
                    });
                    let classNameParser = state.modules.postcssSelectorParser.module((selectors) => {
                        return selectors.first.filter(({ type }) => type === 'class').pop().value;
                    });
                    function getClassNameFromSelector(selector) {
                        return classNameParser.transformSync(selector);
                    }
                    function modifySelectors(modifierFunction) {
                        root.each((rule) => {
                            if (rule.type !== 'rule') {
                                return;
                            }
                            rule.selectors = rule.selectors.map((selector) => {
                                return modifierFunction({
                                    get className() {
                                        return getClassNameFromSelector(selector);
                                    },
                                    selector,
                                });
                            });
                        });
                        return root;
                    }
                    let definitions = [];
                    for (let fn of fns) {
                        let definition;
                        let container = root.clone();
                        let returnValue = withoutLogs(() => fn({
                            container,
                            separator: state.separator,
                            modifySelectors,
                            format: (def) => {
                                definition = def.replace(/:merge\(([^)]+)\)/g, '$1');
                            },
                            wrap: (rule) => {
                                if (isAtRule(rule)) {
                                    definition = `@${rule.name} ${rule.params}`;
                                }
                            },
                        }));
                        if (!definition) {
                            definition = returnValue;
                        }
                        if (definition) {
                            definitions.push(definition);
                            continue;
                        }
                        container.walkDecls((decl) => {
                            decl.remove();
                        });
                        definition = container
                            .toString()
                            .replace(`.${escape(`${variantName}:${placeholder}`)}`, '&')
                            .replace(/(?<!\\)[{}]/g, '')
                            .replace(/\s*\n\s*/g, ' ')
                            .trim();
                        if (!definition.includes(placeholder)) {
                            definitions.push(definition);
                        }
                    }
                    return definitions;
                },
            });
        });
        return result;
    }
    let config = state.config;
    let tailwindcssVersion = state.modules.tailwindcss.version;
    let variants = ['responsive', 'hover'];
    semver.gte(tailwindcssVersion, '0.3.0') && variants.push('focus', 'group-hover');
    semver.gte(tailwindcssVersion, '0.5.0') && variants.push('active');
    semver.gte(tailwindcssVersion, '0.7.0') && variants.push('focus-within');
    semver.gte(tailwindcssVersion, '1.0.0-beta.1') && variants.push('default');
    semver.gte(tailwindcssVersion, '1.1.0') &&
        variants.push('first', 'last', 'odd', 'even', 'disabled', 'visited');
    semver.gte(tailwindcssVersion, '1.3.0') && variants.push('group-focus');
    semver.gte(tailwindcssVersion, '1.5.0') && variants.push('focus-visible', 'checked');
    semver.gte(tailwindcssVersion, '1.6.0') && variants.push('motion-safe', 'motion-reduce');
    semver.gte(tailwindcssVersion, '2.0.0-alpha.1') && variants.push('dark');
    let plugins = Array.isArray(config.plugins) ? config.plugins : [];
    plugins.forEach((plugin) => {
        runPlugin(plugin, state, {
            addVariant: (name) => {
                variants.push(name);
            },
        });
    });
    return variants.map((variant) => ({
        name: variant,
        values: [],
        isArbitrary: false,
        hasDash: true,
        selectors: () => [],
    }));
}
async function getPlugins(config) {
    let plugins = config.plugins;
    if (!Array.isArray(plugins)) {
        return [];
    }
    return Promise.all(plugins.map(async (plugin) => {
        let pluginConfig = plugin.config;
        if (!isObject(pluginConfig)) {
            pluginConfig = {};
        }
        let contributes = {
            theme: isObject(pluginConfig.theme) ? Object.keys(pluginConfig.theme) : [],
            variants: isObject(pluginConfig.variants) ? Object.keys(pluginConfig.variants) : [],
        };
        const fn = plugin.handler || plugin;
        const fnName = typeof fn.name === 'string' && fn.name !== 'handler' && fn.name !== '' ? fn.name : null;
        try {
            fn();
        }
        catch (e) {
            const trace = stack_trace_1.default.parse(e);
            if (trace.length === 0) {
                return {
                    name: fnName,
                };
            }
            const file = trace[0].fileName;
            const dir = path.dirname(file);
            let pkgPath = pkg_up_1.default.sync({ cwd: dir });
            if (!pkgPath) {
                return {
                    name: fnName,
                };
            }
            let pkg;
            try {
                pkg = require(pkg);
            }
            catch (_) {
                return {
                    name: fnName,
                };
            }
            if (pkg.name && path.resolve(dir, pkg.main || 'index.js') === file) {
                return {
                    name: pkg.name,
                    homepage: pkg.homepage,
                    contributes,
                };
            }
        }
        return {
            name: fnName,
        };
    }));
    // try {
    //   return reimport(resolveFrom(tailwindDir, './lib/corePlugins.js'))
    //   return require('./lib/corePlugins.js', tailwindBase).default({
    //     corePlugins: resolvedConfig.corePlugins,
    //   })
    // } catch (_) {
    //   return []
    // }
}
async function getConfigFileFromCssFile(cssFile) {
    let css = (0, doc_1.getTextWithoutComments)(await fs.promises.readFile(cssFile, 'utf8'), 'css');
    let match = css.match(/@config\s*(?<config>'[^']+'|"[^"]+")/);
    if (!match) {
        return null;
    }
    return (0, normalize_path_1.default)(path.resolve(path.dirname(cssFile), match.groups.config.slice(1, -1)));
}
function getPackageRoot(cwd, rootDir) {
    try {
        let pkgJsonPath = find_up_1.default.sync((dir) => {
            let pkgJson = path.join(dir, 'package.json');
            if (find_up_1.default.sync.exists(pkgJson)) {
                return pkgJson;
            }
            if (dir === path.normalize(rootDir)) {
                return find_up_1.default.stop;
            }
        }, { cwd });
        return pkgJsonPath ? path.dirname(pkgJsonPath) : rootDir;
    }
    catch {
        return rootDir;
    }
}
function getContentDocumentSelectorFromConfigFile(configPath, tailwindVersion, rootDir, actualConfig) {
    let config = actualConfig ?? require(configPath);
    let contentConfig = config.content?.files ?? config.content;
    let content = Array.isArray(contentConfig) ? contentConfig : [];
    let relativeEnabled = semver.gte(tailwindVersion, '3.2.0')
        ? config.future?.relativeContentPathsByDefault || config.content?.relative
        : false;
    let contentBase;
    if (relativeEnabled) {
        contentBase = path.dirname(configPath);
    }
    else {
        contentBase = getPackageRoot(path.dirname(configPath), rootDir);
    }
    return content
        .filter((item) => typeof item === 'string')
        .map((item) => item.startsWith('!')
        ? `!${path.resolve(contentBase, item.slice(1))}`
        : path.resolve(contentBase, item))
        .map((item) => ({
        pattern: (0, normalize_path_1.default)(item),
        priority: DocumentSelectorPriority.CONTENT_FILE,
    }));
}
class TW {
    constructor(connection) {
        this.connection = connection;
        this.lspHandlersAdded = false;
        this.disposables = [];
        this.watchPatterns = () => { };
        this.watched = [];
        this.documentService = new DocumentService(this.connection);
        this.workspaces = new Map();
        this.projects = new Map();
        this.projectCounter = 0;
    }
    async init() {
        if (!this.initPromise) {
            this.initPromise = this._init();
        }
        await this.initPromise;
    }
    async _init() {
        clearRequireCache();
        let base;
        if (this.initializeParams.rootUri) {
            base = vscode_uri_1.URI.parse(this.initializeParams.rootUri).fsPath;
        }
        else if (this.initializeParams.rootPath) {
            base = (0, uri_1.normalizeFileNameToFsPath)(this.initializeParams.rootPath);
        }
        if (!base) {
            console.error('No workspace folders found, not initializing.');
            return;
        }
        base = (0, normalize_path_1.default)(base);
        let workspaceFolders = [];
        let globalSettings = await getConfiguration();
        let ignore = globalSettings.tailwindCSS.files.exclude;
        let configFileOrFiles = globalSettings.tailwindCSS.experimental.configFile;
        let cssFileConfigMap = new Map();
        let configTailwindVersionMap = new Map();
        // base directory to resolve relative `experimental.configFile` paths against
        let userDefinedConfigBase = this.initializeParams.initializationOptions?.workspaceFile
            ? path.dirname(this.initializeParams.initializationOptions.workspaceFile)
            : base;
        if (configFileOrFiles) {
            if (typeof configFileOrFiles !== 'string' &&
                (!isObject(configFileOrFiles) ||
                    !Object.entries(configFileOrFiles).every(([key, value]) => {
                        if (typeof key !== 'string')
                            return false;
                        if (Array.isArray(value)) {
                            return value.every((item) => typeof item === 'string');
                        }
                        return typeof value === 'string';
                    }))) {
                console.error('Invalid `experimental.configFile` configuration, not initializing.');
                return;
            }
            let configFiles = typeof configFileOrFiles === 'string'
                ? { [configFileOrFiles]: path.resolve(base, '**') }
                : configFileOrFiles;
            workspaceFolders = Object.entries(configFiles).map(([relativeConfigPath, relativeDocumentSelectorOrSelectors]) => {
                return {
                    folder: base,
                    configPath: (0, normalize_path_1.default)(path.resolve(userDefinedConfigBase, relativeConfigPath)),
                    documentSelector: [].concat(relativeDocumentSelectorOrSelectors).map((selector) => ({
                        priority: DocumentSelectorPriority.USER_CONFIGURED,
                        pattern: (0, normalize_path_1.default)(path.resolve(userDefinedConfigBase, selector)),
                    })),
                    isUserConfigured: true,
                };
            });
        }
        else {
            let projects = {};
            let files = await (0, fast_glob_1.default)([`**/${constants_1.CONFIG_GLOB}`, `**/${constants_1.CSS_GLOB}`], {
                cwd: base,
                ignore: (await getConfiguration()).tailwindCSS.files.exclude,
                onlyFiles: true,
                absolute: true,
                suppressErrors: true,
                dot: true,
                concurrency: Math.max(os.cpus().length, 1),
            });
            for (let filename of files) {
                let normalizedFilename = (0, normalize_path_1.default)(filename);
                let isCssFile = (0, minimatch_1.default)(normalizedFilename, `**/${constants_1.CSS_GLOB}`, { dot: true });
                let configPath = isCssFile ? await getConfigFileFromCssFile(filename) : filename;
                if (!configPath) {
                    continue;
                }
                let twVersion = require('tailwindcss/package.json').version;
                let isDefaultVersion = true;
                try {
                    let v = require((0, resolveFrom_1.default)(path.dirname(configPath), 'tailwindcss/package.json')).version;
                    if (typeof v === 'string') {
                        twVersion = v;
                        isDefaultVersion = false;
                    }
                }
                catch { }
                if (isCssFile && (!semver.gte(twVersion, '3.2.0') || isDefaultVersion)) {
                    continue;
                }
                if ((configPath.endsWith('.ts') || configPath.endsWith('.mjs')) &&
                    !semver.gte(twVersion, '3.3.0')) {
                    continue;
                }
                configTailwindVersionMap.set(configPath, twVersion);
                let contentSelector = [];
                try {
                    contentSelector = getContentDocumentSelectorFromConfigFile(configPath, twVersion, base);
                }
                catch { }
                let documentSelector = [
                    {
                        pattern: (0, normalize_path_1.default)(filename),
                        priority: isCssFile
                            ? DocumentSelectorPriority.CSS_FILE
                            : DocumentSelectorPriority.CONFIG_FILE,
                    },
                    ...(isCssFile
                        ? [
                            {
                                pattern: (0, normalize_path_1.default)(configPath),
                                priority: DocumentSelectorPriority.CONFIG_FILE,
                            },
                        ]
                        : []),
                    ...contentSelector,
                    {
                        pattern: (0, normalize_path_1.default)(path.join(path.dirname(filename), '**')),
                        priority: isCssFile
                            ? DocumentSelectorPriority.CSS_DIRECTORY
                            : DocumentSelectorPriority.CONFIG_DIRECTORY,
                    },
                    ...(isCssFile
                        ? [
                            {
                                pattern: (0, normalize_path_1.default)(path.join(path.dirname(configPath), '**')),
                                priority: DocumentSelectorPriority.CONFIG_DIRECTORY,
                            },
                        ]
                        : []),
                    {
                        pattern: (0, normalize_path_1.default)(path.join(getPackageRoot(path.dirname(configPath), base), '**')),
                        priority: DocumentSelectorPriority.PACKAGE_DIRECTORY,
                    },
                ];
                projects[configPath] = [...(projects[configPath] ?? []), ...documentSelector];
                if (isCssFile) {
                    cssFileConfigMap.set(normalizedFilename, configPath);
                }
            }
            let projectKeys = Object.keys(projects);
            let projectCount = projectKeys.length;
            if (projectCount > 0) {
                if (projectCount === 1) {
                    projects[projectKeys[0]].push({
                        pattern: (0, normalize_path_1.default)(path.join(base, '**')),
                        priority: DocumentSelectorPriority.ROOT_DIRECTORY,
                    });
                }
                workspaceFolders = Object.entries(projects).map(([configPath, documentSelector]) => {
                    return {
                        folder: base,
                        configPath,
                        isUserConfigured: false,
                        documentSelector: documentSelector
                            .sort((a, z) => a.priority - z.priority)
                            .filter(({ pattern }, index, documentSelectors) => documentSelectors.findIndex(({ pattern: p }) => p === pattern) === index),
                    };
                });
            }
        }
        console.log(`[Global] Creating projects: ${JSON.stringify(workspaceFolders)}`);
        const onDidChangeWatchedFiles = async (changes) => {
            let needsRestart = false;
            changeLoop: for (let change of changes) {
                let normalizedFilename = (0, normalize_path_1.default)(change.file);
                for (let ignorePattern of ignore) {
                    if ((0, minimatch_1.default)(normalizedFilename, ignorePattern, { dot: true })) {
                        continue changeLoop;
                    }
                }
                let isPackageFile = (0, minimatch_1.default)(normalizedFilename, `**/${constants_1.PACKAGE_LOCK_GLOB}`, { dot: true });
                if (isPackageFile) {
                    for (let [, project] of this.projects) {
                        let twVersion = require('tailwindcss/package.json').version;
                        try {
                            let v = require((0, resolveFrom_1.default)(path.dirname(project.projectConfig.configPath), 'tailwindcss/package.json')).version;
                            if (typeof v === 'string') {
                                twVersion = v;
                            }
                        }
                        catch { }
                        if (configTailwindVersionMap.get(project.projectConfig.configPath) !== twVersion) {
                            needsRestart = true;
                            break changeLoop;
                        }
                    }
                }
                let isCssFile = (0, minimatch_1.default)(normalizedFilename, `**/${constants_1.CSS_GLOB}`, {
                    dot: true,
                });
                if (isCssFile && change.type !== node_1.FileChangeType.Deleted) {
                    let configPath = await getConfigFileFromCssFile(change.file);
                    if (cssFileConfigMap.has(normalizedFilename) &&
                        cssFileConfigMap.get(normalizedFilename) !== configPath) {
                        needsRestart = true;
                        break;
                    }
                    else if (!cssFileConfigMap.has(normalizedFilename) && configPath) {
                        needsRestart = true;
                        break;
                    }
                }
                let isConfigFile = (0, minimatch_1.default)(normalizedFilename, `**/${constants_1.CONFIG_GLOB}`, {
                    dot: true,
                });
                if (isConfigFile && change.type === node_1.FileChangeType.Created) {
                    needsRestart = true;
                    break;
                }
                for (let [, project] of this.projects) {
                    if (change.type === node_1.FileChangeType.Deleted &&
                        changeAffectsFile(normalizedFilename, [project.projectConfig.configPath])) {
                        needsRestart = true;
                        break changeLoop;
                    }
                }
            }
            if (needsRestart) {
                this.restart();
                return;
            }
            for (let [, project] of this.projects) {
                project.onFileEvents(changes);
            }
        };
        if (this.initializeParams.capabilities.workspace?.didChangeWatchedFiles?.dynamicRegistration) {
            this.disposables.push(this.connection.onDidChangeWatchedFiles(async ({ changes }) => {
                let normalizedChanges = changes
                    .map(({ uri, type }) => ({
                    file: vscode_uri_1.URI.parse(uri).fsPath,
                    type,
                }))
                    .filter((change, changeIndex, changes) => changes.findIndex((c) => c.file === change.file && c.type === change.type) ===
                    changeIndex);
                await onDidChangeWatchedFiles(normalizedChanges);
            }));
            let disposable = await this.connection.client.register(node_1.DidChangeWatchedFilesNotification.type, {
                watchers: [
                    { globPattern: `**/${constants_1.CONFIG_GLOB}` },
                    { globPattern: `**/${constants_1.PACKAGE_LOCK_GLOB}` },
                    { globPattern: `**/${constants_1.CSS_GLOB}` },
                ],
            });
            this.disposables.push(disposable);
            this.watchPatterns = (patterns) => {
                let newPatterns = this.filterNewWatchPatterns(patterns);
                if (newPatterns.length) {
                    console.log(`[Global] Adding watch patterns: ${newPatterns.join(', ')}`);
                    this.connection.client
                        .register(node_1.DidChangeWatchedFilesNotification.type, {
                        watchers: newPatterns.map((pattern) => ({ globPattern: pattern })),
                    })
                        .then((disposable) => {
                        this.disposables.push(disposable);
                    });
                }
            };
        }
        else if (parcel.getBinding()) {
            let typeMap = {
                create: node_1.FileChangeType.Created,
                update: node_1.FileChangeType.Changed,
                delete: node_1.FileChangeType.Deleted,
            };
            let subscription = await parcel.subscribe(base, (err, events) => {
                onDidChangeWatchedFiles(events.map((event) => ({ file: event.path, type: typeMap[event.type] })));
            }, {
                ignore: ignore.map((ignorePattern) => path.resolve(base, ignorePattern.replace(/^[*/]+/, '').replace(/[*/]+$/, ''))),
            });
            this.disposables.push({
                dispose() {
                    subscription.unsubscribe();
                },
            });
        }
        else {
            let watch = require('chokidar').watch;
            let chokidarWatcher = watch([`**/${constants_1.CONFIG_GLOB}`, `**/${constants_1.PACKAGE_LOCK_GLOB}`, `**/${constants_1.CSS_GLOB}`], {
                cwd: base,
                ignorePermissionErrors: true,
                ignoreInitial: true,
                ignored: ignore,
                awaitWriteFinish: {
                    stabilityThreshold: 100,
                    pollInterval: 20,
                },
            });
            await new Promise((resolve) => {
                chokidarWatcher.on('ready', () => resolve());
            });
            chokidarWatcher
                .on('add', (file) => onDidChangeWatchedFiles([
                { file: path.resolve(base, file), type: node_1.FileChangeType.Created },
            ]))
                .on('change', (file) => onDidChangeWatchedFiles([
                { file: path.resolve(base, file), type: node_1.FileChangeType.Changed },
            ]))
                .on('unlink', (file) => onDidChangeWatchedFiles([
                { file: path.resolve(base, file), type: node_1.FileChangeType.Deleted },
            ]));
            this.disposables.push({
                dispose() {
                    chokidarWatcher.close();
                },
            });
            this.watchPatterns = (patterns) => {
                let newPatterns = this.filterNewWatchPatterns(patterns);
                if (newPatterns.length) {
                    console.log(`[Global] Adding watch patterns: ${newPatterns.join(', ')}`);
                    chokidarWatcher.add(newPatterns);
                }
            };
        }
        await Promise.all(workspaceFolders.map((projectConfig) => this.addProject(projectConfig, this.initializeParams, this.watchPatterns, configTailwindVersionMap.get(projectConfig.configPath))));
        // init projects for documents that are _already_ open
        for (let document of this.documentService.getAllDocuments()) {
            let project = this.getProject(document);
            if (project && !project.enabled()) {
                project.enable();
                await project.tryInit();
            }
        }
        this.setupLSPHandlers();
        this.disposables.push(this.connection.onDidChangeConfiguration(async ({ settings }) => {
            let previousExclude = globalSettings.tailwindCSS.files.exclude;
            documentSettingsCache.clear();
            globalSettings = await getConfiguration();
            if (!(0, array_1.equal)(previousExclude, globalSettings.tailwindCSS.files.exclude)) {
                this.restart();
                return;
            }
            for (let [, project] of this.projects) {
                project.onUpdateSettings(settings);
            }
        }));
        this.disposables.push(this.connection.onShutdown(() => {
            this.dispose();
        }));
        this.disposables.push(this.documentService.onDidChangeContent((change) => {
            this.getProject(change.document)?.provideDiagnostics(change.document);
        }));
        this.disposables.push(this.documentService.onDidOpen((event) => {
            let project = this.getProject(event.document);
            if (project && !project.enabled()) {
                project.enable();
                project.tryInit();
            }
        }));
    }
    filterNewWatchPatterns(patterns) {
        let newWatchPatterns = patterns.filter((pattern) => !this.watched.includes(pattern));
        this.watched.push(...newWatchPatterns);
        return newWatchPatterns;
    }
    async addProject(projectConfig, params, watchPatterns, tailwindVersion) {
        let key = String(this.projectCounter++);
        const project = await createProjectService(key, projectConfig, this.connection, params, this.documentService, () => this.updateCapabilities(), () => {
            for (let document of this.documentService.getAllDocuments()) {
                let project = this.getProject(document);
                if (project && !project.enabled()) {
                    project.enable();
                    project.tryInit();
                    break;
                }
            }
        }, () => this.refreshDiagnostics(), (patterns) => watchPatterns(patterns), tailwindVersion);
        this.projects.set(key, project);
    }
    refreshDiagnostics() {
        for (let doc of this.documentService.getAllDocuments()) {
            let project = this.getProject(doc);
            if (project) {
                project.provideDiagnosticsForce(doc);
            }
            else {
                this.connection.sendDiagnostics({ uri: doc.uri, diagnostics: [] });
            }
        }
    }
    setupLSPHandlers() {
        if (this.lspHandlersAdded) {
            return;
        }
        this.lspHandlersAdded = true;
        this.connection.onHover(this.onHover.bind(this));
        this.connection.onCompletion(this.onCompletion.bind(this));
        this.connection.onCompletionResolve(this.onCompletionResolve.bind(this));
        this.connection.onDocumentColor(this.onDocumentColor.bind(this));
        this.connection.onColorPresentation(this.onColorPresentation.bind(this));
        this.connection.onCodeAction(this.onCodeAction.bind(this));
        this.connection.onDocumentLinks(this.onDocumentLinks.bind(this));
        this.connection.onRequest(this.onRequest.bind(this));
    }
    onRequest(method, params) {
        if (method === '@/tailwindCSS/sortSelection') {
            let project = this.getProject({ uri: params.uri });
            if (!project) {
                return { error: 'no-project' };
            }
            try {
                return { classLists: project.sortClassLists(params.classLists) };
            }
            catch {
                return { error: 'unknown' };
            }
        }
        if (method === '@/tailwindCSS/getProject') {
            let project = this.getProject({ uri: params.uri });
            if (!project || !project.enabled() || !project.state?.enabled) {
                return null;
            }
            return {
                version: project.state.version,
            };
        }
    }
    updateCapabilities() {
        if (!supportsDynamicRegistration(this.initializeParams)) {
            return;
        }
        if (this.registrations) {
            this.registrations.then((r) => r.dispose());
        }
        let projects = Array.from(this.projects.values());
        let capabilities = node_1.BulkRegistration.create();
        capabilities.add(node_1.HoverRequest.type, { documentSelector: null });
        capabilities.add(node_1.DocumentColorRequest.type, { documentSelector: null });
        capabilities.add(node_1.CodeActionRequest.type, { documentSelector: null });
        capabilities.add(node_1.DocumentLinkRequest.type, { documentSelector: null });
        capabilities.add(node_1.CompletionRequest.type, {
            documentSelector: null,
            resolveProvider: true,
            triggerCharacters: [
                ...TRIGGER_CHARACTERS,
                ...projects
                    .map((project) => project.state.separator)
                    .filter((sep) => typeof sep === 'string')
                    .map((sep) => sep.slice(-1)),
            ].filter(Boolean),
        });
        this.registrations = this.connection.client.register(capabilities);
    }
    getProject(document) {
        let fallbackProject;
        let matchedProject;
        let matchedPriority = Infinity;
        for (let [, project] of this.projects) {
            if (project.projectConfig.configPath) {
                let documentSelector = project
                    .documentSelector()
                    .concat()
                    // move all the negated patterns to the front
                    .sort((a, z) => {
                    if (a.pattern.startsWith('!') && !z.pattern.startsWith('!')) {
                        return -1;
                    }
                    if (!a.pattern.startsWith('!') && z.pattern.startsWith('!')) {
                        return 1;
                    }
                    return 0;
                });
                for (let selector of documentSelector) {
                    let fsPath = vscode_uri_1.URI.parse(document.uri).fsPath;
                    let pattern = selector.pattern.replace(/[\[\]{}]/g, (m) => `\\${m}`);
                    if (pattern.startsWith('!') && (0, minimatch_1.default)(fsPath, pattern.slice(1), { dot: true })) {
                        break;
                    }
                    if ((0, minimatch_1.default)(fsPath, pattern, { dot: true }) && selector.priority < matchedPriority) {
                        matchedProject = project;
                        matchedPriority = selector.priority;
                    }
                }
            }
            else {
                if (!fallbackProject) {
                    fallbackProject = project;
                }
            }
        }
        if (matchedProject) {
            return matchedProject;
        }
        return fallbackProject;
    }
    async onDocumentColor(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onDocumentColor(params) ?? [];
    }
    async onColorPresentation(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onColorPresentation(params) ?? [];
    }
    async onHover(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onHover(params) ?? null;
    }
    async onCompletion(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onCompletion(params) ?? null;
    }
    async onCompletionResolve(item) {
        await this.init();
        return this.projects.get(item.data?._projectKey)?.onCompletionResolve(item) ?? null;
    }
    async onCodeAction(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onCodeAction(params) ?? null;
    }
    async onDocumentLinks(params) {
        await this.init();
        return this.getProject(params.textDocument)?.onDocumentLinks(params) ?? null;
    }
    listen() {
        this.connection.listen();
    }
    dispose() {
        connection.sendNotification('@/tailwindCSS/projectsDestroyed');
        for (let [, project] of this.projects) {
            project.dispose();
        }
        this.projects = new Map();
        this.refreshDiagnostics();
        if (this.registrations) {
            this.registrations.then((r) => r.dispose());
            this.registrations = undefined;
        }
        this.disposables.forEach((d) => d.dispose());
        this.disposables.length = 0;
        this.watched.length = 0;
    }
    restart() {
        console.log('----------\nRESTARTING\n----------');
        this.dispose();
        this.initPromise = undefined;
        this.init();
    }
}
class DocumentService {
    constructor(conn) {
        this.documents = new node_1.TextDocuments(vscode_languageserver_textdocument_1.TextDocument);
        this.documents.listen(conn);
    }
    getDocument(uri) {
        return this.documents.get(uri);
    }
    getAllDocuments() {
        return this.documents.all();
    }
    get onDidChangeContent() {
        return this.documents.onDidChangeContent;
    }
    get onDidClose() {
        return this.documents.onDidClose;
    }
    get onDidOpen() {
        return this.documents.onDidOpen;
    }
}
function supportsDynamicRegistration(params) {
    return (params.capabilities.textDocument.hover?.dynamicRegistration &&
        params.capabilities.textDocument.colorProvider?.dynamicRegistration &&
        params.capabilities.textDocument.codeAction?.dynamicRegistration &&
        params.capabilities.textDocument.completion?.dynamicRegistration &&
        params.capabilities.textDocument.documentLink?.dynamicRegistration);
}
const tw = new TW(connection);
connection.onInitialize(async (params) => {
    tw.initializeParams = params;
    if (supportsDynamicRegistration(params)) {
        return {
            capabilities: {
                textDocumentSync: node_1.TextDocumentSyncKind.Full,
            },
        };
    }
    tw.setupLSPHandlers();
    return {
        capabilities: {
            textDocumentSync: node_1.TextDocumentSyncKind.Full,
            hoverProvider: true,
            colorProvider: true,
            codeActionProvider: true,
            documentLinkProvider: {},
            completionProvider: {
                resolveProvider: true,
                triggerCharacters: [...TRIGGER_CHARACTERS, ':'],
            },
        },
    };
});
connection.onInitialized(async () => {
    await tw.init();
});
tw.listen();
//# sourceMappingURL=server.js.map