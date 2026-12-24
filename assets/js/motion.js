/* Section motion:
   - Resume: the timeline draws itself as you read down it, lighting each stop
   - Skills: every tool orbits as a small world; the group in focus swings to the outside
   - Contact: a paper plane takes off when a message has really been sent
   Skipped for visitors who prefer reduced motion: the page is complete without it. */
(function () {
    "use strict";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var TAU = Math.PI * 2;
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function list(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

    // ---- Resume: the line fills to where you are reading ----
    (function () {
        var section = document.getElementById("resume");
        if (!section) return;
        var stops = list(".resume-item", section).map(function (item) {
            var rail = document.createElement("span");
            rail.className = "rail";
            rail.setAttribute("aria-hidden", "true");
            item.appendChild(rail);
            return { item: item, rail: rail };
        });
        section.classList.add("has-rail");
        var queued = false;

        function update() {
            queued = false;
            if (!section.classList.contains("section-show")) return;
            var vh = window.innerHeight;
            var room = document.documentElement.scrollHeight - vh;
            var progress = room > 0 ? clamp(window.scrollY / room) : 1;
            // starts part way down the screen and reaches the bottom at the end of the page
            var reading = vh * (0.45 + 0.55 * progress);
            var rects = stops.map(function (s) { return s.item.getBoundingClientRect(); });
            stops.forEach(function (s, i) {
                var r = rects[i];
                var t = r.height ? clamp((reading - r.top) / r.height) : 0;
                s.rail.style.transform = "scaleY(" + t.toFixed(4) + ")";
                s.item.classList.toggle("is-lit", reading > r.top + 6);
            });
        }
        function queue() {
            if (!queued) { queued = true; requestAnimationFrame(update); }
        }
        window.addEventListener("scroll", queue, { passive: true });
        window.addEventListener("resize", queue);
        // the section is opened from the menu, without a scroll
        new MutationObserver(queue).observe(section, { attributes: true, attributeFilter: ["class"] });
        queue();
    })();

    // ---- Skills: six orbits ----
    (function () {
        var grid = document.querySelector(".skills-content");
        if (!grid || !("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;
        var canvas = document.createElement("canvas");
        var c = canvas.getContext && canvas.getContext("2d");
        if (!c) return;
        canvas.className = "orbits";
        canvas.setAttribute("aria-hidden", "true");   // the same skills are listed right below

        var groups = list(":scope > div", grid).map(function (el, i) {
            return {
                el: el,
                name: el.querySelector(".skill-group").textContent.trim(),
                rank: i,            // eased position: 0 is the outside orbit
                focus: 0,
                turn: i * 1.1,
                tools: el.querySelector("p").textContent.split(",").map(function (t) {
                    return { name: t.replace(/\(.*?\)/g, "").trim(), show: 0 };
                }).filter(function (t) { return t.name; })
            };
        });
        if (!groups.length) return;
        grid.parentNode.insertBefore(canvas, grid);

        var W = 0, H = 0, active = 0, held = false, changed = 0, on = false, running = false, last = 0;

        function choose(i) {
            active = i;
            changed = performance.now();
            groups.forEach(function (g, k) { g.el.classList.toggle("is-focus", k === i); });
        }
        groups.forEach(function (g, i) {
            g.el.addEventListener("pointerenter", function () { held = true; choose(i); });
            g.el.addEventListener("pointerleave", function () { held = false; changed = performance.now(); });
        });

        function size() {
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function draw(now) {
            var dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (!held && now - changed > 4200) choose((active + 1) % groups.length);
            var ease = 1 - Math.exp(-dt * 5), n = groups.length;
            var cx = W / 2, cy = H / 2, small = W < 520;
            var outX = W / 2 - (small ? 34 : 70), outY = H / 2 - 32;
            var inX = small ? 88 : 128, inY = small ? 30 : 34;
            c.clearRect(0, 0, W, H);

            var labels = [], worlds = [];
            groups.forEach(function (g, i) {
                // the focused group takes the outside; the rest keep their order inside it
                var place = i === active ? 0 : i < active ? i + 1 : i;
                g.rank += (place - g.rank) * ease;
                g.focus += ((i === active ? 1 : 0) - g.focus) * ease;
                g.turn += dt * (0.09 + g.rank * 0.05);
                var k = 1 - g.rank / (n - 1);
                var rx = inX + (outX - inX) * k, ry = inY + (outY - inY) * k;
                c.beginPath();
                c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
                c.lineWidth = 1 + g.focus * 0.4;
                c.strokeStyle = "rgba(24,210,110," + (0.13 + g.focus * 0.5).toFixed(3) + ")";
                c.stroke();
                g.tools.forEach(function (tool, j) {
                    var a = g.turn + j / g.tools.length * TAU;
                    var w = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, near: (Math.sin(a) + 1) / 2, f: g.focus };
                    worlds.push(w);
                    labels.push({ tool: tool, w: w, want: i === active && g.focus > 0.55 });
                });
            });

            worlds.sort(function (p, q) { return p.near - q.near; }).forEach(function (w) {
                var r = 1.5 + w.near * 1.3 + w.f * (1.6 + w.near * 1.6);
                if (w.f > 0.05) {
                    c.fillStyle = "rgba(24,210,110," + (w.f * (0.55 + w.near * 0.45)).toFixed(3) + ")";
                    c.beginPath();
                    c.arc(w.x, w.y, r, 0, TAU);
                    c.fill();
                }
                if (w.f < 0.95) {
                    c.fillStyle = "rgba(242,245,243," + ((1 - w.f) * (0.22 + w.near * 0.4)).toFixed(3) + ")";
                    c.beginPath();
                    c.arc(w.x, w.y, r, 0, TAU);
                    c.fill();
                }
            });

            // Names sit outside their orbit. Where two would touch, the nearer one wins.
            c.font = "600 " + (small ? 11.5 : 13) + "px 'Open Sans', sans-serif";
            c.textBaseline = "middle";
            c.textAlign = "center";
            var placed = [];
            labels.sort(function (p, q) {
                return (q.w.near + (q.tool.show > 0.5 ? 0.35 : 0)) - (p.w.near + (p.tool.show > 0.5 ? 0.35 : 0));
            }).forEach(function (l) {
                var fits = false, half = 0, x = 0, y = 0;
                if (l.want || l.tool.show > 0.02) {
                    half = c.measureText(l.tool.name).width / 2;
                    x = Math.max(half + 2, Math.min(W - half - 2, l.w.x));
                    y = l.w.y + (l.w.near * 2 - 1) * 9 + (l.w.near >= 0.5 ? 9 : -9);
                }
                if (l.want) {
                    fits = placed.every(function (b) { return Math.abs(b.x - x) > b.half + half + 10 || Math.abs(b.y - y) > 17; });
                    if (fits) placed.push({ x: x, y: y, half: half });
                }
                l.tool.show += ((fits ? 1 : 0) - l.tool.show) * (1 - Math.exp(-dt * (fits ? 7 : 14)));
                if (l.tool.show > 0.02) {
                    c.fillStyle = "rgba(242,245,243," + (l.tool.show * (0.62 + l.w.near * 0.38)).toFixed(3) + ")";
                    c.fillText(l.tool.name, x, y);
                }
            });

            // The focused group's name at the centre
            c.font = "600 " + (small ? 14 : 18) + "px Poppins, sans-serif";
            groups.forEach(function (g) {
                if (g.focus < 0.5) return;
                c.fillStyle = "rgba(255,255,255," + clamp((g.focus - 0.5) * 2).toFixed(3) + ")";
                c.fillText(g.name, cx, cy + (1 - g.focus) * 10);
            });
        }

        function loop(now) {
            if (!on) { running = false; return; }
            draw(now);
            requestAnimationFrame(loop);
        }
        new ResizeObserver(function () { if (canvas.clientWidth) size(); }).observe(canvas);
        new IntersectionObserver(function (entries) {
            on = entries[entries.length - 1].isIntersecting;
            if (on && !running) {
                running = true;
                last = performance.now();
                changed = last;
                size();
                requestAnimationFrame(loop);
            }
        }).observe(canvas);
        choose(0);
    })();

    // ---- Contact: a paper plane carries the message off ----
    // validate.js sends this event only after the mail service confirms
    document.addEventListener("gj:message-sent", function () {
        var button = document.querySelector("#contact-form button[type='submit']");
        if (!button || !button.animate) return;
        var r = button.getBoundingClientRect();
        var plane = document.createElement("span");
        plane.className = "plane";
        plane.setAttribute("aria-hidden", "true");
        plane.innerHTML = '<svg viewBox="0 0 48 48"><path d="M4 23 44 5 31 42 21 29z"/><path d="M44 5 21 29v12l6-7"/></svg>';
        plane.style.left = r.left + r.width / 2 - 20 + "px";
        plane.style.top = r.top + r.height / 2 - 20 + "px";
        document.body.appendChild(plane);

        // a dip, a loop, then away over the top right
        var out = window.innerWidth - r.left + 80, up = r.top + 120, frames = [], i, prev = null;
        for (i = 0; i <= 40; i++) {
            var t = i / 40, loopT = clamp((t - 0.2) / 0.42), size = Math.min(70, window.innerWidth * 0.12);
            var x = out * (0.18 * t + 0.82 * Math.pow(t, 2.6)) + Math.sin(loopT * TAU) * size;
            var y = 16 * Math.sin(clamp(t / 0.2) * Math.PI) - up * (0.2 * t + 0.8 * Math.pow(t, 2.4)) - (1 - Math.cos(loopT * TAU)) * size * 0.8;
            frames.push({ x: x, y: y });
        }
        var turn = 0;
        var keys = frames.map(function (f, k) {
            var a = frames[Math.max(0, k - 1)], b = frames[Math.min(40, k + 1)];
            var angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
            if (prev !== null) {
                while (angle - prev > 180) angle -= 360;
                while (angle - prev < -180) angle += 360;
            }
            prev = turn = angle;
            var s = k < 4 ? 0.5 + k * 0.125 : 1 - (k / 40) * 0.25;
            // the drawing points up and to the right, 42 degrees above level
            return { transform: "translate(" + f.x.toFixed(1) + "px," + f.y.toFixed(1) + "px) rotate(" + (turn + 42).toFixed(1) + "deg) scale(" + s + ")", opacity: k === 0 ? 0 : 1 };
        });
        plane.animate(keys, { duration: 1900, easing: "linear", fill: "forwards" }).onfinish = function () { plane.remove(); };
    });
})();
