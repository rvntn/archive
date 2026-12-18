// ==UserScript==
// @name        galleryepic devtools allow
// @namespace   Violentmonkey Scripts
// @icon        data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAFB0lEQVRYR8WXZ4xVVRSFP+y9RoMFWzAWYqEYrFhii4KxG0GNjRZLRI3lh4qixm6ssSsauyb2il1jVyygRgQFu9hREUHJh+vc3Hm8GWbmDyt5effed+456+y99trndWE+o0sn118IWA5YIvezgJ+Av3LfbnSEwMLAesDmwI5AD2DZzDED+BR4CngR+BCYXr3ZBtpDwDGbAYcA+wEr5ZkL/J7dLwUsmee/AA8DNwAvA/9WMzXBvAisAAwDjgJWBX4GnswuPwG+DoEVE52+wJ7AKsAPwJX5mJ6maIvAhsCFwC7An8A9wHXAe8Df1aiWUBsbAEcCBwPLJBrHA5OqUTU0I2AodwDOBjZOPkdmInPdHkhkZ+CCaOV54HTg9cY56gQWAbYBhgD9gcWBx4ATgY+rUR1DL+CqCFdt3A+MBl4D/nFAIeCuRwGHR9lfRURXA99nTGfRHdgfODTX6uhW4DRgWiGwQEJ0BvANcBDwHPBffm+E49tUdwNcZ/1sakvg8uhiVj0FawEPABsBwyO4AscVMisDA4E7ge8iVkN8V8TaGrYAHsr1bsCbXtQJiKOBK4C3on7Lp2s8wIh8kco4MCm7DLge2As4F7gY2CrzakqWaMFxwKXAo8A+pZIaCaiBGyMWd6lij8lC6mJiFlgwqXIR87sY8AfwBtAbmBn/uK+a+X+PeDyb2hWY4MNGAurgzCyqgSyftPSL6y0NjAeeTa278FTg9kTF9PyWce8AA0JUWGW3AfsCewMP+rBOQK/XbCxBGT6TSX1J1zs1abkXeBu4OaE09JI2Elq2E5+X67KRgmMTzfOBU3xQJ2CuzfNqMSJ14M5MhYo1f6pfMfqxxn3uRF/mN2F1jAAuAe4GBtW04OaM6JhY9vQ6ASc0tHr4tsCPyfEmudeCDa2YlgW1Wg1GQnrJosmxdvxCfts++hFWjM9dYzs9pk7ARZ4GXgF2z04kYP1auy6myn1HdzRCBWuntrslvEbypUTV1q0FC6NrIzPdinlKnYDerfUadl1Lgdn5CgH1cFbGmnP7Q4HGpcUaFWtdO3cue4k178aEXVICzi2ByXUCdi8t0iakTWqbTuLOt84uLVHfsQIkV2Ca7gDWCDG9wej1AfbIPMI5jIzRdc4WBE4ALopyrwGujS8opMHJuzn0nY8aTMZn6+Zc8G5Kzl3rCXUClrNe8FmEPrVOwNI5GRgKvJoWqqB0OVtyR2DUmhGwatSR5W51zKwTMGyG1vy5sC6mv5sanU04vrUGVUczAub8FmCdaEx/qXxAazWHmslhKTmNyIWPyGHEE7C/jUt0hMcw8+mBVChYtWO/fyQasPa/jb5sdL6rt8xxyELAnOlgOqChMe82JbviFOAcYHXgJODzaMLO53nBb++FUewZ91P9noZsXl5vGvLuvirhQsDTj+LQC4yCdqugtE0JeXpxrEctMTnRMZxiTmuN/Qo7nalyY/5X0KTsIerLk3KFQsABT6TeDwDGJly2YXNYbLazsDEZTbtlCxQCnuutWw8NDvIIrmmoDXfjOcBO578h4bHK/wWOEe7SMvU/g7CNqw0Nx3lVv+GfC4WAqnWgPdsXfw1rBfN+crZTSkjYbGxA+oUnKTWi3WrHa0YbbuaDuGbpBXOhELDJeAQz15aM7Vdlu6sCo6E+hCKVqI1God0UMZZ7y9eG5CY8qLSKQsAcexr20FFqvhnK+OIF3vuRTLP7eaJMON8wG/OiPjCh1GvNAAAAAElFTkSuQmCC
// @version     1.0.0
//
// @match       https://galleryepic.com/en*
// @grant       none
//
// @run-at      document-start
// @author      -
// @description
// ==/UserScript==

(function () {
    'use strict';

    const TARGET_ID = 74698; // ID module disable-devtool di 18zzsc_fu7xrb.js
    const noop = () => ({ success: false, reason: 'disabled' });
    noop.isRunning = false;
    noop.isSuspend = true;

    const patchPush = (arr) => {
        const origPush = arr.push.bind(arr);
        arr.push = function (chunk) {
            if (Array.isArray(chunk)) {
                const idx = chunk.indexOf(TARGET_ID);
                if (idx !== -1 && typeof chunk[idx + 1] === 'function') {
                    // Ganti isi module 74698 dengan stub kosong
                    chunk[idx + 1] = (e, t) => { t.exports = noop; };
                }
            }
            return origPush(chunk);
        };
    };

    // Jika TURBOPACK sudah ada saat script jalan
    if (Array.isArray(globalThis.TURBOPACK)) {
        patchPush(globalThis.TURBOPACK);
    } else {
        // Intercept saat Next.js pertama kali membuat globalThis.TURBOPACK
        let _tp = [];
        patchPush(_tp);
        Object.defineProperty(globalThis, 'TURBOPACK', {
            configurable: true,
            get: () => _tp,
            set: (val) => {
                if (Array.isArray(val)) patchPush(val);
                _tp = val;
            }
        });
    }
})();