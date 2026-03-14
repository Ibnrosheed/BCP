"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getComputedClassAttributeLexer = exports.getClassAttributeLexer = void 0;
const moo_1 = require("moo");
const lazy_1 = require("./lazy");
const classAttributeStates = () => ({
    doubleClassList: {
        arb: { match: new RegExp('(?<!\\\\)\\['), push: 'arbitrary' },
        lbrace: { match: new RegExp('(?<!\\\\)\\{'), push: 'interpBrace' },
        rbrace: { match: new RegExp('(?<!\\\\)\\}'), pop: 1 },
        end: { match: new RegExp('(?<!\\\\)"'), pop: 1 },
        classlist: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    singleClassList: {
        lbrace: { match: new RegExp('(?<!\\\\)\\{'), push: 'interpBrace' },
        rbrace: { match: new RegExp('(?<!\\\\)\\}'), pop: 1 },
        end: { match: new RegExp("(?<!\\\\)'"), pop: 1 },
        classlist: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    tickClassList: {
        lbrace: { match: new RegExp('(?<=(?<!\\\\)\\$)\\{'), push: 'interpBrace' },
        rbrace: { match: new RegExp('(?<!\\\\)\\}'), pop: 1 },
        end: { match: new RegExp('(?<!\\\\)`'), pop: 1 },
        classlist: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    interpBrace: {
        startSingle: { match: new RegExp("(?<!\\\\)'"), push: 'singleClassList' },
        startDouble: { match: new RegExp('(?<!\\\\)"'), push: 'doubleClassList' },
        startTick: { match: new RegExp('(?<!\\\\)`'), push: 'tickClassList' },
        lbrace: { match: new RegExp('(?<!\\\\)\\{'), push: 'interpBrace' },
        rbrace: { match: new RegExp('(?<!\\\\)\\}'), pop: 1 },
        text: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    interpSingle: {
        startDouble: { match: new RegExp('(?<!\\\\)"'), push: 'doubleClassList' },
        startTick: { match: new RegExp('(?<!\\\\)`'), push: 'tickClassList' },
        single: { match: new RegExp("(?<!\\\\)'"), pop: 1 },
        text: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    interpDouble: {
        startSingle: { match: new RegExp("(?<!\\\\)'"), push: 'singleClassList' },
        startTick: { match: new RegExp('(?<!\\\\)`'), push: 'tickClassList' },
        double: { match: new RegExp('(?<!\\\\)"'), pop: 1 },
        text: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
    arbitrary: {
        arb: { match: new RegExp('(?<!\\\\)\\]'), pop: 1 },
        space: { match: /\s/, pop: 1, lineBreaks: true },
        arb2: { match: new RegExp('[\\s\\S]'), lineBreaks: true },
    },
});
const simpleClassAttributeStates = {
    main: {
        start: { match: '"', push: 'doubleClassList' },
    },
    doubleClassList: {
        end: { match: '"', pop: 1 },
        classlist: { match: /[\s\S]/, lineBreaks: true },
    },
};
exports.getClassAttributeLexer = (0, lazy_1.lazy)(() => {
    let supportsNegativeLookbehind = true;
    try {
        new RegExp('(?<!)');
    }
    catch (_) {
        supportsNegativeLookbehind = false;
    }
    if (supportsNegativeLookbehind) {
        return moo_1.default.states({
            main: {
                start1: { match: '"', push: 'doubleClassList' },
                start2: { match: "'", push: 'singleClassList' },
                start3: { match: '{', push: 'interpBrace' },
            },
            ...classAttributeStates(),
        });
    }
    return moo_1.default.states(simpleClassAttributeStates);
});
exports.getComputedClassAttributeLexer = (0, lazy_1.lazy)(() => {
    let supportsNegativeLookbehind = true;
    try {
        new RegExp('(?<!)');
    }
    catch (_) {
        supportsNegativeLookbehind = false;
    }
    if (supportsNegativeLookbehind) {
        return moo_1.default.states({
            main: {
                lbrace: { match: '{', push: 'interpBrace' },
                single: { match: "'", push: 'interpSingle' },
                double: { match: '"', push: 'interpDouble' },
            },
            ...classAttributeStates(),
        });
    }
    return moo_1.default.states(simpleClassAttributeStates);
});
//# sourceMappingURL=lexers.js.map