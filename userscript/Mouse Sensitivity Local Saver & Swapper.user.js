// ==UserScript==
// @name         Mouse Sensitivity Local Saver & Swapper
// @namespace    https://www.mouse-sensitivity.com/
// @version      1.0
// @description  Simpan, muat, dan tukar pengaturan kalkulator secara lokal via GM_setValue tanpa akun Premium
// @match        https://www.mouse-sensitivity.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function() {
    'use strict';

    const STORE_KEY = 'ms_local_profiles';
    const ACTIVE_KEY = 'ms_active_profile';

    // Default Preset (VALORANT)
    const DEFAULT_DATA = {
        "VALORANT (Default)": {
            g0: "560", // VALORANT
            ag0: "2347", // Hipfire
            sens1ag0: "0.641",
            sens2ag0: "",
            multi1ag0: "",
            multi2ag0: "",
            dpiag0: "800",
            hresag0: "1366",
            vresag0: "768",
            fovag0: "103",
            fovtypeag0: "hdeg169",
            aspectag0: "1",
            monag0: "",
            winspeedag0: "10",
            specop1ag0: "",
            specop2ag0: "",
            locationag0: "In-game"
        }
    };

    const FIELDS_0 = ['g0', 'ag0', 'sens1ag0', 'sens2ag0', 'multi1ag0', 'multi2ag0', 'dpiag0', 'hresag0', 'vresag0', 'fovag0', 'fovtypeag0', 'aspectag0', 'monag0', 'winspeedag0', 'specop1ag0', 'specop2ag0', 'locationag0'];

    const $ = id => document.getElementById(id);
    const setVal = (id, val) => {
        const el = $(id);
        if (!el || val === undefined || val === null) return;
        el.value = val;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.dispatchEvent(new Event('input', { bubbles: true }));
    };

    const notify = (msg, color = 'var(--green)') => {
        const el = $('calcmessage');
        if (el) {
            el.textContent = msg;
            el.style.color = color;
        }
    };

    // Menunggu <option> tersedia di dalam <select> (karena aim/location di-fetch via AJAX setelah ganti game)
    const waitOption = (id, val, timeout = 3000) => new Promise(resolve => {
        if (!val) return resolve();
        const el = $(id);
        if (!el) return resolve();
        const check = () => [...el.options].some(o => o.value === val);
        if (check()) return resolve();

        const obs = new MutationObserver(() => {
            if (check()) { obs.disconnect(); resolve(); }
        });
        obs.observe(el, { childList: true });
        setTimeout(() => { obs.disconnect(); resolve(); }, timeout);
    });

    function getProfiles() {
        let data = GM_getValue(STORE_KEY, null);
        if (!data || Object.keys(data).length === 0) {
            data = DEFAULT_DATA;
            GM_setValue(STORE_KEY, data);
        }
        return data;
    }

    function refreshDropdown(selectName = null) {
        const profiles = getProfiles();
        const entries = $('entries');
        if (!entries) return;

        entries.disabled = false;
        entries.innerHTML = '';
        const names = Object.keys(profiles);

        names.forEach(name => {
            const opt = document.createElement('option');
            opt.value = name;
            opt.textContent = name;
            entries.appendChild(opt);
        });

        const active = selectName || GM_getValue(ACTIVE_KEY, names[0]);
        if (names.includes(active)) entries.value = active;
        entries.dispatchEvent(new Event('change', { bubbles: true }));

        document.querySelectorAll('.entrycount').forEach(el => el.textContent = names.length);
    }

    function captureInput1() {
        const data = {};
        FIELDS_0.forEach(id => {
            const el = $(id);
            if (el) data[id] = el.value;
        });
        return data;
    }

    async function applyToInput1(data) {
        if (!data) return;
        // 1. Set Game terlebih dahulu agar memicu load AJAX Aim & Location
        setVal('g0', data.g0);

        // 2. Tunggu Aim & Location terisi lalu set nilainya
        await Promise.all([
            waitOption('ag0', data.ag0),
            waitOption('locationag0', data.locationag0)
        ]);
        setVal('ag0', data.ag0);
        setVal('locationag0', data.locationag0);

        // 3. Tunggu Special Options jika ada
        await Promise.all([
            waitOption('specop1ag0', data.specop1ag0),
            waitOption('specop2ag0', data.specop2ag0)
        ]);

        // 4. Set sisa field numerik & dropdown statis
        FIELDS_0.filter(id => !['g0', 'ag0', 'locationag0'].includes(id)).forEach(id => {
            setVal(id, data[id]);
        });
    }

    async function swapInput1To2() {
        const d = captureInput1();
        if (!d.g0) return;

        // Pindahkan Game 1 -> Game 2
        setVal('g1', d.g0);

        await Promise.all([
            waitOption('ag1', d.ag0),
            waitOption('locationag1', d.locationag0)
        ]);
        setVal('ag1', d.ag0);
        setVal('locationag1', d.locationag0);

        await Promise.all([
            waitOption('specop1ag1', d.specop1ag0),
            waitOption('specop2ag1', d.specop2ag0)
        ]);

        // Map seluruh field akhiran ag0 -> ag1 (dpiag0 -> dpiag1, hresag0 -> hresag1, dll)
        FIELDS_0.filter(id => !['g0', 'ag0', 'locationag0'].includes(id)).forEach(id0 => {
            const id1 = id0.replace(/0$/, '1');
            setVal(id1, d[id0]);
        });

        notify('Input 1 berhasil disalin/ditukar ke Input 2!', 'var(--blue)');
    }

    function init() {
        const entries = $('entries');
        if (!entries) return;

        // Aktifkan tombol Swap yang dikunci oleh web
        const swapBtn = $('swap');
        if (swapBtn) {
            swapBtn.disabled = false;
            swapBtn.style.color = 'var(--blue)';
            swapBtn.style.cursor = 'pointer';
            swapBtn.title = 'Salin / Tukar Input 1 ke Input 2';
        }

        refreshDropdown();
        notify('Local Storage Aktif (Guest Mode Unlocked)', 'var(--green)');

        // Intercept seluruh aksi tombol di fase capture agar tidak diblokir script bawaan member-only
        document.addEventListener('click', async (e) => {
            const btn = e.target.closest('[data-store-action]');
            if (!btn) return;

            const action = btn.dataset.storeAction;
            const supported = ['load', 'save', 'addpopup', 'add', 'editpopup', 'editsave', 'deletepopup', 'deleteconfirm', 'closepopup', 'swap'];
            if (!supported.includes(action)) return;

            e.preventDefault();
            e.stopPropagation();

            const profiles = getProfiles();
            const selected = entries.value;

            switch (action) {
                case 'load':
                    if (!profiles[selected]) return notify('Tidak ada data untuk dimuat.', 'var(--red)');
                    await applyToInput1(profiles[selected]);
                    GM_setValue(ACTIVE_KEY, selected);
                    notify(`Loaded: ${selected}`, 'var(--blue)');
                    break;

                case 'save':
                    if (!selected) return notify('Pilih atau Add entry terlebih dahulu.', 'var(--orange)');
                    profiles[selected] = captureInput1();
                    GM_setValue(STORE_KEY, profiles);
                    GM_setValue(ACTIVE_KEY, selected);
                    notify(`Saved to: ${selected}`, 'var(--green)');
                    break;

                case 'addpopup':
                    $('newentry').value = '';
                    $('newlength').textContent = '0';
                    $('addbox').style.display = 'block';
                    $('cover').style.display = 'block';
                    break;

                case 'add': {
                    const name = $('newentry').value.trim();
                    if (!name) return;
                    profiles[name] = captureInput1();
                    GM_setValue(STORE_KEY, profiles);
                    GM_setValue(ACTIVE_KEY, name);
                    refreshDropdown(name);
                    $('addbox').style.display = 'none';
                    $('cover').style.display = 'none';
                    notify(`Added: ${name}`, 'var(--green)');
                    break;
                }

                case 'editpopup':
                    if (!selected) return;
                    $('editentry').value = selected;
                    $('editlength').textContent = selected.length;
                    $('editbox').style.display = 'block';
                    $('cover').style.display = 'block';
                    break;

                case 'editsave': {
                    const newName = $('editentry').value.trim();
                    if (!newName || !profiles[selected]) return;
                    if (newName !== selected) {
                        profiles[newName] = profiles[selected];
                        delete profiles[selected];
                    }
                    GM_setValue(STORE_KEY, profiles);
                    GM_setValue(ACTIVE_KEY, newName);
                    refreshDropdown(newName);
                    $('editbox').style.display = 'none';
                    $('cover').style.display = 'none';
                    notify(`Renamed to: ${newName}`, 'var(--orange)');
                    break;
                }

                case 'deletepopup':
                    if (!selected) return;
                    $('deletename').textContent = selected;
                    $('deletebox').style.display = 'block';
                    $('cover').style.display = 'block';
                    break;

                case 'deleteconfirm':
                    delete profiles[selected];
                    GM_setValue(STORE_KEY, profiles);
                    refreshDropdown();
                    $('deletebox').style.display = 'none';
                    $('cover').style.display = 'none';
                    notify(`Deleted: ${selected}`, 'var(--red)');
                    break;

                case 'closepopup':
                    document.querySelectorAll('.popup').forEach(p => p.style.display = 'none');
                    $('cover').style.display = 'none';
                    break;

                case 'swap':
                    await swapInput1To2();
                    break;
            }
        }, true);

        // Update counter karakter pada input popup
        ['newentry', 'editentry'].forEach(id => {
            const inp = $(id);
            if (inp) inp.addEventListener('input', () => {
                const counter = $(id.replace('entry', 'length'));
                if (counter) counter.textContent = inp.value.length;
            });
        });
    }

    // Tunggu inisialisasi Select2 selesai sebelum menjalankan script
    const bootTimer = setInterval(() => {
        if ($('entries') && $('g0') && $('g0').options.length > 0) {
            clearInterval(bootTimer);
            setTimeout(init, 400);
        }
    }, 200);
})();