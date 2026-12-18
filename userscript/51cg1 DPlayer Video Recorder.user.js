// ==UserScript==
// @name         51cg1 DPlayer Video Recorder
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Merekam elemen video dengan class dplayer-video
// @author       Anda
// @match        https://51cg1.com/archives/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=51cg1.com
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    let mediaRecorder;
    let recordedChunks = [];
    let isRecording = false;

    function initRecorderButton() {
        // Membuat tombol antarmuka untuk kontrol rekaman
        const btn = document.createElement('button');
        btn.innerText = 'Mulai Rekam';
        btn.style.position = 'fixed';
        btn.style.top = '20px';
        btn.style.right = '20px';
        btn.style.zIndex = '999999';
        btn.style.padding = '12px 20px';
        btn.style.backgroundColor = '#d93025';
        btn.style.color = '#ffffff';
        btn.style.border = 'none';
        btn.style.borderRadius = '4px';
        btn.style.cursor = 'pointer';
        btn.style.fontFamily = 'sans-serif';
        btn.style.fontWeight = 'bold';

        btn.onclick = () => {
            const video = document.querySelector('video.dplayer-video.dplayer-video-current');

            if (!video) {
                alert('Elemen video tidak ditemukan di halaman ini.');
                return;
            }

            if (!isRecording) {
                startRecording(video, btn);
            } else {
                stopRecording(btn);
            }
        };

        document.body.appendChild(btn);
    }

    function startRecording(video, btn) {
        recordedChunks = [];

        // Kompatibilitas untuk berbagai browser
        const stream = video.captureStream ? video.captureStream() : video.mozCaptureStream();

        try {
            // Memprioritaskan codec vp9 jika didukung
            mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
        } catch (e) {
            console.warn('MIME Type tidak didukung, beralih ke pengaturan bawaan browser.');
            mediaRecorder = new MediaRecorder(stream);
        }

        mediaRecorder.ondataavailable = function(event) {
            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = function() {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);

            // Membuat elemen tautan fiktif untuk memicu pengunduhan
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `Rekaman_${new Date().getTime()}.webm`;
            document.body.appendChild(a);
            a.click();

            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);
        };

        mediaRecorder.start();
        isRecording = true;
        btn.innerText = 'Hentikan & Unduh';
        btn.style.backgroundColor = '#188038'; // Warna hijau saat merekam
    }

    function stopRecording(btn) {
        mediaRecorder.stop();
        isRecording = false;
        btn.innerText = 'Mulai Rekam';
        btn.style.backgroundColor = '#d93025'; // Kembali ke warna merah
    }

    // Menginisialisasi tombol setelah halaman selesai dimuat sepenuhnya
    window.addEventListener('load', () => {
        // Penundaan kecil untuk memastikan elemen video DPlayer selesai di-*render*
        setTimeout(initRecorderButton, 2000);
    });
})();