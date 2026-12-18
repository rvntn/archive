// ==UserScript==
// @name         Map Jacobsjo URL & Modpack Manager
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Menyimpan parameter URL ke storage, memulihkan otomatis, dan mengelola custom modpacks.
// @author       You
// @match        https://map.jacobsjo.eu/*
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY_LAST_URL = 'jacobsjo_last_params';
    const STORAGE_KEY_MODPACKS = 'jacobsjo_modpacks';

    // 1. OTOMATISASI PARAMETER URL
    function handleUrlParameters() {
        const currentUrl = new URL(window.location.href);
        const hasParams = currentUrl.searchParams.toString().length > 0;

        if (hasParams) {
            // Jika URL memiliki parameter, simpan parameter tersebut ke storage
            GM_setValue(STORAGE_KEY_LAST_URL, currentUrl.search);
        } else {
            // Jika URL tidak memiliki parameter, cek apakah ada data di storage
            const savedParams = GM_getValue(STORAGE_KEY_LAST_URL, '');
            if (savedParams) {
                // Redirect ke URL dengan parameter yang tersimpan
                window.location.search = savedParams;
            }
        }
    }

    // Jalankan pengecekan URL segera saat script dimuat
    handleUrlParameters();

    // 2. SISTEM MANAJEMEN MODPACK
    window.addEventListener('DOMContentLoaded', () => {
        setupModpackUI();
    });

    function setupModpackUI() {
        // Membuat kontainer UI di pojok kanan bawah
        const container = document.createElement('div');
        container.id = 'modpack-manager-ui';
        container.style = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            background: #222;
            color: #fff;
            padding: 15px;
            border-radius: 8px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            font-family: sans-serif;
            font-size: 13px;
            max-width: 250px;
        `;

        container.innerHTML = `
            <h4 style="margin: 0 0 10px 0; font-size: 14px; border-bottom: 1px solid #444; padding-bottom: 5px;">Modpack Manager</h4>
            <div style="margin-bottom: 10px;">
                <label for="modpack-select" style="display:block; margin-bottom:4px;">Pilih Modpack:</label>
                <select id="modpack-select" style="width: 100%; padding: 4px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px;"></select>
            </div>
            <div style="display: flex; gap: 5px; margin-bottom: 10px;">
                <button id="btn-load-modpack" style="flex: 1; padding: 4px; cursor: pointer; background: #007bff; color: white; border: none; border-radius: 4px;">Terapkan</button>
                <button id="btn-delete-modpack" style="padding: 4px; cursor: pointer; background: #dc3545; color: white; border: none; border-radius: 4px;">Hapus</button>
            </div>
            <div style="border-top: 1px solid #444; padding-top: 10px;">
                <input type="text" id="modpack-name" placeholder="Nama modpack baru..." style="width: calc(100% - 10px); padding: 4px; margin-bottom: 5px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px;">
                <button id="btn-save-modpack" style="width: 100%; padding: 6px; cursor: pointer; background: #28a745; color: white; border: none; border-radius: 4px;">Simpan Datapack Saat Ini</button>
            </div>
        `;

        document.body.appendChild(container);

        // Referensi Elemen
        const selectEl = document.getElementById('modpack-select');
        const inputEl = document.getElementById('modpack-name');
        const btnLoad = document.getElementById('btn-load-modpack');
        const btnDelete = document.getElementById('btn-delete-modpack');
        const btnSave = document.getElementById('btn-save-modpack');

        // Fungsi memperbarui dropdown list
        function updateDropdown() {
            const modpacks = GM_getValue(STORAGE_KEY_MODPACKS, {});
            selectEl.innerHTML = '<option value="">-- Pilih Modpack --</option>';
            for (const name in modpacks) {
                const option = document.createElement('option');
                option.value = name;
                option.textContent = name;
                selectEl.appendChild(option);
            }
        }

        // Event: Menyimpan Modpack Baru atau Memperbarui yang ada
        btnSave.addEventListener('click', () => {
            const name = inputEl.value.trim();
            if (!name) {
                alert('Masukkan nama modpack terlebih dahulu.');
                return;
            }

            const currentUrl = new URL(window.location.href);
            const datapacks = currentUrl.searchParams.get('datapacks') || '';
            const mcVersion = currentUrl.searchParams.get('mc_version') || '';

            if (!datapacks) {
                alert('Tidak ada datapack aktif di URL saat ini untuk disimpan.');
                return;
            }

            const modpacks = GM_getValue(STORAGE_KEY_MODPACKS, {});
            modpacks[name] = {
                mc_version: mcVersion,
                datapacks: datapacks
            };

            GM_setValue(STORAGE_KEY_MODPACKS, modpacks);
            inputEl.value = '';
            updateDropdown();
            alert(`Modpack "${name}" berhasil disimpan.`);
        });

        // Event: Menerapkan Modpack yang Dipilih
        btnLoad.addEventListener('click', () => {
            const selectedName = selectEl.value;
            if (!selectedName) {
                alert('Pilih modpack dari daftar terlebih dahulu.');
                return;
            }

            const modpacks = GM_getValue(STORAGE_KEY_MODPACKS, {});
            const config = modpacks[selectedName];

            if (config) {
                const currentUrl = new URL(window.location.href);
                if (config.mc_version) currentUrl.searchParams.set('mc_version', config.mc_version);
                if (config.datapacks) currentUrl.searchParams.set('datapacks', config.datapacks);

                // Simpan ke parameter tracker sebelum pindah halaman
                GM_setValue(STORAGE_KEY_LAST_URL, currentUrl.search);
                window.location.search = currentUrl.search;
            }
        });

        // Event: Menghapus Modpack
        btnDelete.addEventListener('click', () => {
            const selectedName = selectEl.value;
            if (!selectedName) {
                alert('Pilih modpack yang ingin dihapus.');
                return;
            }

            if (confirm(`Apakah Anda yakin ingin menghapus modpack "${selectedName}"?`)) {
                const modpacks = GM_getValue(STORAGE_KEY_MODPACKS, {});
                delete modpacks[selectedName];
                GM_setValue(STORAGE_KEY_MODPACKS, modpacks);
                updateDropdown();
            }
        });

        // Inisialisasi awal dropdown
        updateDropdown();
    }
})();