"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSemicolonlessCssLanguage = exports.languages = exports.specialLanguages = exports.jsLanguages = exports.cssLanguages = exports.htmlLanguages = void 0;
exports.htmlLanguages = [
    'aspnetcorerazor',
    'astro',
    'astro-markdown',
    'blade',
    'django-html',
    'edge',
    'ejs',
    'erb',
    'gohtml',
    'GoHTML',
    'gohtmltmpl',
    'haml',
    'handlebars',
    'hbs',
    'html',
    'HTML (Eex)',
    'HTML (EEx)',
    'html-eex',
    'htmldjango',
    'jade',
    'leaf',
    'liquid',
    'markdown',
    'mdx',
    'mustache',
    'njk',
    'nunjucks',
    'phoenix-heex',
    'php',
    'razor',
    'slim',
    'surface',
    'twig',
];
exports.cssLanguages = [
    'css',
    'less',
    'postcss',
    'sass',
    'scss',
    'stylus',
    'sugarss',
    'tailwindcss',
];
exports.jsLanguages = [
    'javascript',
    'javascriptreact',
    'reason',
    'rescript',
    'typescript',
    'typescriptreact',
];
exports.specialLanguages = ['vue', 'svelte'];
exports.languages = [...exports.cssLanguages, ...exports.htmlLanguages, ...exports.jsLanguages, ...exports.specialLanguages];
const semicolonlessLanguages = ['sass', 'sugarss', 'stylus'];
function isSemicolonlessCssLanguage(languageId, userLanguages = {}) {
    return (semicolonlessLanguages.includes(languageId) ||
        semicolonlessLanguages.includes(userLanguages[languageId]));
}
exports.isSemicolonlessCssLanguage = isSemicolonlessCssLanguage;
//# sourceMappingURL=languages.js.map