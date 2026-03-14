"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flagEnabled = void 0;
const dlv_1 = require("dlv");
function flagEnabled(state, flag) {
    if (state.featureFlags.future.includes(flag)) {
        return (state.config.future === 'all' ||
            (0, dlv_1.default)(state.config, ['future', flag], false));
    }
    if (state.featureFlags.experimental.includes(flag)) {
        return (state.config.experimental === 'all' ||
            (0, dlv_1.default)(state.config, ['experimental', flag], false));
    }
    return false;
}
exports.flagEnabled = flagEnabled;
//# sourceMappingURL=flagEnabled.js.map