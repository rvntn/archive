// ==UserScript==
// @name         magicquill
// @namespace    http://tampermonkey.net/
// @version      1.3
// @description  try to take over the world!
// @author       You
// @match        https://ai4editing-magicquill.hf.space/*
// @match        https://projektr-magicquill.hf.space/*
// @match        https://huggingface.co/spaces/*
// @icon         https://attic.sh/lckxkskyhtmhxjs5fwn7ma9l7gb9
// @grant        GM_addStyle
// @grant        GM_addElement
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @run-at       document-end
// ==/UserScript==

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

// Inisialisasi template bawaan berdasarkan teks default dari skrip dasar Anda
if (!GM_getValue('mq_templates')) {
    GM_setValue('mq_templates', [
        {
            name: 'Naked Template',
            value: 'make her naked attractive pale skinned woman with comically extremely huge saggy round breast. detailed pale nipples. slim waist figure with big thighs.'
        }
    ]);
}

waitForElm('#prompt-input').then((elm) => {
    // Inject CSS bergaya floating UI / Modal
    GM_addStyle(`
        #mq-toggle { position: fixed; bottom: 20px; right: 20px; background: #da8e35; color: #fff; border: none; padding: 12px 20px; border-radius: 30px; font-weight: bold; cursor: pointer; z-index: 100000; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
        #mq-toggle:hover { background: #f3a344; }
        #mq-modal { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 90vw; max-width: 500px; background: #f4f4f4; border-radius: 8px; box-shadow: 0 5px 20px rgba(0,0,0,0.5); z-index: 100001; padding: 20px; box-sizing: border-box; font-family: sans-serif; }
        #mq-modal.active { display: block; }
        .mq-item { display: flex; align-items: center; background: #fff; padding: 10px; margin-bottom: 8px; border-radius: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.1); cursor: pointer; }
        .mq-item:hover { background: #eee; }
        .mq-title { flex-grow: 1; font-size: 13px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #333; }
        .mq-del { background: none; border: none; font-size: 20px; color: #999; cursor: pointer; padding: 0 5px; }
        .mq-del:hover { color: #ff4d4d; }
        #mq-save { width: 100%; margin-top: 15px; padding: 10px; background: #454545; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; }
        #mq-save:hover { background: #595959; }
        #prompt-input-box, #prompt-input-box #prompt-input {width: 100%;}
    `);

    // Struktur DOM HTML
    document.body.insertAdjacentHTML('beforeend', `
        <button id="mq-toggle">✨ Templates</button>
        <div id="mq-modal">
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid #ddd; padding-bottom:10px; margin-bottom:15px;">
                <h3 style="margin:0; color:#da8e35;">MagicQuill Templates</h3>
                <button id="mq-close" style="background:none; border:none; font-size:24px; cursor:pointer; color:#888;">&times;</button>
            </div>
            <div id="mq-list" style="max-height:60vh; overflow-y:auto;"></div>
            <button id="mq-save">💾 Save Current Prompt</button>
        </div>
    `);

    // Cek jika berjalan di dalam iframe
    if (window.self !== window.top) {
        try {
            let pDoc = window.parent[0].document;
            if (!pDoc.getElementById('mq-toggle-out')) {
                // Injeksi CSS & Tombol ke parent window
                pDoc.head.insertAdjacentHTML('beforeend', `<style>#mq-toggle-out { position: fixed; bottom: 20px; right: 20px; background: #da8e35; color: #fff; border: none; padding: 12px 20px; border-radius: 30px; font-weight: bold; cursor: pointer; z-index: 999999; box-shadow: 0 4px 6px rgba(0,0,0,0.3); } #mq-toggle-out:hover { background: #f3a344; }</style>`);
                pDoc.body.insertAdjacentHTML('beforeend', `<button id="mq-toggle-out">✨ Templates</button>`);

                // Teruskan event klik dari luar ke tombol asli di dalam iframe
                pDoc.getElementById('mq-toggle-out').onclick = () => document.getElementById('mq-toggle').click();
            }
        } catch(e) {
            // Abaikan error jika parent beda domain (CORS restriction)
            console.warn('MagicQuill: Terhalang CORS, tidak bisa membuat tombol di luar frame.');
        }
    }

    const modal = document.getElementById('mq-modal'),
          list = document.getElementById('mq-list');

    const toggleModal = () => {
        modal.classList.toggle('active');
        if(modal.classList.contains('active')) renderList();
    };

    // Event Listeners (Klik & Shortcut '\')
    document.getElementById('mq-toggle').onclick = toggleModal;
    document.getElementById('mq-close').onclick = toggleModal;
    document.addEventListener('keydown', e => {
        if (!['INPUT', 'TEXTAREA'].includes(e.target.tagName) && !e.target.isContentEditable && e.key === '\\') {
            e.preventDefault(); toggleModal();
        }
    });
    document.addEventListener('click', e => {
        if (modal.classList.contains('active') && !modal.contains(e.target) && e.target.id !== 'mq-toggle') {
            modal.classList.remove('active');
        }
    });

    // Fungsi Render Data
    function renderList() {
        let tpls = GM_getValue('mq_templates', []);
        list.innerHTML = tpls.length ? tpls.map((t, i) => `
            <div class="mq-item">
                <span class="mq-title" data-idx="${i}" title="${t.value}">${t.name}</span>
                <button class="mq-del" data-idx="${i}">&times;</button>
            </div>`).join('') : '<div style="text-align:center;color:#888;">Belum ada template.</div>';

        // Apply Template
        list.querySelectorAll('.mq-title').forEach(el => el.onclick = () => {
            elm.value = tpls[el.dataset.idx].value;
            elm.dispatchEvent(new Event('input', { bubbles: true }));
            toggleModal(); // Auto close setelah pakai
        });

        // Hapus Template
        list.querySelectorAll('.mq-del').forEach(el => el.onclick = e => {
            e.stopPropagation();
            if(confirm('Hapus template ini?')) {
                tpls.splice(el.dataset.idx, 1);
                GM_setValue('mq_templates', tpls);
                renderList();
            }
        });
    }

    // Fungsi Save Prompt
    document.getElementById('mq-save').onclick = () => {
        let val = elm.value.trim();
        if(!val) return alert('Textarea kosong!');

        let name = prompt("Nama template:");
        if(name && name.trim()) {
            let tpls = GM_getValue('mq_templates', []);
            if(tpls.some(t => t.name.toLowerCase() === name.trim().toLowerCase())) return alert('Nama sudah digunakan!');

            tpls.push({ name: name.trim(), value: val });
            GM_setValue('mq_templates', tpls);
            renderList();
        }
    };
}).catch(console.error);


    function downloadCanvas() {
        try {
            const timestamp = Date.now(); // e.g., 1712912400000
            const tsString = timestamp.toString();
            const canvas = document.querySelector('canvas');
            // Convert canvas to a data URL (defaults to PNG)
            const dataURL = canvas.toDataURL('image/png');

            // Create a temporary link element
            const link = document.createElement('a');
            link.download = `MQ-${tsString}.png`; // Set the filename
            link.href = dataURL;

            // Trigger the download and clean up
            link.click();
            link.remove();
        } catch (error) {
            alert(error)
        }

    }
    const shortkey = GM_registerMenuCommand("Download Canvas", function(event) {
        downloadCanvas()
    }, "d");