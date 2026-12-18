// ==UserScript==
// @name         SteamDB info
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  try to take over the world!
// @author       You
// @match        https://store.steampowered.com/app/*
// @connect      extension.steamdb.info
// @icon         https://www.google.com/s2/favicons?sz=64&domain=steampowered.com
// @grant        GM_addElement
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// ==/UserScript==

const appid = location.pathname.match(/\/app\/(\d+)/)[1]
const kepala = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:160.0) Gecko/20100101 Firefox/160.0",
    "Accept": "application/json",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "X-Requested-With": "SteamDB",
    "Origin": "moz-extension://d510eddb-df49-4f1c-a077-7431eccebce0",
    "Sec-GPC": "1",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "cross-site",
    "Priority": "u=4"
}

GM_xmlhttpRequest({
    method: "GET",
    url: `https://extension.steamdb.info/api/ExtensionAppPrice/?appid=${appid}&currency=IDR`,
    anonymous: true,
    headers: kepala,
    onload: (response) => {
        if (response.status !== 200) return;
        console.log("Status:", response.status, "Response:", response.responseText);

        const res = JSON.parse(response.responseText);
        if (!res.success || !res.data) return;

        const { p: lowestPrice = 0, d: discount = 0, c: count = 0, t: timestamp = 0 } = res.data;
        const lastDate = timestamp ? new Date(timestamp * 1000).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric"
        }) : "Never";

        const container = document.querySelector('.game_area_purchase');
        const panel = GM_addElement(container, "a", {
            class: "steamdb_prices",
            href: "https://steamdb.info/app/" + appid,
            target: "_blank"
        });
        GM_addElement(panel, "img", {
            src: `data:image/svg+xml;utf8,%3Csvg xmlns%3D"http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg" viewBox%3D"0 0 128 128" fill%3D"%23fff"%3E%3Cpath d%3D"M64 8a56 56 0 1 0 56 56A56.06 56.06 0 0 0 64 8zm0 98a42 42 0 1 1 42-42 42.05 42.05 0 0 1-42 42zm-6-66h12v32H58zm0 40h12v12H58z"%2F%3E%3C%2Fsvg%3E`,
        });
        const panel_price = GM_addElement(panel, "div", {});
        const panel_top = GM_addElement(panel_price, "div", {
            class: "steamdb_prices_top"
        });
        panel_top.innerHTML = `Lowest price <b>${lowestPrice}</b> at <b>-${discount}%</b>`;
        GM_addElement(panel_price, "div", {
            class: "steamdb_prices_bottom",
            textContent: `SteamDB • price seen ${count}x, last on ${lastDate})`
        });
        container.prepend(panel);
    },
    onerror: function(err) {
        console.error("Gagal mengambil data:", err);
    }
});

GM_xmlhttpRequest({
    method: "GET",
    url: `https://extension.steamdb.info/api/ExtensionApp/?appid=${appid}`,
    anonymous: true,
    headers: kepala,
    onload: (response) => {
        if (response.status !== 200) return;
        console.log("Status:", response.status, "Response:", response.responseText);

        const res = JSON.parse(response.responseText);
        if (!res.success || !res.data) return;

        const { cp: currentPlayers = 0, mp: maxPeak = 0, mdp: maxDailyPeak = 0, f: followers = 0 } = res.data;

        const container = document.querySelector('#userReviews')

        const following = GM_addElement(container, "a", {
            class: "user_reviews_summary_row",
            href: "https://steamdb.info/app/" + appid,
            target: "_blank"
        });
        following.innerHTML = `
        <div class="subtitle column">Followers:</div>
        <div class="summary column"><span class="game_review_summary positive">${followers}</span>
        </div>`;
        const online = GM_addElement(container, "a", {
            class: "user_reviews_summary_row",
            href: "https://steamdb.info/app/" + appid,
            target: "_blank",
            style: `margin-top: 10px;`
        });
        online.innerHTML = `
        <div class="subtitle column">Online:</div>
        <div class="summary column"><span class="game_review_summary positive">${currentPlayers}</span>
        </div>`
        const daily = GM_addElement(container, "a", {
            class: "user_reviews_summary_row",
            href: "https://steamdb.info/app/" + appid,
            target: "_blank"
        });
        daily.innerHTML = `
        <div class="subtitle column">Daily Peak:</div>
        <div class="summary column"><span class="game_review_summary positive">${maxDailyPeak}</span>
        </div>`;
        const max = GM_addElement(container, "a", {
            class: "user_reviews_summary_row",
            href: "https://steamdb.info/app/" + appid,
            target: "_blank"
        });
        max.innerHTML = `
        <div class="subtitle column">All-time:</div>
        <div class="summary column"><span class="game_review_summary positive">${maxPeak}</span>
        </div>`;
    },
    onerror: function(err) {
        console.error("Gagal mengambil data:", err);
    }
});

GM_addStyle(`
    .steamdb_prices {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        margin-bottom: 12px;
        background: linear-gradient(90deg, rgba(27, 40, 56, 0.95) 0%, rgba(42, 71, 94, 0.85) 100%);
        border: 1px solid #2a475e;
        border-left-width: 1px;
        border-left-style: solid;
        border-left-color: rgb(42, 71, 94);
        border-left: 4px solid #67c1f5;
        border-radius: 3px;
        color: #c6d4df !important;
        text-decoration: none !important;
        transition: background 0.15s ease, border-color 0.15s ease;
    }
    .steamdb_prices img {
        width: 30px;
    }
    .steamdb_prices_top {
        font-size: 20px;
        color: #ffffff;
    }
    .steamdb_prices_bottom {
        font-size: 11px;
        color: #8f98a0;
        margin-top: 2px;
    }
    .steamdb_prices_top b {
        font-weight: bold;
        color: #a3cf06;
        unicode-bidi: plaintext;
    }
`);