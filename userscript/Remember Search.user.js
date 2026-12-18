// ==UserScript==
// @name         Remember Search
// @namespace    http://tampermonkey.net/
// @version      2026-06-14
// @description  try to take over the world!
// @author       You
// @match        https://pimpbunny.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=pimpbunny.com
// @grant        GM_setValue
// ==/UserScript==

(function() {
    'use strict';
    let search = document.querySelector('input[placeholder="Search"]').value
    setInterval(()=>{
        search = document.querySelector('input[placeholder="Search"]').value
        if (search.length > 1) {
            GM_setValue("search", search);
        }
    },1000)
    GM_addValueChangeListener("search", function (key, oldValue, newValue, remote) {
        search = newValue
    });
})();