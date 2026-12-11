/* Cosmos: a living starfield over the galaxy background.
   Three depths of stars drift and twinkle, and now and then a shooting star crosses the sky. Static for
   visitors who prefer reduced motion; paused while the tab is hidden. */
(function () {
    "use strict";

    var canvas = document.getElementById("cosmos");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, stars = [], meteors = [];
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var nextMeteor = 0, last = 0, running = true;

    // depth: drift speed, size, parallax strength, share of the star count
    var LAYERS = [
        { speed: 0.004, size: [0.4, 0.9], parallax: 4, share: 0.6 },
        { speed: 0.009, size: [0.7, 1.3], parallax: 10, share: 0.3 },
        { speed: 0.016, size: [1.1, 1.8], parallax: 18, share: 0.1 }
    ];
    var GREEN = "24, 210, 110";

    function rand(a, b) { return a + Math.random() * (b - a); }

    function build() {
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + "px";
        canvas.style.height = h + "px";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // when the 3D starfield is on the page this canvas only draws shooting stars
        var total = document.getElementById("starfield") ? 0 : Math.min(420, Math.round((w * h) / 5200));
        stars = [];
        LAYERS.forEach(function (layer, depth) {
            var n = Math.round(total * layer.share);
            for (var i = 0; i < n; i++) {
                stars.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    r: rand(layer.size[0], layer.size[1]),
                    depth: depth,
                    base: rand(0.35, 0.95),
                    phase: Math.random() * Math.PI * 2,
                    rate: rand(0.0006, 0.0022),
                    // about one star in fourteen carries the site's green
                    green: Math.random() < 0.07
                });
            }
        });
    }

    function spawnMeteor(now) {
        var fromLeft = Math.random() < 0.5;
        var angle = rand(0.35, 0.6);
        var speed = rand(0.9, 1.4);
        meteors.push({
            x: fromLeft ? rand(-0.1, 0.5) * w : rand(0.5, 1.1) * w,
            y: rand(-0.05, 0.35) * h,
            vx: (fromLeft ? 1 : -1) * Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            ttl: rand(900, 1400),
            len: rand(90, 170)
        });
        nextMeteor = now + rand(5000, 11000);
    }

    function draw(now, dt) {
        ctx.clearRect(0, 0, w, h);

        pointer.x += (pointer.tx - pointer.x) * 0.04;
        pointer.y += (pointer.ty - pointer.y) * 0.04;

        for (var i = 0; i < stars.length; i++) {
            var s = stars[i];
            var layer = LAYERS[s.depth];
            if (!reduceMotion) {
                s.x -= layer.speed * dt;
                if (s.x < -2) s.x = w + 2;
            }
            var tw = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(s.phase + now * s.rate);
            var a = s.base * tw;
            var px = s.x + pointer.x * layer.parallax;
            var py = s.y + pointer.y * layer.parallax;

            ctx.beginPath();
            ctx.arc(px, py, s.r, 0, Math.PI * 2);
            ctx.fillStyle = s.green ? "rgba(" + GREEN + "," + a + ")" : "rgba(235, 242, 255," + a + ")";
            ctx.fill();

            if (s.depth === 2 && a > 0.75) {
                // soft halo on the brightest near stars
                ctx.beginPath();
                ctx.arc(px, py, s.r * 3, 0, Math.PI * 2);
                ctx.fillStyle = s.green ? "rgba(" + GREEN + ",0.08)" : "rgba(235, 242, 255, 0.06)";
                ctx.fill();
            }
        }

        if (reduceMotion) return;

        if (now > nextMeteor) spawnMeteor(now);
        for (var m = meteors.length - 1; m >= 0; m--) {
            var mt = meteors[m];
            mt.life += dt;
            mt.x += mt.vx * dt;
            mt.y += mt.vy * dt;
            var t = mt.life / mt.ttl;
            if (t >= 1) { meteors.splice(m, 1); continue; }
            var fade = Math.sin(Math.PI * t);
            var norm = Math.hypot(mt.vx, mt.vy);
            var tailX = mt.x - (mt.vx / norm) * mt.len;
            var tailY = mt.y - (mt.vy / norm) * mt.len;
            var grad = ctx.createLinearGradient(mt.x, mt.y, tailX, tailY);
            grad.addColorStop(0, "rgba(255, 255, 255," + 0.9 * fade + ")");
            grad.addColorStop(0.25, "rgba(" + GREEN + "," + 0.5 * fade + ")");
            grad.addColorStop(1, "rgba(" + GREEN + ",0)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(mt.x, mt.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
        }
    }

    function frame(now) {
        if (!running) return;
        var dt = last ? Math.min(now - last, 50) : 16;
        last = now;
        draw(now, dt);
        window.requestAnimationFrame(frame);
    }

    function start() {
        if (reduceMotion) { draw(0, 0); return; }
        running = true;
        last = 0;
        window.requestAnimationFrame(frame);
    }

    var resizeTimer;
    window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            build();
            if (reduceMotion) draw(0, 0);
        }, 150);
    });


    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            running = false;
        } else if (!reduceMotion) {
            start();
        }
    });

    build();
    // the first one waits until the intro has finished
    nextMeteor = performance.now() + 7000;
    start();
})();
