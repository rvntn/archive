// ==UserScript==
// @name         magicquillv2
// @namespace    http://tampermonkey.net/
// @version      2026-06-29
// @description  try to take over the world!
// @author       You
// @match        https://ai4editing-magicquillv2.hf.space/*
// @icon         https://attic.sh/lckxkskyhtmhxjs5fwn7ma9l7gb9
// @grant        GM_addElement
// @grant        GM_setValue
// @grant        GM_getValue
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
    console.log('running')
    try {
        console.log('running try')

        let inter = setInterval(() => {
            // Lakukan pengecekan, jika tombol template belum ada di parent textarea, buat ulang
            if (elm.parentElement && elm.parentElement.querySelector('.mq-templatebutton') === null) {
                let container = elm.parentElement; // Tetap menggunakan lokasi element asal (elm.parentElement)
                let templates = GM_getValue('mq_templates', []);

                // 1. Render semua tombol template yang tersimpan
                templates.forEach((template, index) => {
                    let button = GM_addElement(container, 'button', {
                        class: 'mq-templatebutton',
                        style: style + ' display: inline-flex; align-items: center; gap: 8px;',
                    });

                    // Elemen penampung nama template
                    GM_addElement(button, 'span', {
                        textContent: template.name,
                        style: 'cursor: pointer;'
                    });

                    // Tombol 'x' untuk menghapus template
                    let deleteIcon = GM_addElement(button, 'span', {
                        textContent: '×',
                        style: 'font-weight: bold; margin-left: 4px; cursor: pointer; opacity: 0.7; font-size: 1.2em; display: inline-block; padding: 0 2px;'
                    });

                    deleteIcon.onmouseover = () => { deleteIcon.style.opacity = '1'; };
                    deleteIcon.onmouseout = () => { deleteIcon.style.opacity = '0.7'; };

                    // Aksi saat tombol utama diklik (mengisi textarea jika kosong)
                    button.onclick = (e) => {
                        if (e.target === deleteIcon) return;

                        if (elm.value == "") {
                            elm.setAttribute('value', template.value);
                            elm.value = template.value;
                            // Memicu event agar framework website mendeteksi perubahan input
                            elm.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                    };

                    // Aksi saat tombol 'x' diklik
                    deleteIcon.onclick = (e) => {
                        e.stopPropagation();
                        if (confirm(`Hapus template "${template.name}"?`)) {
                            let currentTemplates = GM_getValue('mq_templates', []);
                            currentTemplates.splice(index, 1);
                            GM_setValue('mq_templates', currentTemplates);

                            clearCurrentElements(container);
                        }
                    };
                });

                // 2. Render tombol untuk menyimpan template baru dari inputan textarea
                let saveContainer = GM_addElement(container, 'div', {
                    class: 'mq-templatebutton-container',
                    style: 'display: flex; gap: 8px; margin-top: 10px;'
                });

                let saveButton = GM_addElement(saveContainer, 'button', {
                    class: 'mq-templatebutton',
                    textContent: 'Save Template',
                    style: style + ' margin-top: 0; background: #e0e0e0; color: #000;',
                });

                saveButton.onclick = () => {
                    let currentValue = elm.value.trim();
                    if (currentValue) {
                        let templateName = prompt("Masukkan nama untuk template ini:");

                        if (templateName === null) return;
                        templateName = templateName.trim();

                        if (!templateName) {
                            alert('Nama template tidak boleh kosong!');
                            return;
                        }

                        let currentTemplates = GM_getValue('mq_templates', []);
                        let isExist = currentTemplates.some(t => t.name.toLowerCase() === templateName.toLowerCase());

                        if (!isExist) {
                            currentTemplates.push({
                                name: templateName,
                                value: currentValue
                            });
                            GM_setValue('mq_templates', currentTemplates);

                            clearCurrentElements(container);
                        } else {
                            alert('Nama template tersebut sudah digunakan!');
                        }
                    } else {
                        alert('Textarea kosong. Isi teks terlebih dahulu sebelum menyimpan.');
                    }
                };
            }
        }, 5000);

        // Fungsi pembantu membersihkan elemen tombol lama di dalam container terkait
        function clearCurrentElements(container) {
            container.querySelectorAll('.mq-templatebutton').forEach(btn => btn.remove());
            let existingContainer = container.querySelector('.mq-templatebutton-container');
            if (existingContainer) existingContainer.remove();
        }

    } catch (error) {
        console.log(error)
    }
})

// Menggunakan penamaan style dasar yang netral dan rapi agar fleksibel di platform Gradio/Hugging Face
let style = `
    display: inline-block;
    position: relative;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #f5f5f5;
    padding: 6px 12px;
    color: #333;
    font-weight: 500;
    font-size: 14px;
    margin-top: 10px;
    cursor: pointer;
`