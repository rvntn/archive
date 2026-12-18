// ==UserScript==
// @name         Nexus Embed YouTube Iframe External Volume Controller
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Kontrol volume iframe YouTube melalui UI slider di parent page
// @author       You
// @match        https://www.nexusmods.com/*
// @match        https://www.youtube.com/embed/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=nexusmods.com
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// ==/UserScript==

(function() {
    'use strict';

    const IS_TOP_FRAME = (window.self === window.top);
    const DEFAULT_VOLUME = 30;

    if (IS_TOP_FRAME) {
        // ==========================================
        // 1. LOGIKA UNTUK PARENT PAGE (DILUAR IFRAME)
        // ==========================================
        function initParentControl() {
            // Cek apakah ada iframe YouTube pada halaman
            const ytIframe = document.querySelector('iframe[src*="youtube.com/embed"], iframe[src*="youtube-nocookie.com/embed"]');
            if (!ytIframe) return;

            // Buat kontainer Slider UI
            const container = document.createElement('div');
            container.id = 'yt-external-volume-control';
            container.style.cssText = `
                position: fixed;
                bottom: 20px;
                left: 20px;
                background: rgba(0, 0, 0, 0.85);
                color: #fff;
                padding: 10px 14px;
                border-radius: 8px;
                z-index: 999999;
                font-family: sans-serif;
                font-size: 13px;
                display: flex;
                align-items: center;
                gap: 8px;
                box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            `;

            const label = document.createElement('label');
            label.innerText = 'Vol:';

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = '0';
            slider.max = '100';
            slider.value = GM_getValue('yt_volume', DEFAULT_VOLUME);

            const valueDisplay = document.createElement('span');
            valueDisplay.style.minWidth = '35px';
            valueDisplay.innerText = `${slider.value}%`;

            // Event listener saat slider digeser
            slider.addEventListener('input', (e) => {
                const val = e.target.value;
                valueDisplay.innerText = `${val}%`;
                // Simpan ke GM storage (ini akan men-trigger listener di dalam iframe)
                GM_setValue('yt_volume', val);
            });

            container.appendChild(label);
            container.appendChild(slider);
            container.appendChild(valueDisplay);
            document.body.appendChild(container);
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initParentControl);
        } else {
            initParentControl();
        }

    } else {
        // ==========================================
        // 2. LOGIKA UNTUK DALAM IFRAME YOUTUBE
        // ==========================================
        const isYouTubeEmbed = location.hostname.includes('youtube.com') || location.hostname.includes('youtube-nocookie.com');
        if (!isYouTubeEmbed || !location.pathname.startsWith('/embed/')) return;

        function setVideoVolume(video, volumePercent) {
            if (!video) return;
            const normalizedVol = parseFloat(volumePercent) / 100;
            video.volume = normalizedVol;

            // Unmute otomatis jika volume dinaikkan dari 0
            if (normalizedVol > 0 && video.muted) {
                video.muted = false;
            }
        }

        // Tautkan elemen <video> (menggunakan MutationObserver agar tidak miss saat loading)
        function setupVideoPlayer() {
            const video = document.querySelector('video');
            if (video) {
                applyInitialAndListen(video);
            } else {
                const observer = new MutationObserver((_, obs) => {
                    const vid = document.querySelector('video');
                    if (vid) {
                        obs.disconnect();
                        applyInitialAndListen(vid);
                    }
                });
                observer.observe(document.body, { childList: true, subtree: true });
            }
        }

        function applyInitialAndListen(video) {
            // Apply volume tersimpan saat video pertama kali siap
            const savedVol = GM_getValue('yt_volume', DEFAULT_VOLUME);
            setVideoVolume(video, savedVol);

            // Dengarkan perubahan yang dilakukan oleh slider dari parent page
            GM_addValueChangeListener('yt_volume', (name, oldValue, newValue, remote) => {
                setVideoVolume(video, newValue);
            });
        }

        setupVideoPlayer();
    }
})();