/* Intro: a black screen says hello in Tamil, English, Telugu and Japanese while
   a counter runs from 000 to 100. The counter follows what has really loaded
   (page, fonts, the galaxy photo and the 3D sky), so it never sits at 100
   while the page is still empty. Then the sky jumps to light speed and the
   home screen appears as it drops out of the warp.

   Modes (set in the page head): full on the first visit, short on later
   visits and deep links, calm for visitors who prefer reduced motion
   (no warp, just a fade). Add ?intro to the address to see the full one again. */
(function () {
    "use strict";

    var html = document.documentElement;
    var GJ = (window.GJ = window.GJ || {});
    var intro = document.getElementById("intro");

    if (!intro || !html.classList.contains("intro-pending")) {
        if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
        return;
    }

    var mode = html.getAttribute("data-intro") || "full";
    var full = mode === "full";
    var calm = mode === "calm";

    var wordEl = intro.querySelector(".intro__word");
    var countEl = intro.querySelector(".intro__count");
    var barEl = intro.querySelector(".intro__bar");

    var GREETINGS = [
        ["வணக்கம்", "ta"],
        ["Hello", "en"],
        ["నమస్కారం", "te"],
        ["こんにちは", "ja"]
    ];

    // shortest time on screen, and the longest we wait for slow assets
    var MIN = full ? 1150 : calm ? 700 : 450;
    var MAX = 5000;

    if (!full) {
        // later visits skip the greeting cycle and just say hello
        wordEl.textContent = "Hello";
        wordEl.setAttribute("lang", "en");
    }

    // ---- What has loaded ----
    var ready = {
        dom: document.readyState !== "loading",
        fonts: !(document.fonts && document.fonts.ready),
        photo: false,
        sky: !!(GJ.sky && GJ.sky.warp) || !document.getElementById("starfield")
    };
    if (!ready.dom) {
        document.addEventListener("DOMContentLoaded", function () {
            ready.dom = true;
            if (!document.getElementById("starfield")) ready.sky = true;
        });
    }
    if (!ready.fonts) {
        document.fonts.ready.then(function () { ready.fonts = true; }, function () { ready.fonts = true; });
    }
    var photo = new Image();
    photo.onload = photo.onerror = function () { ready.photo = true; };
    photo.src = "assets/img/background/snapedit_1731841715306.jpeg";
    document.addEventListener("gj:sky-ready", function () { ready.sky = true; });

    // ---- Greeting and counter ----
    var start = performance.now();
    var last = start;
    var shown = 0;
    var word = 0;
    var nextWord = start + 420;   // the Tamil hello stays a little longer
    var greeted = !full;
    var done = false;

    function pad(n) {
        return n < 10 ? "00" + n : n < 100 ? "0" + n : String(n);
    }

    function easeOut(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function tick(now) {
        if (done) return;
        var dt = Math.min(now - last, 64);
        last = now;
        var elapsed = now - start;

        if (full && now >= nextWord) {
            word = (word + 1) % GREETINGS.length;
            wordEl.textContent = GREETINGS[word][0];
            wordEl.setAttribute("lang", GREETINGS[word][1]);
            if (word === GREETINGS.length - 1) greeted = true;
            // one quick round; if the page still needs time, keep going at a calmer pace
            nextWord = now + (greeted ? 560 : 240);
        }

        var cap = 30 + (ready.dom ? 25 : 0) + (ready.fonts ? 15 : 0) + (ready.photo ? 15 : 0) + (ready.sky ? 15 : 0);
        if (elapsed > MAX) cap = 100;
        var goal = Math.min(easeOut(Math.min(1, elapsed / MIN)) * 100, cap);
        shown += (goal - shown) * (1 - Math.exp(-dt / 70));
        if (goal === 100 && shown > 99.4) shown = 100;

        countEl.textContent = pad(Math.round(shown));
        barEl.style.transform = "scaleX(" + (shown / 100).toFixed(4) + ")";

        var waitForWord = full && (!greeted || now < nextWord - 400) && elapsed < MAX;
        if (shown === 100 && !waitForWord) {
            finish();
            return;
        }
        requestAnimationFrame(tick);
    }

    // ---- Leaving: lift the text, jump to light speed, reveal the home screen ----
    function finish() {
        done = true;
        intro.classList.add("is-leaving");

        setTimeout(function () {
            var sky = GJ.sky;
            var warpMs = !calm && ready.sky && sky && sky.warp ? sky.warp(full ? "arrive" : "arrive-short") : 0;
            intro.classList.add("is-gone");
            // the home screen rises as the ship drops out of light speed
            var revealAt = warpMs ? warpMs * (full ? 0.5 : 0.42) : 260;
            setTimeout(reveal, revealAt);
            setTimeout(cleanup, Math.max(warpMs, 600) + 1300);
        }, calm ? 60 : 170);
    }

    function reveal() {
        html.classList.add("intro-reveal");
        html.classList.remove("intro-pending");
        GJ.revealed = true;
        document.dispatchEvent(new Event("gj:reveal"));
        try { window.localStorage.setItem("gj-intro-seen", "1"); } catch (e) {}
    }

    function cleanup() {
        html.classList.remove("intro-reveal");
        if (intro.parentNode) intro.parentNode.removeChild(intro);
    }

    requestAnimationFrame(tick);
})();
