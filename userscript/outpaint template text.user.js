// ==UserScript==
// @name         outpaint template text
// @namespace    http://tampermonkey.net/
// @version      2025-08-25
// @description  try to take over the world!
// @author       You
// @match        https://fffiloni-diffusers-image-outpaint.hf.space/?*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=huggingface.co
// @grant        none
// ==/UserScript==

'use strict';

let template = `"naked attractive woman with comically extremely huge round breast", "pale skin"`
let width = 864
let height = 1536
let steps = 11
let overlap = 1
waitForElm('textarea').then((elm) => {
    setInterval(()=>{
        if(elm.value == '') useTemplate()
/*         if(document.querySelector('input[aria-label="number input for Target Width"]').value != '864') useTemplate()
        if(document.querySelector('#range_id_0').value != '864') useTemplate()
        if(document.querySelector('input[aria-label="number input for Target Height"]').value != '1536') useTemplate()
        if(document.querySelector('#range_id_1').value != '1536') useTemplate()
        if(document.querySelector('input[aria-label="number input for Steps"]').value != '11') useTemplate()
        if(document.querySelector('#range_id_2').value != '11') useTemplate()
        if(document.querySelector('input[aria-label="number input for Mask overlap (%)"]').value != '1') useTemplate()
        if(document.querySelector('#range_id_3').value != '1') useTemplate() */
    },1000)
})

function useTemplate() {
    console.log('loading js..')
    document.querySelector('textarea').value = template
    document.querySelector('label[for=range_id_0] span').textContent = width // width
    document.querySelector('label[for=range_id_1] span').textContent = height // height
    document.querySelector('label[for=range_id_2] span').textContent = steps //steps
    document.querySelector('label[for=range_id_3] span').textContent = overlap //overlap
    document.querySelector('#range_id_3').value = overlap //overlap
}

function waitForElm(selector) {
    return new Promise(resolve => {
        if (document.querySelector(selector)) {
            return resolve(document.querySelector(selector));
        }

        const observer = new MutationObserver(mutations => {
            if (document.querySelector(selector)) {
                observer.disconnect();
                resolve(document.querySelector(selector));
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    });
}
/* waitForElm('.css-fhd31y > .MuiBox-root > * > *').then((elm) => {
    GM_addElement(elm.parentElement, 'button', {
        textContent: 'Auto',
    });
}) */