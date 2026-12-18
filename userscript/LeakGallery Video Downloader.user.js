// ==UserScript==
// @name        LeakGallery Video Downloader
// @namespace   Violentmonkey Scripts
// @match       *://*.leakgallery.com/*
// @icon        https://www.google.com/s2/favicons?sz=64&domain=leakgallery.com
// @grant       GM_download
// @grant       GM_registerMenuCommand
// @version     1.3
// @author      Anda
// @description Mengunduh video dari source/video tag menggunakan GM_download
// ==/UserScript==

(function() {
    'use strict';

    function downloadVideo() {
        let videoSrc = '';
        const sourceTag = document.querySelector('source');

        if (sourceTag && sourceTag.src) {
            videoSrc = sourceTag.src;
        } else {
            const videoTag = document.querySelector('video');
            if (videoTag && videoTag.src) {
                videoSrc = videoTag.src;
            }
        }

        if (videoSrc) {
            const filename = videoSrc.split('/').pop().split('?')[0] || 'video.mp4';

            GM_download({
                url: videoSrc,
                name: filename,
                saveAs: true,
                onerror: function(error) {
                    console.error('Error saat mengunduh:', error);
                    alert('Gagal mengunduh video. Periksa console untuk detailnya.');
                }
            });
        } else {
            alert('Source atau URL Video tidak ditemukan!');
        }
    }

    GM_registerMenuCommand('Unduh Video Saat Ini', downloadVideo);

    function injectButton() {
        const topMediaContainer = document.querySelector('.top-media-right');
        const bookmarkBtn = document.querySelector('.top-media-right .bookmark');

        if (topMediaContainer && bookmarkBtn && !document.getElementById('vm-download-btn')) {
            const dlButton = document.createElement('button');
            dlButton.id = 'vm-download-btn';

            // Mengambil class dasar tombol bookmark tapi menghilangkan class 'bookmark'
            dlButton.className = bookmarkBtn.className.replace(/\bbookmark\b/g, '').trim();
            dlButton.title = 'Download Video';

            // Penyesuaian style layout
            dlButton.style.marginLeft = '10px';
            dlButton.style.display = 'flex';
            dlButton.style.alignItems = 'center';
            dlButton.style.gap = '5px';
            dlButton.style.cursor = 'pointer';
            dlButton.style.border = 'none';
            dlButton.style.color = 'var(--text)';
            dlButton.style.justifyContent = 'center';
            dlButton.style.background = 'var(--lightBlue)';
            dlButton.style.border = '1px solid var(--border)';
            dlButton.style.borderRadius = '5px';
            dlButton.style.padding = '2px 10px';
            dlButton.style.fontSize = '14px';
            dlButton.style.width = 'max-content';
            dlButton.style.fontFamily = 'inherit';
            dlButton.style.fontWeight = '500';
            dlButton.style.transition = 'color .12s ease, border-color .12s ease';

            dlButton.innerHTML = `
                <span>Download</span>
                <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 0 24 24" width="18px" fill="currentColor">
                    <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
                </svg>
            `;

            dlButton.addEventListener('click', downloadVideo);
            topMediaContainer.insertBefore(dlButton, bookmarkBtn.nextSibling);
        }
    }

    // Eksekusi satu kali dengan jeda untuk memastikan elemen DOM telah dimuat
    setTimeout(injectButton, 1000);

})();