"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SilentError = exports.showError = exports.formatError = void 0;
function toString(err, includeStack = true) {
    if (err instanceof Error) {
        let error = err;
        return `${error.message}${includeStack ? `\n${error.stack}` : ''}`;
    }
    else if (typeof err === 'string') {
        return err;
    }
    else {
        return err.toString();
    }
}
// https://github.com/vscode-langservers/vscode-json-languageserver/blob/master/src/utils/runner.ts
function formatError(message, err, includeStack = true) {
    if (err) {
        return `${message}: ${toString(err, includeStack)}`;
    }
    return message;
}
exports.formatError = formatError;
function showError(connection, err, message = 'Tailwind CSS') {
    console.error(formatError(message, err));
    // if (!(err instanceof SilentError)) {
    //   connection.sendNotification('@/tailwindCSS/error', {
    //     message: formatError(message, err, false),
    //   })
    // }
}
exports.showError = showError;
function SilentError(message) {
    this.name = 'SilentError';
    this.message = message;
    this.stack = new Error().stack;
}
exports.SilentError = SilentError;
SilentError.prototype = new Error();
//# sourceMappingURL=error.js.map