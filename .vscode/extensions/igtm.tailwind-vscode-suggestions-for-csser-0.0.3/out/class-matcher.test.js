"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const class_matcher_1 = require("./class-matcher");
test("HTML check", () => {
    // double quotes
    expect((0, class_matcher_1.matchClass)(` class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` class="`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class="align-items: center;"`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` classHOGE="align-items: center"`)).toBe(false);
    // single quotes
    expect((0, class_matcher_1.matchClass)(` class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` class='`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` class='align-items: center;'`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` classHOGE='align-items: center'`)).toBe(false);
    // abnormal patterns
    expect((0, class_matcher_1.matchClass)(`hogeclass="`)).toBe(false);
});
// <div className="">
test("React check", () => {
    // double quotes
    expect((0, class_matcher_1.matchClass)(` className=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` className="`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className="align-items: center;"`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` classHOGE="align-items: center"`)).toBe(false);
    // single quotes
    expect((0, class_matcher_1.matchClass)(` className=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` className='`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` className='align-items: center;'`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` classHOGE='align-items: center'`)).toBe(false);
});
// <div v-bind:class="{ active: isActive }"></div>
test("React check", () => {
    // double quotes
    expect((0, class_matcher_1.matchClass)(` :class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` :class="`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class="align-items: center;"`)).toBe(false);
    // single quotes
    expect((0, class_matcher_1.matchClass)(` :class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` :class='`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='a`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='align-`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='align-items: `)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='align-items: center`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='align-items: center;`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` :class='align-items: center;'`)).toBe(false);
    // double quotes
    expect((0, class_matcher_1.matchClass)(` v-bind:class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` v-bind:class="`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class="{`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class="{ active: isActive }`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class="{ active: isActive }"`)).toBe(false);
    // single quotes
    expect((0, class_matcher_1.matchClass)(` v-bind:class=`)).toBe(false);
    expect((0, class_matcher_1.matchClass)(` v-bind:class='`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class='{`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class='{ active: isActive }`)).toBe(true);
    expect((0, class_matcher_1.matchClass)(` v-bind:class='{ active: isActive }'`)).toBe(false);
});
// @apply ...
test("CSS check", () => {
    // double quotes
    expect((0, class_matcher_1.matchClassINCSSFile)(` @apply`)).toBe(false);
    expect((0, class_matcher_1.matchClassINCSSFile)(` @apply `)).toBe(true);
    expect((0, class_matcher_1.matchClassINCSSFile)(` @apply max-w-full`)).toBe(true);
    expect((0, class_matcher_1.matchClassINCSSFile)(` @apply max-w-full   items-`)).toBe(true);
});
//# sourceMappingURL=class-matcher.test.js.map