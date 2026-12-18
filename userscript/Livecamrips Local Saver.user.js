// ==UserScript==
// @name         Livecamrips Local Saver
// @namespace    http://tampermonkey.net/
// @version      1.2
// @match        *://*.livecamrips.to/*
// @icon         https://livecamrips.to/ico/favicon.ico
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY = 'ytb_saved_videos';

    // Inject CSS styling
    GM_addStyle(`
        /* Tombol Save pada halaman video */
        #ytb-save-btn {
            cursor: pointer;
            transition: all 0.2s;
            color: #fff !important;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 14px;
        }
        #ytb-save-btn:hover { opacity: 0.8; }
        #ytb-save-btn.ytb-saved { color: #009999 !important; }

        /* Floating Menu Toggle */
        #ytb-menu-toggle {
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #009999;
            color: white;
            border: none;
            padding: 12px 20px;
            border-radius: 30px;
            font-weight: bold;
            cursor: pointer;
            z-index: 100000;
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            font-family: sans-serif;
        }
        #ytb-menu-toggle:hover { background-color: #3df0f0; }

        /* Container Modal Popup */
        #ytb-modal {
            display: none;
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 95vw;
            max-width: 100vw;
            max-height: 85vh;
            background-color: #171a1f;
            border: 1px solid #252b33;
            border-radius: 8px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.8);
            z-index: 100001;
            font-family: sans-serif;
            color: #e7ebf0;
            overflow: hidden; /* UBAH: Matikan scroll di container utama */
            padding: 20px 20px 0 20px; /* UBAH: Padding bawah 0 agar list menyentuh dasar */
            box-sizing: border-box;
        }
        #ytb-modal.active { display: block; }

        /* Header Modal */
        #ytb-modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid #252b33;
            padding-bottom: 10px;
            margin-bottom: 15px;
            padding-right: 35px; /* TAMBAH: Jarak agar judul tidak tertutup tombol X */
        }
        #ytb-modal-header h3 { margin: 0; color: #009999; font-size: 18px; flex-grow: 1; }

        #ytb-close-modal {
            position: absolute; /* TAMBAH: Posisi absolut agar menempel di sudut */
            top: 20px;
            right: 20px;
            background: none;
            border: none;
            font-size: 20px;
            width: 28px;
            height: 28px;
            display: inline-flex;
            justify-content: center;
            align-items: center;
            padding: 0;
            cursor: pointer;
            color: #aab3bf;
            line-height: 1;
            z-index: 10;
        }
        #ytb-close-modal:hover { color: #fff; }

        /* Layout Gallery (Grid) */
        #ytb-video-list {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
            gap: 15px;
            overflow-y: auto; /* TAMBAH: Pindahkan fungsi scroll ke sini */
            max-height: calc(85vh - 75px); /* TAMBAH: Batas tinggi area scroll */
            padding-bottom: 20px; /* TAMBAH: Jarak ekstra di bawah saat mentok */
            padding-right: 5px; /* TAMBAH: Jarak supaya tidak menempel dengan scrollbar */
        }

        /* Item Simpanan (Card Style) */
        .ytb-video-item {
            display: flex;
            flex-direction: column;
            background: #101319;
            border-radius: 6px;
            border: 1px solid #252b33;
            overflow: hidden; /* Agar gambar tidak melebihi radius border */
            position: relative;
            transition: transform 0.2s;
        }
        .ytb-video-item:hover {
            transform: translateY(-3px);
            border-color: #3b424d;
        }

        .ytb-video-item img {
            width: 100%;
            aspect-ratio: 16 / 9; /* Proporsi video 16:9 standar */
            object-fit: cover;
            display: block;
        }

        .ytb-video-info {
            padding: 10px;
            flex-grow: 1;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
        }

        .ytb-video-info a {
            text-decoration: none;
            color: #e7ebf0;
            font-size: 13px;
            font-weight: bold;
            display: -webkit-box;
            -webkit-line-clamp: 2; /* Batas maksimal 2 baris teks */
            -webkit-box-orient: vertical;
            white-space: normal;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.4;
        }
        .ytb-video-info a:hover { color: ; }

        /* Tombol Hapus - Absolute di Sudut Kanan Atas Gambar */
        .ytb-delete-btn {
            position: absolute;
            top: 5px;
            right: 5px;
            background: rgba(0, 0, 0, 0.75);
            color: #aab3bf;
            border: none;
            font-size: 18px;
            cursor: pointer;
            padding: 0px;
            height: 26px;
            width: 26px;
            border-radius: 50%;
            display: inline-flex;
            justify-content: center;
            align-items: center;
            line-height: 1;
            transition: all 0.2s;
        }
        .ytb-delete-btn:hover { color: #fff; background-color: #ff4d4d; }

        /* Status Kosong */
        .ytb-empty {
            grid-column: 1 / -1; /* Mengisi seluruh baris grid */
            text-align: center;
            color: #aab3bf;
            font-size: 14px;
            margin-top: 30px;
        }

        /* Badge Saved untuk Gallery */
        .ytb-gallery-badge {
            position: absolute;
            top: 8px;
            left: 8px;
            background-color: #009999; /* Warna tosca tema situs */
            color: #fff;
            padding: 3px 8px;
            font-size: 12px;
            font-weight: bold;
            border-radius: 4px;
            z-index: 10;
            box-shadow: 0 2px 5px rgba(0,0,0,0.7);
            pointer-events: none;
        }
    `);

    // --- Core Data Logic ---
    function getSavedVideos() {
        try {
            const data = GM_getValue(STORAGE_KEY, "[]");
            return typeof data === 'string' ? JSON.parse(data) : data;
        } catch (e) {
            return [];
        }
    }

    function setSavedVideos(videos) {
        GM_setValue(STORAGE_KEY, JSON.stringify(videos));
        renderMenu();
        markGalleryItems(); // <-- TAMBAHKAN BARIS INI
    }

    function getVideoData() {
        // Ambil judul dari h1 dengan pengecekan aman untuk browser lama
        const h1 = document.querySelector('h1.tm-text-primary');
        const title = (h1 ? h1.innerText.trim() : "") || document.title;
        document.title = title
        const videoUrl = window.location.href;

        // Ekstrak ID menggunakan Regex
        const idMatch = document.documentElement.innerHTML.match(/\/video\/(\d+)\/view/);

        // Fallback jika ID tidak ditemukan, ambil dari URL
        const urlParts = window.location.pathname.split('/');
        const postId = idMatch ? idMatch[1] : urlParts[urlParts.length - 1];

        // Susun URL gambar secara konvensional tanpa template literal yang mungkin bermasalah di engine lama
        const image = idMatch
            ? 'https://images.livecamrips.to/' + postId.substring(0, 4) + '/' + postId + '.png'
            : 'https://livecamrips.to/media/caps/default.png';

        return {
            uniqueId: postId,
            title: title,
            image: image,
            url: videoUrl,
            timestamp: Date.now()
        };
    }
    function markGalleryItems() {
        const savedIds = getSavedVideos().map(v => v.uniqueId);
        const galleryItems = document.querySelectorAll('.tm-video-item');

        galleryItems.forEach(item => {
            const videoId = item.getAttribute('video-id');
            if (!videoId) return;

            const existingBadge = item.querySelector('.ytb-gallery-badge');

            // Jika video ada di local storage, tambahkan badge jika belum ada
            if (savedIds.includes(videoId)) {
                if (!existingBadge) {
                    const badge = document.createElement('span');
                    badge.className = 'ytb-gallery-badge';
                    badge.innerHTML = '<i class="fa fa-bookmark"></i> Saved';
                    item.appendChild(badge);
                }
            } else {
                // Hapus badge jika video dihapus dari penyimpanan
                if (existingBadge) existingBadge.remove();
            }
        });
    }

    // --- Injeksi Tombol Save ---
    function injectButton() {
        // Hanya jalankan jika di halaman video
        if (document.getElementById('ytb-save-btn') || !window.location.href.includes('/video/')) return;

        // Target injeksi di bawah deskripsi/tag video
        const targetContainer = document.querySelector('.video-caption');

        if (targetContainer) {
            const btn = document.createElement('a');
            btn.id = 'ytb-save-btn';
            btn.href = 'javascript:void(0);';

            // Meminjam class "heart-button" bawaan web agar styling otomatis senada
            btn.className = 'heart-button mt-3 d-inline-flex';
            btn.style.width = 'fit-content';
            btn.innerHTML = `
            <i class="fa fa-bookmark"></i>
            <span class="btn-label">Save</span>
        `;

            const data = getVideoData();
            let videos = getSavedVideos();
            const isSaved = videos.some(v => v.uniqueId === data.uniqueId);
            updateButtonVisual(btn, isSaved);

            btn.onclick = (e) => {
                e.preventDefault();
                videos = getSavedVideos();
                const index = videos.findIndex(v => v.uniqueId === data.uniqueId);

                if (index === -1) {
                    videos.push(data);
                    updateButtonVisual(btn, true);
                } else {
                    videos.splice(index, 1);
                    updateButtonVisual(btn, false);
                }
                setSavedVideos(videos);
            };

            // Letakkan tombol di dalam kontainer caption
            targetContainer.appendChild(btn);
        }
    }

    function updateButtonVisual(btn, isSaved) {
        const label = btn.querySelector('.btn-label');
        if (isSaved) {
            btn.classList.add('active'); // Warna tosca bawaan web otomatis aktif
            label.innerText = "Saved";
        } else {
            btn.classList.remove('active');
            label.innerText = "Save";
        }
    }

    // --- Modal & Menu Control Logic ---
    function toggleModal() {
        const modal = document.getElementById('ytb-modal');
        if (modal) {
            if (modal.classList.contains('active')) {
                modal.classList.remove('active');
            } else {
                modal.classList.add('active');
                renderMenu();
            }
        }
    }

    GM_registerMenuCommand("Lihat Video Tersimpan", toggleModal);

    // Pintasan Keyboard '\'
    document.addEventListener('keydown', (e) => {
        const tag = e.target.tagName.toUpperCase();
        const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;

        if (!isInput && e.key === '\\') {
            e.preventDefault();
            toggleModal();
        }
    });

    // --- UI Floating Menu & Modal ---
    function createMenu() {
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'ytb-menu-toggle';
        toggleBtn.innerText = '📁 Tersimpan';
        document.body.appendChild(toggleBtn);

        const modal = document.createElement('div');
        modal.id = 'ytb-modal';
        modal.innerHTML = `
            <div id="ytb-modal-header">
                <h3>Video Tersimpan</h3>
                <button id="ytb-close-modal">&times;</button>
            </div>
            <div id="ytb-video-list"></div>
        `;
        document.body.appendChild(modal);

        toggleBtn.onclick = toggleModal;
        document.getElementById('ytb-close-modal').onclick = toggleModal;

        document.addEventListener('click', (e) => {
            if (modal.classList.contains('active') && !modal.contains(e.target) && e.target !== toggleBtn) {
                modal.classList.remove('active');
            }
        });
    }

    function renderMenu() {
        const listContainer = document.getElementById('ytb-video-list');
        if (!listContainer) return;

        listContainer.innerHTML = '';
        const videos = getSavedVideos();

        if (videos.length === 0) {
            listContainer.innerHTML = '<div class="ytb-empty">Belum ada video tersimpan.</div>';
            return;
        }

        videos.forEach((video) => {
            const item = document.createElement('div');
            item.className = 'ytb-video-item';
            item.innerHTML = `
                <img src="${video.image}" onerror="this.style.display='none'">
                <div class="ytb-video-info">
                    <a href="${video.url}">${video.title}</a>
                </div>
                <button class="ytb-delete-btn" title="Hapus video">&times;</button>
            `;

            item.querySelector('.ytb-delete-btn').onclick = () => {
                const currentVideos = getSavedVideos();
                const updatedVideos = currentVideos.filter(v => v.uniqueId !== video.uniqueId);
                setSavedVideos(updatedVideos);

                const currentData = getVideoData();
                if (video.uniqueId === currentData.uniqueId) {
                    const btn = document.getElementById('ytb-save-btn');
                    if (btn) updateButtonVisual(btn, false);
                }
            };

            listContainer.appendChild(item);
        });
    }

    // --- Inisialisasi ---
    const observer = new MutationObserver(() => {
        injectButton();
        markGalleryItems();
    });

    function init() {
        injectButton();
        markGalleryItems();
        createMenu();
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();