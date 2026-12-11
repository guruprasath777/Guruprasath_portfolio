/* Home screen: the name rises letter by letter, the role decodes like a
   terminal, a live Chennai clock, buttons that lean toward the cursor, and a
   slow strip of the tools I use. Also moves the name and menu between the
   home screen and the top bar (GJ.hero.toBar / toHero, used by main.js).
   Visitors who prefer reduced motion get the same screen without movement. */
(function () {
    "use strict";

    var html = document.documentElement;
    var GJ = (window.GJ = window.GJ || {});
    var header = document.getElementById("header");
    if (!header) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

    // ---- The name, split into letters so it can rise into place ----
    var nameLink = header.querySelector(".hero-name");
    if (nameLink) {
        var words = nameLink.textContent.trim().split(/\s+/);
        var index = 0;
        nameLink.textContent = "";
        words.forEach(function (word, w) {
            if (w) nameLink.appendChild(document.createTextNode(" "));
            var box = document.createElement("span");
            box.className = "w";
            for (var c = 0; c < word.length; c++) {
                var ch = document.createElement("span");
                ch.className = "ch";
                ch.style.setProperty("--i", index++);
                ch.textContent = word.charAt(c);
                box.appendChild(ch);
            }
            nameLink.appendChild(box);
        });
    }

    // ---- The role: each phrase decodes from random characters, left to right ----
    var roleWord = header.querySelector(".hero-role__word");
    var ROLES = ["AI & Computer Vision Systems", "XR & VR Experiences", "Full Stack Applications"];
    var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/_#%&*+=";
    var current = 0;
    var decodeFrame = 0;
    var cycleTimer = 0;
    var started = false;

    function esc(s) {
        return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function decode(from, to, done) {
        cancelAnimationFrame(decodeFrame);
        var len = Math.max(from.length, to.length);
        var q = [];
        for (var i = 0; i < len; i++) {
            var a = from.charAt(i);
            var b = to.charAt(i);
            var s = (i / len) * 420 + Math.random() * 140;
            q.push({ a: a, b: b, s: s, e: a === b ? 0 : s + 160 + Math.random() * 260, g: "" });
        }
        var t0 = performance.now();
        function frame(now) {
            var t = now - t0;
            var out = "";
            var pending = 0;
            for (var i = 0; i < len; i++) {
                var c = q[i];
                if (t >= c.e) {
                    out += esc(c.b);
                } else if (t >= c.s) {
                    pending++;
                    if (!c.g || Math.random() < 0.3) c.g = GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
                    out += '<span class="g">' + esc(c.g) + "</span>";
                } else {
                    pending++;
                    out += esc(c.a);
                }
            }
            roleWord.innerHTML = out;
            if (pending) {
                decodeFrame = requestAnimationFrame(frame);
            } else {
                decodeFrame = 0;
                if (done) done();
            }
        }
        decodeFrame = requestAnimationFrame(frame);
    }

    function heroOnScreen() {
        return !header.classList.contains("header-top") && !document.hidden;
    }

    function scheduleNext() {
        clearTimeout(cycleTimer);
        cycleTimer = setTimeout(function () {
            if (!heroOnScreen()) {
                scheduleNext();
                return;
            }
            var next = (current + 1) % ROLES.length;
            if (reduce) {
                roleWord.textContent = ROLES[next];
                current = next;
                scheduleNext();
                return;
            }
            decode(ROLES[current], ROLES[next], function () {
                current = next;
                scheduleNext();
            });
        }, reduce ? 4200 : 3400);
    }

    function startRole() {
        if (started || !roleWord) return;
        started = true;
        if (reduce) {
            scheduleNext();
            return;
        }
        // the first phrase types itself in as the home screen arrives
        roleWord.textContent = "";
        setTimeout(function () {
            decode("", ROLES[0], scheduleNext);
        }, 360);
    }

    if (GJ.revealed || !html.classList.contains("intro-pending")) startRole();
    else document.addEventListener("gj:reveal", startRole);
    setTimeout(startRole, 9000);   // the page-head safety net reveals by 8s

    // ---- Live Chennai time (IST, UTC+5:30) ----
    var clock = header.querySelector(".hero-clock__time");
    function tickClock() {
        var now = new Date();
        var ist = new Date(now.getTime() + 330 * 60000);
        var h = ist.getUTCHours();
        var m = ist.getUTCMinutes();
        var ap = h >= 12 ? "PM" : "AM";
        clock.textContent = (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + " " + ap;
        clock.setAttribute("datetime", now.toISOString());
        setTimeout(tickClock, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 30);
    }
    if (clock) tickClock();

    // ---- Buttons that lean toward the cursor (mouse and trackpad only) ----
    var magnets = Array.prototype.slice.call(header.querySelectorAll("[data-magnetic]"));
    if (finePointer && !reduce) {
        magnets.forEach(function (el) {
            var pull = el.closest(".social-links") ? 0.4 : 0.26;
            el.addEventListener("pointermove", function (e) {
                var r = el.getBoundingClientRect();
                var x = (e.clientX - r.left - r.width / 2) * pull;
                var y = (e.clientY - r.top - r.height / 2) * pull;
                el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
            });
            el.addEventListener("pointerleave", function () {
                el.style.transform = "";
            });
        });
    }
    function resetMagnets() {
        magnets.forEach(function (el) { el.style.transform = ""; });
    }

    // ---- Tools strip: a second copy makes the loop seamless; constant speed at any width ----
    var track = header.querySelector(".hero-marquee__track");
    if (track && track.firstElementChild) {
        var group = track.firstElementChild;
        var copy = group.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        track.appendChild(copy);
        var setSpeed = function () {
            var width = group.getBoundingClientRect().width;
            if (width) track.style.setProperty("--marquee-dur", (width / 36).toFixed(1) + "s");
        };
        setSpeed();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(setSpeed);
        window.addEventListener("resize", setSpeed);
    }

    // ---- Moving between the home screen and the top bar ----
    // The name and the menu glide to their new place (measure, switch, play back);
    // everything else on the home screen fades out first and rises back in after.
    var navList = header.querySelector(".nav-menu ul");
    var running = [];
    var leaving = 0;
    var enterTimer = 0;

    function rectOf(el) {
        return el && el.getClientRects().length ? el.getBoundingClientRect() : null;
    }

    function firstNavItem() {
        return navList ? navList.firstElementChild : null;
    }

    function glide(el, measured, first, withScale) {
        if (!el || !first) return;
        var last = rectOf(measured);
        if (!last || !last.width) return;
        var dx = first.left - last.left;
        var dy = first.top - last.top;
        var s = withScale ? first.width / last.width : 1;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.01) return;
        running.push(el.animate([
            { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" },
            { transform: "none" }
        ], { duration: 560, easing: EASE_IN_OUT }));
    }

    function stopGlides() {
        running.forEach(function (a) { a.cancel(); });
        running = [];
    }

    function canGlide() {
        return !reduce && nameLink && typeof nameLink.animate === "function";
    }

    function morph(apply) {
        var nameFirst = rectOf(nameLink);
        var navFirst = rectOf(firstNavItem());
        stopGlides();
        apply();
        glide(nameLink, nameLink, nameFirst, true);
        glide(navList, firstNavItem(), navFirst, false);
    }

    function riseIn() {
        header.classList.remove("hero-entering");
        void header.offsetWidth;   // restart the entrance if it was still playing
        header.classList.add("hero-entering");
        clearTimeout(enterTimer);
        enterTimer = setTimeout(function () {
            header.classList.remove("hero-entering");
        }, 1100);
    }

    GJ.hero = {
        // home screen -> top bar
        toBar: function (apply) {
            if (header.classList.contains("header-top")) {
                apply();
                return;
            }
            if (leaving) return;   // already on its way
            resetMagnets();
            if (!canGlide()) {
                apply();
                return;
            }
            header.classList.add("hero-leaving");
            leaving = setTimeout(function () {
                leaving = 0;
                morph(apply);
                header.classList.remove("hero-leaving");
            }, 140);
        },
        // top bar -> home screen
        toHero: function (apply) {
            if (leaving) {
                // changed course before the bar appeared
                clearTimeout(leaving);
                leaving = 0;
                header.classList.remove("hero-leaving");
                apply();
                return;
            }
            if (!header.classList.contains("header-top")) {
                apply();
                return;
            }
            if (canGlide()) morph(apply);
            else apply();
            riseIn();
        },
        isLeaving: function () {
            return !!leaving;
        }
    };
})();
