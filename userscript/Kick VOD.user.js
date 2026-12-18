// ==UserScript==
// @name         Kick VOD
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Menyimpan dan mengembalikan waktu tonton pada video VOD Kick
// @match        *://kick.com/*/videos/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    let videoId, storageKey, videoElement = null, lastSaveTime = 0;
    let observer = null;
    let isKeyboardAttached = false; // Mencegah duplikasi event saat ganti video

    function initVOD() {
        if (!location.pathname.includes('/videos/')) return; // Hanya jalan di URL VOD

        videoId = location.pathname.split('/').pop();
        storageKey = `kick_vod_time_${videoId}`;

        const checkVideo = () => {
            videoElement = document.getElementById('video-player');
            if (videoElement) {
                if (observer) observer.disconnect(); // Matikan observer setelah ketemu agar hemat RAM
                setupVideoWatcher();
            }
        };

        checkVideo(); // Cek instan jika elemen sudah ada
        if (!videoElement) {
            observer = new MutationObserver(checkVideo);
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    // Deteksi perpindahan halaman SPA (tanpa reload) menggunakan Navigation API
    if (window.navigation) {
        navigation.addEventListener('navigatesuccess', () => {
            if (observer) observer.disconnect();
            initVOD();
        });
    }
    initVOD();

    let volumeTimeout;

    function showVolumeUI(vol) {
        let ui = document.getElementById('custom-vol-ui');

        // Buat elemen UI jika belum ada
        if (!ui) {
            ui = document.createElement('div');
            ui.id = 'custom-vol-ui';
            // Styling dasar OSD (berada di tengah layar)
            ui.style.cssText = 'position:absolute; top:10%; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.8); color:#fff; padding:10px 20px; border-radius:8px; font-size:18px; font-family:sans-serif; font-weight:bold; z-index:99999; pointer-events:none; transition:opacity 0.2s;';

            // Tempatkan di dalam kontainer video agar posisinya relatif terhadap video
            const container = videoElement ? videoElement.parentElement : document.body;
            container.appendChild(ui);
        }

        // Perbarui angka volume dan tampilkan UI
        ui.textContent = 'Volume: ' + Math.round(vol * 100) + '%';
        ui.style.opacity = '1';

        // Sembunyikan otomatis setelah 1 detik
        clearTimeout(volumeTimeout);
        volumeTimeout = setTimeout(() => {
            if (ui) ui.style.opacity = '0';
        }, 1000);
    }

    function setupVideoWatcher() {
        // Mengambil waktu yang tersimpan sebelumnya (default 0 jika tidak ada)
        const savedTime = GM_getValue(storageKey, 0);

        if (savedTime > 0) {
            // Memastikan metadata video sudah dimuat sebelum mengatur currentTime
            if (videoElement.readyState >= 1) {
                videoElement.currentTime = savedTime;
            } else {
                videoElement.addEventListener('loadedmetadata', () => {
                    videoElement.currentTime = savedTime;
                }, { once: true });
            }
        }

        // Menyimpan waktu saat video diputar
        videoElement.addEventListener('timeupdate', () => {
            const currentTime = Math.floor(videoElement.currentTime);

            // Limitasi penyimpanan (throttle) setiap 5 detik agar tidak membebani memori browser
            if (Math.abs(currentTime - lastSaveTime) >= 5) {
                GM_setValue(storageKey, currentTime);
                lastSaveTime = currentTime;
            }
        });
        // Menangani input keyboard untuk kontrol pemutar video
        if (!isKeyboardAttached) {
            document.addEventListener('keydown', (e) => {
                // Mencegah shortcut aktif jika sedang mengetik di dalam kolom teks
                if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

                switch (e.key) {
                    case 'ArrowUp':
                        e.preventDefault(); // Mencegah halaman bergulir ke atas
                        videoElement.volume = Math.min(1, videoElement.volume + 0.01);
                        showVolumeUI(videoElement.volume);
                        break;
                    case 'ArrowDown':
                        e.preventDefault(); // Mencegah halaman bergulir ke bawah
                        videoElement.volume = Math.max(0, videoElement.volume - 0.01);
                        showVolumeUI(videoElement.volume);
                        break;
                    case ',':
                        videoElement.currentTime = Math.max(0, videoElement.currentTime - 0.1);
                        break;
                    case '.':
                        videoElement.currentTime += 0.1;
                        break;
                    case ';':
                        videoElement.currentTime = Math.max(0, videoElement.currentTime - 5);
                        break;
                    case "'":
                        videoElement.currentTime += 5;
                        break;
                    case 'ArrowLeft':
                        e.preventDefault();
                        videoElement.currentTime = Math.max(0, videoElement.currentTime - 10);
                        break;
                    case 'ArrowRight':
                        e.preventDefault();
                        videoElement.currentTime += 5;
                        break;
                }
            });
            isKeyboardAttached = true;
        }
    }
    // Fungsi untuk mengambil screenshot frame video saat ini
    function takeScreenshot() {
        if (!videoElement || videoElement.videoWidth === 0) {
            console.warn("Video belum siap atau belum dimuat.");
            return;
        }

        // Membuat canvas dengan dimensi asli video
        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth;
        canvas.height = videoElement.videoHeight;

        // Menggambar frame video saat ini ke dalam canvas
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

        // Mengubah gambar menjadi Data URL
        const dataUrl = canvas.toDataURL('image/png');

        // Format nama file menggunakan waktu saat ini (HH-MM-SS)
        const timeFormatted = new Date(videoElement.currentTime * 1000).toISOString().substring(11, 19).replace(/:/g, '-');

        // Membuat elemen link sementara untuk memicu proses unduhan
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `kick_vod_${videoId}_${timeFormatted}.png`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Mendaftarkan perintah ke dalam menu ekstensi Tampermonkey/Violentmonkey
    GM_registerMenuCommand("📸 Screenshot Video", takeScreenshot);
})();