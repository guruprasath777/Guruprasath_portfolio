/* Motion graphics for the project cards.
   Each project gets a small looping drawing of what it does, on a 320 x 180 stage.
   - One loop drives them all, and only the scenes on screen are drawn.
   - Reduced motion: each scene is drawn once, at its most telling moment.
   - If this file doesn't load, the cards keep their icons. */
(function () {
    "use strict";

    var W = 320, H = 180, TAU = Math.PI * 2;
    var GREEN = "24,210,110", INK = "242,245,243", RED = "255,107,87";
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var c;   // the canvas context being drawn to

    // ---- Timing ----
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function seg(p, a, b) { return clamp((p - a) / (b - a)); }
    function out(t) { return 1 - Math.pow(1 - t, 4); }
    function inOut(t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
    function mix(a, b, t) { return a + (b - a) * t; }
    function rand(n) { var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
    // Fades the ends of a loop so the restart never jumps
    function ends(p) { return Math.min(seg(p, 0, 0.05), 1 - seg(p, 0.95, 1)); }

    // ---- Drawing ----
    function stroke(rgb, a, w) { c.strokeStyle = "rgba(" + rgb + "," + a + ")"; c.lineWidth = w || 1; }
    function fill(rgb, a) { c.fillStyle = "rgba(" + rgb + "," + a + ")"; }
    function line(x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    function dot(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    function ring(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
    function path(points, close) {
        c.beginPath();
        points.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
        if (close) c.closePath();
    }
    function box(x, y, w, h, r) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }
    function text(s, x, y, rgb, a, size, align) {
        c.font = "500 " + (size || 10) + "px 'JetBrains Mono', monospace";
        c.textAlign = align || "left";
        c.textBaseline = "middle";
        fill(rgb, a);
        c.fillText(s, x, y);
    }
    // The four corners of a detection box
    function corners(x, y, w, h, k) {
        [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (q) {
            c.beginPath();
            c.moveTo(q[0] + q[2] * k, q[1]);
            c.lineTo(q[0], q[1]);
            c.lineTo(q[0], q[1] + q[3] * k);
            c.stroke();
        });
    }
    function tag(s, x, y, rgb, a) {
        c.font = "500 9px 'JetBrains Mono', monospace";
        var w = c.measureText(s).width + 10;
        fill(rgb, a);
        c.fillRect(x, y - 14, w, 14);
        text(s, x + 5, y - 6.5, "4,20,11", a, 9);
    }
    // A tick that draws itself
    function tick(x, y, s, t) {
        if (t <= 0) return;
        var a = [x - s, y], b = [x - s * 0.25, y + s * 0.7], d = [x + s, y - s * 0.7];
        var t1 = clamp(t / 0.35), t2 = clamp((t - 0.35) / 0.65);
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(mix(a[0], b[0], t1), mix(a[1], b[1], t1));
        if (t2 > 0) c.lineTo(mix(b[0], d[0], t2), mix(b[1], d[1], t2));
        c.stroke();
    }
    // Draws only the first part (t, 0 to 1) of a line through points
    function trace(points, t) {
        var total = 0, i, len = [];
        for (i = 1; i < points.length; i++) {
            len[i] = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
            total += len[i];
        }
        var left = total * t;
        c.beginPath();
        c.moveTo(points[0][0], points[0][1]);
        for (i = 1; i < points.length && left > 0; i++) {
            var k = Math.min(1, left / len[i]);
            c.lineTo(mix(points[i - 1][0], points[i][0], k), mix(points[i - 1][1], points[i][1], k));
            left -= len[i];
        }
        c.stroke();
    }

    // ---- A head made of landmarks, shared by the two face projects ----
    // x and y run from -1 to 1 across the front of the face
    function headPoint(x, y, yaw, cx, cy, s) {
        var z = Math.sqrt(Math.max(0, 1 - x * x - y * y * 0.8));
        var jaw = 1 - 0.3 * Math.pow(Math.max(0, y), 1.6);
        if (Math.abs(x) < 0.16 && y > -0.2 && y < 0.24) z += 0.22 * (y + 0.2) * (1 - Math.abs(x) / 0.16);
        return [cx + (x * jaw * Math.cos(yaw) + z * Math.sin(yaw)) * s * 0.78, cy + y * s, z * Math.cos(yaw) - x * Math.sin(yaw)];
    }
    var MESH = (function () {
        var rows = [], r, i, n;
        for (r = 0; r <= 8; r++) {
            var y = -0.93 + r * 0.2325, half = Math.sqrt(Math.max(0, 1 - y * y));
            var row = [];
            n = 9;
            for (i = 0; i < n; i++) row.push([(-1 + 2 * i / (n - 1)) * half * 0.98, y]);
            rows.push(row);
        }
        return rows;
    })();
    var EYE = [[-0.15, 0], [-0.08, -0.06], [0.02, -0.07], [0.11, -0.03], [0.15, 0.01], [0.08, 0.05], [-0.03, 0.06], [-0.1, 0.04]];
    var LIP_TOP = [[-0.28, 0.5], [-0.12, 0.44], [0, 0.465], [0.12, 0.44], [0.28, 0.5], [0.12, 0.505], [0, 0.515], [-0.12, 0.505]];
    var LIP_LOW = [[-0.28, 0.5], [-0.12, 0.515], [0, 0.525], [0.12, 0.515], [0.28, 0.5], [0.15, 0.595], [0, 0.625], [-0.15, 0.595]];

    function features(at, open, alpha) {
        [-1, 1].forEach(function (side) {
            stroke(INK, 0.85 * alpha, 1.3);
            path(EYE.map(function (q) { return at(side * 0.36 + q[0], -0.12 + q[1] * open); }), true);
            c.stroke();
            if (open > 0.4) {
                fill(GREEN, alpha);
                var p = at(side * 0.36, -0.125);
                dot(p[0], p[1], 2.2);
            }
            stroke(INK, 0.6 * alpha, 1.6);
            path([[0.17, -0.27], [0.36, -0.35], [0.56, -0.29]].map(function (q) { return at(side * q[0], q[1]); }));
            c.stroke();
        });
        stroke(INK, 0.5 * alpha, 1.2);
        path([[-0.02, -0.12], [-0.05, 0.12], [-0.13, 0.22], [0, 0.27], [0.13, 0.22]].map(function (q) { return at(q[0], q[1]); }));
        c.stroke();
    }
    function mesh(at, alpha, upTo) {
        MESH.forEach(function (row, r) {
            var next = MESH[r + 1];
            row.forEach(function (q, i) {
                if (q[1] > upTo) return;
                var a = at(q[0], q[1]);
                stroke(GREEN, 0.34 * alpha, 0.8);
                if (row[i + 1]) { var b = at(row[i + 1][0], row[i + 1][1]); line(a[0], a[1], b[0], b[1]); }
                if (next && next[0][1] <= upTo) {
                    var d = at(next[i][0], next[i][1]);
                    line(a[0], a[1], d[0], d[1]);
                    if (row[i + 1]) { var e = at(next[i + 1][0], next[i + 1][1]); line(a[0], a[1], e[0], e[1]); }
                }
            });
        });
    }

    var SCENES = {};

    // Face Attendance: scan the face, ask for a blink, mark present
    SCENES.face = { time: 6.5, still: 0.84, draw: function (p) {
        var a = ends(p), yaw = Math.sin(p * TAU) * 0.16, s = 66;
        var at = function (x, y) { return headPoint(x, y, yaw, 160, 92, s); };
        var scan = inOut(seg(p, 0.06, 0.38)), blink = seg(p, 0.46, 0.56), done = out(seg(p, 0.66, 0.74));
        var open = 1 - Math.sin(blink * Math.PI) * 0.95;
        mesh(at, a * (0.55 + 0.45 * done), mix(-1.1, 1.1, scan));
        c.save();   // the scan line uncovers the features as it passes
        c.beginPath();
        c.rect(80, 0, 160, mix(20, 166, scan));
        c.clip();
        features(at, open, a);
        stroke(INK, 0.7 * a, 1.4);
        path([[-0.24, 0.5], [-0.1, 0.53 + done * 0.03], [0.1, 0.53 + done * 0.03], [0.24, 0.5]].map(function (q) { return at(q[0], q[1]); }));
        c.stroke();
        c.restore();
        if (scan > 0 && scan < 1) {
            var y = mix(20, 166, scan), g = c.createLinearGradient(0, y - 26, 0, y);
            g.addColorStop(0, "rgba(" + GREEN + ",0)");
            g.addColorStop(1, "rgba(" + GREEN + ",0.22)");
            c.fillStyle = g;
            c.fillRect(92, y - 26, 136, 26);
            stroke(GREEN, 0.95, 1.4);
            line(92, y, 228, y);
        }
        var grow = mix(6, 0, done);
        stroke(done > 0 ? GREEN : INK, (done > 0 ? 1 : 0.5) * a, 1.8);
        corners(92 - grow, 18 - grow, 136 + grow * 2, 148 + grow * 2, 15);
        var step = p < 0.42 ? "scan" : p < 0.66 ? "blink" : "present";
        ["scan", "blink", "present"].forEach(function (s2, i) {
            var on = s2 === step, past = ["scan", "blink", "present"].indexOf(step) > i;
            text(s2, 18, 66 + i * 24, on || past ? GREEN : INK, (on ? 1 : past ? 0.6 : 0.4) * a, 10);
        });
        if (done > 0) {
            fill(GREEN, a * done);
            dot(268, 92, 19 * done);
            stroke("4,20,11", a, 2.6);
            tick(268, 92, 7.5, seg(p, 0.7, 0.78));
        }
    } };

    // Inspectra: parts pass a camera on a conveyor; the scratched one is caught
    SCENES.inspect = { time: 7.2, still: 0.5, draw: function (p) {
        var gap = 108, shift = p * gap * 3, i;
        stroke(INK, 0.35, 1);
        line(0, 138, W, 138);
        line(0, 154, W, 154);
        for (i = -1; i < 17; i++) {
            var rx = i * 22 + (shift % 22);
            ring(rx, 146, 5.5);
            line(rx, 146, rx + Math.cos(shift / 5.5) * 5.5, 146 + Math.sin(shift / 5.5) * 5.5);
        }
        // camera and its cone
        stroke(INK, 0.7, 1.3);
        c.strokeRect(147, 10, 26, 15);
        c.strokeRect(154, 25, 12, 6);
        var cone = c.createLinearGradient(0, 31, 0, 138);
        cone.addColorStop(0, "rgba(" + GREEN + ",0.26)");
        cone.addColorStop(1, "rgba(" + GREEN + ",0.03)");
        c.fillStyle = cone;
        path([[155, 32], [165, 32], [206, 138], [114, 138]], true);
        c.fill();
        for (i = -3; i < 4; i++) {
            var x = 52 + i * gap + shift, y = 103, bad = ((i % 3) + 3) % 3 === 2;
            if (x < -50 || x > W + 50) continue;
            stroke(INK, 0.85, 1.5);
            c.beginPath();
            for (var k = 0; k <= 48; k++) {
                var ang = k / 48 * TAU, rr = (k % 6) < 3 ? 32 : 27.5;
                c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
            }
            c.closePath();
            fill("16,22,19", 0.9);
            c.fill();
            c.stroke();
            ring(x, y, 9);
            stroke(INK, 0.35, 1);
            ring(x, y, 20);
            var seen = seg(x, 142, 164);
            if (bad) {
                stroke(RED, 0.95, 1.8);
                path([[x + 9, y - 17], [x + 14, y - 11], [x + 12, y - 7], [x + 19, y]]);
                c.stroke();
            }
            if (seen > 0) {
                var g = mix(12, 0, out(seen)), col = bad ? RED : GREEN;
                stroke(col, out(seen), 1.6);
                if (bad) {
                    corners(x + 2 - g, y - 24 - g, 24 + g * 2, 30 + g * 2, 6);
                    tag("defect", x + 2 - g, y - 27 - g, RED, out(seen));
                } else {
                    corners(x - 38 - g, y - 38 - g, 76 + g * 2, 76 + g * 2, 9);
                    tick(x + 30, y - 30, 4, seen);
                }
            }
        }
    } };

    // Human Intrusion: someone walks into the marked area and the alarm fires
    SCENES.intrusion = { time: 7, still: 0.52, draw: function (p) {
        var x = mix(-24, W + 24, p), inside = x > 126 && x < 252;
        var beat = 0.5 + 0.5 * Math.sin(p * 7 * TAU * 2), i;
        stroke(INK, 0.16, 1);
        line(0, 86, W, 86);
        for (i = -4; i <= 12; i++) line(160 + (i - 4) * 17, 86, 160 + (i - 4) * 62, H);
        [100, 121, 150].forEach(function (y) { line(0, y, W, y); });
        // the restricted area, on the floor
        var zone = [[142, 104], [238, 104], [274, 160], [118, 160]], col = inside ? RED : GREEN;
        path(zone, true);
        fill(col, inside ? 0.1 + beat * 0.12 : 0.07);
        c.fill();
        c.save();
        c.clip();
        stroke(col, 0.3, 1);
        for (i = 0; i < 22; i++) line(90 + i * 11, 162, 124 + i * 11, 102);
        c.restore();
        stroke(col, 0.95, 1.5);
        c.setLineDash([6, 4]);
        c.lineDashOffset = -p * 80;
        path(zone, true);
        c.stroke();
        c.setLineDash([]);
        // walking figure
        var ph = p * 9 * TAU, foot = 142, hip = foot - 38, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 2;
        hip -= bob;
        c.lineCap = "round";
        stroke(INK, 0.95, 3.4);
        [sw, -sw].forEach(function (k) {
            var kneeX = x + k * 8 + 2, lift = Math.max(0, Math.cos(ph) * (k === sw ? 1 : -1)) * 6;
            path([[x, hip], [kneeX, hip + 19], [x + k * 14 - (lift ? 3 : 0), foot - lift]]);
            c.stroke();
            path([[x, hip - 27], [x - k * 7, hip - 14], [x - k * 10 + 4, hip - 3]]);
            c.stroke();
        });
        stroke(INK, 0.95, 4.6);
        line(x, hip, x + 1, hip - 27);
        fill(INK, 0.95);
        dot(x + 2, hip - 38, 6.4);
        c.lineCap = "butt";
        stroke(col, 1, 1.6);
        corners(x - 23, hip - 50, 46, 94, 9);
        tag("person", x - 23.8, hip - 50, col, 1);
        // the Arduino alarm light
        stroke(INK, 0.5, 1.2);
        box(14, 9, 58, 22, 4);
        c.stroke();
        for (i = 0; i < 7; i++) line(21 + i * 7.3, 31, 21 + i * 7.3, 35);
        fill(inside ? RED : INK, inside ? 0.4 + beat * 0.6 : 0.25);
        dot(27, 20, 4.6);
        text(inside ? "alert" : "idle", 38, 20.5, inside ? RED : INK, inside ? 1 : 0.55, 9.5);
    } };

    // Dimension measurement: edges are traced, then measured against the ruler
    SCENES.measure = { time: 6.5, still: 0.8, draw: function (p) {
        var a = ends(p), t = inOut(seg(p, 0.06, 0.42)), m1 = out(seg(p, 0.44, 0.58)), m2 = out(seg(p, 0.52, 0.66)), m3 = out(seg(p, 0.6, 0.72));
        var i, part = [[88, 46], [196, 46], [196, 80], [140, 80], [140, 126], [88, 126], [88, 46]];
        path(part, true);
        fill(INK, 0.06 * a);
        c.fill();
        stroke(INK, 0.22 * a, 1);
        c.stroke();
        stroke(GREEN, a, 2);
        c.lineJoin = "round";
        trace(part, t);
        stroke(INK, 0.3 * a, 1);
        ring(170, 63, 9);
        stroke(GREEN, a, 2);
        c.beginPath();
        c.arc(170, 63, 9, -Math.PI / 2, -Math.PI / 2 + TAU * seg(t, 0.4, 0.8));
        c.stroke();
        if (t > 0) part.slice(0, 6).forEach(function (q, k) {
            var on = out(seg(t, k / 6, k / 6 + 0.12));
            fill(INK, a * on);
            c.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5);
        });
        function dim(x1, y1, x2, y2, k, label, lx, ly, align) {
            if (k <= 0) return;
            var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, v = x1 === x2;
            stroke(INK, 0.8 * a * k, 1);
            var ax = mix(mx, x1, k), ay = mix(my, y1, k), bx = mix(mx, x2, k), by = mix(my, y2, k);
            line(ax, ay, bx, by);
            [[ax, ay], [bx, by]].forEach(function (q) { if (v) line(q[0] - 4, q[1], q[0] + 4, q[1]); else line(q[0], q[1] - 4, q[0], q[1] + 4); });
            text((label * k).toFixed(1) + " mm", lx, ly, INK, a * k, 10.5, align);
        }
        dim(88, 32, 196, 32, m1, 54, 142, 20, "center");
        dim(72, 46, 72, 126, m2, 40, 62, 86, "right");
        dim(210, 46, 210, 80, m3, 17, 220, 63, "left");
        // ruler
        stroke(INK, 0.5, 1);
        c.strokeRect(24, 148, 272, 19);
        for (i = 1; i < 54; i++) {
            var on = i * 5 + 24 >= 88 && i * 5 + 24 <= 196 && m1 > 0;
            stroke(on ? GREEN : INK, on ? mix(0.45, 1, m1 * a) : 0.45, 1);
            line(24 + i * 5, 148, 24 + i * 5, 148 + (i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 4.5));
        }
    } };

    // PuberVoice: a voice becomes MFCC features, then a class
    SCENES.voice = { time: 6, still: 0.86, draw: function (p) {
        var i, r, n = 34, a = ends(p), sweep = seg(p, 0.05, 0.7), res = out(seg(p, 0.72, 0.84));
        for (i = 0; i < n; i++) {
            var env = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.42 + 0.6) * Math.cos(i * 0.17));
            var h = 4 + env * 46 * (0.55 + 0.45 * Math.sin(p * TAU * 6 + i * 0.9));
            var past = i / n < sweep;
            fill(past ? GREEN : INK, past ? 0.95 : 0.3);
            box(24 + i * 8, 48 - h / 2, 4, h, 2);
            c.fill();
        }
        stroke(INK, 0.7 * a, 1);
        if (sweep < 1) line(22 + sweep * n * 8, 14, 22 + sweep * n * 8, 136);
        for (i = 0; i < n; i++) for (r = 0; r < 6; r++) {
            var on = out(seg(sweep * n, i, i + 1.5)) * a;
            var v = 0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.sin(i * 0.5 + r * 1.1 + rand(i * 6 + r) * 2.4), 1.6);
            fill(GREEN, 0.05 + on * v * 0.8);
            c.fillRect(23 + i * 8, 90 + r * 8, 6.5, 6.5);
        }
        text("mfcc", 24, 158, INK, 0.6, 10);
        if (res > 0) {
            var bw = 112;
            fill(INK, 0.14 * a);
            box(120, 154, bw, 7, 3.5);
            c.fill();
            fill(GREEN, a);
            box(120, 154, Math.max(7, bw * 0.91 * res), 7, 3.5);
            c.fill();
            text(Math.round(91 * res) + "%", 294, 158, GREEN, a, 14, "right");
        }
    } };

    // TryOn AR: the face turns while lip shades change and stay on the lips
    var SHADES = ["214,48,84", "168,32,58", "232,104,96", "150,60,120"];
    SCENES.tryon = { time: 8, still: 0.12, draw: function (p) {
        var yaw = Math.sin(p * TAU) * 0.42, s = 72;
        var at = function (x, y) { return headPoint(x, y, yaw, 134, 92, s); };
        var pos = p * SHADES.length, idx = Math.floor(pos) % SHADES.length, k = out(seg(pos % 1, 0, 0.35));
        var from = SHADES[(idx + SHADES.length - 1) % SHADES.length].split(","), to = SHADES[idx].split(",");
        var shade = from.map(function (v, i) { return Math.round(mix(+v, +to[i], k)); }).join(",");
        mesh(at, 0.85, 2);
        features(at, 1, 1);
        [LIP_TOP, LIP_LOW].forEach(function (lip) {
            path(lip.map(function (q) { return at(q[0], q[1]); }), true);
            fill(shade, 0.95);
            c.fill();
        });
        [LIP_TOP, LIP_LOW].forEach(function (lip) {
            fill(INK, 0.9);
            lip.slice(0, 5).forEach(function (q) { var d = at(q[0], q[1]); dot(d[0], d[1], 1); });
        });
        SHADES.forEach(function (rgb, i) {
            fill(rgb, 1);
            dot(272, 40 + i * 33, 9);
        });
        var prev = (idx + SHADES.length - 1) % SHADES.length;
        stroke(INK, 0.95, 1.6);
        ring(272, 40 + mix(prev, idx, k) * 33, 13.5);
    } };

    // VR safety training: a crane lift inside the headset's view
    SCENES.vr = { time: 9, still: 0.4, draw: function (p) {
        var cam = -0.5 + Math.sin(p * TAU) * 0.2, i;
        function P(x, y, z) {
            var X = x * Math.cos(cam) - z * Math.sin(cam), Z = x * Math.sin(cam) + z * Math.cos(cam) + 9;
            var f = 235 / Z;
            return [150 + X * f, 38 + (4 - y) * f];
        }
        function seg3(a, b) { var q = P.apply(null, a), r = P.apply(null, b); line(q[0], q[1], r[0], r[1]); }
        function cube(x, y, z, sx, sy, sz) {
            var v = [];
            for (var n = 0; n < 8; n++) v.push([x + (n & 1 ? sx : -sx), y + (n & 2 ? sy * 2 : 0), z + (n & 4 ? sz : -sz)]);
            [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { seg3(v[e[0]], v[e[1]]); });
        }
        c.save();
        box(14, 12, 292, 156, 40);
        c.clip();
        stroke(GREEN, 0.2, 0.8);
        for (i = -4; i <= 4; i++) { seg3([i, 0, -4], [i, 0, 4]); seg3([-4, 0, i], [4, 0, i]); }
        // crane: slew, then hoist, there and back
        var swing = inOut(seg(p, 0.2, 0.42)) - inOut(seg(p, 0.7, 0.92));
        var ang = mix(0.1, 2.4, swing), up = Math.max(out(seg(p, 0.05, 0.2)) - inOut(seg(p, 0.42, 0.56)), out(seg(p, 0.58, 0.7)) - inOut(seg(p, 0.92, 1)));
        up = clamp(up);
        stroke(INK, 0.85, 1.4);
        cube(0, 0, 0, 0.75, 0.3, 0.5);
        cube(0, 0.6, 0, 0.32, 0.3, 0.32);
        var tip = [Math.cos(ang) * 2.5, 3.5, Math.sin(ang) * 2.5], root = [0, 1.2, 0];
        stroke(INK, 0.95, 2.4);
        seg3(root, tip);
        stroke(INK, 0.5, 1);
        seg3([-Math.cos(ang) * 0.4, 1.7, -Math.sin(ang) * 0.4], tip);
        var y = mix(0.05, 1.5, up);
        seg3(tip, [tip[0], y + 0.62, tip[2]]);
        stroke(GREEN, 1, 1.6);
        cube(tip[0], y, tip[2], 0.32, 0.27, 0.32);
        // landing pads
        [0.1, 2.4].forEach(function (g) {
            stroke(GREEN, 0.55, 1.1);
            c.beginPath();
            for (var n = 0; n <= 24; n++) {
                var q = P(Math.cos(g) * 2.5 + Math.cos(n / 24 * TAU) * 0.6, 0, Math.sin(g) * 2.5 + Math.sin(n / 24 * TAU) * 0.6);
                c.lineTo(q[0], q[1]);
            }
            c.stroke();
        });
        c.restore();
        // the lens edge
        stroke(INK, 0.4, 1.4);
        box(14, 12, 292, 156, 40);
        c.stroke();
    } };

    // Unity licensing: a code types in, is checked on the device, and unlocks it
    SCENES.license = { time: 6, still: 0.85, draw: function (p) {
        var a = ends(p), code = "GJ7X-K2PV-90QD", typed = Math.floor(seg(p, 0.08, 0.46) * code.length + 0.001);
        var check = seg(p, 0.5, 0.64), open = out(seg(p, 0.66, 0.76)), i;
        // padlock
        stroke(open > 0 ? GREEN : INK, 0.95 * a, 3);
        c.save();
        c.translate(148, 58 - open * 7);
        c.beginPath();
        c.moveTo(0, 12 + open * 3);
        c.lineTo(0, 0);
        c.arc(12, 0, 12, Math.PI, TAU);
        c.lineTo(24, open > 0 ? 4 : 12);
        c.stroke();
        c.restore();
        box(141, 69, 38, 30, 5);
        fill(open > 0 ? GREEN : INK, (open > 0 ? 1 : 0.16) * a);
        c.fill();
        stroke(open > 0 ? GREEN : INK, 0.95 * a, 1.6);
        c.stroke();
        fill(open > 0 ? "4,20,11" : INK, a);
        dot(160, 82, 3.4);
        c.fillRect(158.8, 83, 2.4, 8);
        // device binding rings
        if (check > 0 && open < 1) for (i = 0; i < 2; i++) {
            var k = clamp(check * 1.4 - i * 0.4);
            stroke(GREEN, (1 - k) * 0.7 * a, 1.2);
            ring(160, 80, 30 + k * 34);
        }
        // the code field
        box(62, 124, 196, 32, 6);
        fill(INK, 0.05 * a);
        c.fill();
        stroke(open > 0 ? GREEN : INK, (open > 0 ? 1 : 0.35) * a, 1.3);
        c.stroke();
        for (i = 0; i < code.length; i++) {
            var x = 82 + i * 12;
            if (i < typed) text(code.charAt(i), x, 140.5, code.charAt(i) === "-" ? INK : open > 0 ? GREEN : INK, a, 14, "center");
            else if (code.charAt(i) !== "-") { fill(INK, 0.3 * a); c.fillRect(x - 3.5, 147, 7, 1.2); }
        }
        if (typed < code.length && Math.floor(p * 24) % 2) { fill(GREEN, a); c.fillRect(82 + typed * 12 - 5, 132, 1.6, 16); }
    } };

    // Attendance portal: a month of check-ins fills up and the totals follow
    SCENES.portal = { time: 7, still: 0.8, draw: function (p) {
        var a = ends(p), t = seg(p, 0.05, 0.72), i, k, week = [0, 0, 0, 0, 0], n = 25;
        for (i = 0; i < n; i++) {
            var col = i % 5, row = Math.floor(i / 5), x = 26 + col * 27, y = 26 + row * 27;
            var on = out(seg(t * n, i, i + 1.6)), leave = i === 8 || i === 17;
            if (!leave) week[row] += on;
            stroke(INK, 0.22, 1);
            box(x, y, 21, 21, 4);
            c.stroke();
            if (on > 0) {
                var s = mix(0.86, 1, on) * 21, o = (21 - s) / 2;
                box(x + o, y + o, s, s, 4);
                fill(leave ? INK : GREEN, (leave ? 0.14 : 0.2) * on * a);
                c.fill();
                stroke(leave ? INK : GREEN, a * on * (leave ? 0.6 : 1), 1.8);
                if (leave) line(x + 7, y + 10.5, x + 14, y + 10.5);
                else tick(x + 10.5, y + 10.5, 4.4, on);
            }
        }
        for (k = 0; k < 5; k++) {
            var yy = 26 + k * 27;
            fill(INK, 0.1);
            box(182, yy + 7, 112, 7, 3.5);
            c.fill();
            if (week[k] > 0.05) {
                fill(GREEN, a);
                box(182, yy + 7, Math.max(7, 112 * week[k] / 5), 7, 3.5);
                c.fill();
            }
        }
    } };

    // HireHelper: requests find a helper and move across the board
    SCENES.hire = { time: 6.4, still: 0.62, draw: function (p) {
        var a = ends(p), cols = [24, 121, 218], i;
        cols.forEach(function (x) {
            stroke(INK, 0.16, 1);
            box(x - 6, 20, 90, 140, 7);
            c.stroke();
            fill(INK, 0.3);
            box(x + 2, 29, 30, 4, 2);
            c.fill();
        });
        function card(x, y, who, done, lift) {
            c.save();
            c.translate(x + 39, y + 16);
            c.rotate(lift * 0.05);
            box(-39, -16, 78, 32, 5);
            fill("18,25,21", 1);
            c.fill();
            stroke(done > 0 ? GREEN : INK, (0.35 + 0.5 * Math.max(lift, done)) * a, 1.2);
            c.stroke();
            fill(INK, 0.65 * a);
            box(-31, -8, 40, 4, 2);
            c.fill();
            fill(INK, 0.28 * a);
            box(-31, 2, 28, 4, 2);
            c.fill();
            stroke(GREEN, a, 1.3);
            if (done > 0) { stroke(GREEN, a, 2); tick(25, 0, 5, done); }
            else if (who > 0) { fill(GREEN, who * a); dot(25, -4, 3.4 * who); c.beginPath(); c.arc(25, 8, 6.6 * who, Math.PI, TAU); c.fill(); }
            c.restore();
        }
        for (i = 2; i >= 0; i--) {
            var s = i * 0.09;
            var m1 = inOut(seg(p, 0.1 + s, 0.27 + s)), m2 = inOut(seg(p, 0.46 + s, 0.63 + s));
            var x = cols[0] + (cols[1] - cols[0]) * m1 + (cols[2] - cols[1]) * m2;
            var lift = Math.sin(m1 * Math.PI) + Math.sin(m2 * Math.PI);
            card(x, 42 + i * 38 - lift * 4, out(seg(p, 0.25 + s, 0.33 + s)), seg(p, 0.61 + s, 0.68 + s), lift);
        }
    } };

    // Aura LMS: mastery spreads through the topics, one unlocking the next
    var TOPICS = [[36, 124], [92, 88], [98, 156], [156, 124], [160, 66], [222, 94], [224, 158], [282, 126]];
    var LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [3, 5], [4, 5], [3, 6], [5, 7], [6, 7]];
    var ORDER = [0, 0.13, 0.19, 0.31, 0.37, 0.5, 0.56, 0.7];
    SCENES.learn = { time: 8, still: 0.86, draw: function (p) {
        var a = ends(p), drift = function (i) { return [TOPICS[i][0] + Math.sin(p * TAU + i * 1.7) * 2.5, TOPICS[i][1] + Math.cos(p * TAU + i * 2.3) * 2.5]; };
        LINKS.forEach(function (l) {
            var q = drift(l[0]), r = drift(l[1]);
            stroke(INK, 0.2, 1.1);
            line(q[0], q[1], r[0], r[1]);
            var from = Math.max(ORDER[l[0]] + 0.1, ORDER[l[1]] - 0.05), t = inOut(seg(p, from, from + 0.09));
            stroke(GREEN, 0.9 * a, 1.8);
            if (t > 0) trace([q, r], t);
        });
        TOPICS.forEach(function (n, i) {
            var q = drift(i), t = inOut(seg(p, ORDER[i] + 0.04, ORDER[i] + 0.17)), r = i === 7 ? 16 : 12;
            fill("10,15,12", 1);
            dot(q[0], q[1], r);
            stroke(INK, 0.35, 1.4);
            ring(q[0], q[1], r);
            if (t > 0) {
                stroke(GREEN, a, 2.4);
                c.beginPath();
                c.arc(q[0], q[1], r, -Math.PI / 2, -Math.PI / 2 + TAU * t);
                c.stroke();
                fill(GREEN, a * 0.9 * out(seg(t, 0.7, 1)));
                dot(q[0], q[1], (r - 5) * out(seg(t, 0.7, 1)));
            }
        });
    } };

    // BloodBridge: donations flow through the bank to patients
    SCENES.blood = { time: 5, still: 0.4, draw: function (p) {
        var hub = [160, 90], left = [[42, 40], [42, 90], [42, 140]], right = [[278, 40], [278, 90], [278, 140]], i;
        function curve(a, b, t) {
            var m = (a[0] + b[0]) / 2, u = 1 - t;
            return [u * u * u * a[0] + 3 * u * u * t * m + 3 * u * t * t * m + t * t * t * b[0],
                u * u * u * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * b[1]];
        }
        function wire(a, b) {
            var m = (a[0] + b[0]) / 2;
            stroke(INK, 0.22, 1.2);
            c.beginPath();
            c.moveTo(a[0], a[1]);
            c.bezierCurveTo(m, a[1], m, b[1], b[0], b[1]);
            c.stroke();
        }
        function drop(x, y, s) {
            c.beginPath();
            c.moveTo(x, y - s * 1.35);
            c.bezierCurveTo(x + s * 0.5, y - s * 0.6, x + s, y - s * 0.1, x + s, y + s * 0.3);
            c.arc(x, y + s * 0.3, s, 0, Math.PI);
            c.bezierCurveTo(x - s, y - s * 0.1, x - s * 0.5, y - s * 0.6, x, y - s * 1.35);
            c.closePath();
        }
        left.forEach(function (n) { wire(n, hub); });
        right.forEach(function (n) { wire(hub, n); });
        for (i = 0; i < 3; i++) {
            var t1 = (p + i / 3) % 1, t2 = (p + i / 3 + 0.5) % 1;
            var q = curve(left[i], hub, t1), r = curve(hub, right[(i + 1) % 3], t2);
            fill(RED, Math.sin(t1 * Math.PI));
            drop(q[0], q[1], 4.6);
            c.fill();
            fill(RED, Math.sin(t2 * Math.PI));
            drop(r[0], r[1], 4.6);
            c.fill();
        }
        fill("10,15,12", 1);
        dot(hub[0], hub[1], 40);
        stroke(INK, 0.3, 1.2);
        ring(hub[0], hub[1], 38);
        // the stock level sloshes inside the drop
        c.save();
        drop(160, 92, 19);
        c.clip();
        fill(RED, 0.9);
        c.beginPath();
        c.moveTo(130, 130);
        for (i = 0; i <= 20; i++) c.lineTo(130 + i * 3, 88 + Math.sin(p * TAU) * 4 + Math.sin(i * 0.6 + p * TAU * 2) * 2.2);
        c.lineTo(190, 130);
        c.fill();
        c.restore();
        stroke(INK, 0.9, 1.6);
        drop(160, 92, 19);
        c.stroke();
        left.concat(right).forEach(function (n, k) {
            fill("10,15,12", 1);
            dot(n[0], n[1], 17);
            stroke(k < 3 ? INK : GREEN, k < 3 ? 0.45 : 0.9, 1.3);
            ring(n[0], n[1], 16);
            fill(k < 3 ? INK : GREEN, k < 3 ? 0.75 : 1);
            dot(n[0], n[1] - 4, 3.8);
            c.beginPath();
            c.arc(n[0], n[1] + 9, 7, Math.PI, TAU);
            c.fill();
        });
    } };

    // Student management: a register is marked row by row
    SCENES.students = { time: 6.5, still: 0.82, draw: function (p) {
        var a = ends(p), i;
        for (i = 0; i < 4; i++) {
            var y = 22 + i * 36, s = 0.06 + i * 0.15, on = out(seg(p, s, s + 0.14)), mark = [0.82, 0.64, 0.93, 0.74][i];
            box(24, y, 272, 29, 6);
            fill(GREEN, 0.09 * on * a);
            c.fill();
            stroke(INK, 0.18, 1);
            c.stroke();
            fill(INK, 0.55);
            dot(41, y + 11, 3.6);
            c.beginPath();
            c.arc(41, y + 23, 6.4, Math.PI, TAU);
            c.fill();
            fill(INK, 0.45);
            box(58, y + 12.5, [62, 48, 70, 54][i], 4, 2);
            c.fill();
            fill(INK, 0.12);
            box(150, y + 11.5, 100, 6, 3);
            c.fill();
            if (on > 0.02) {
                fill(GREEN, a);
                box(150, y + 11.5, Math.max(6, 100 * mark * on), 6, 3);
                c.fill();
            }
            stroke(INK, 0.35, 1.2);
            box(268, y + 7, 15, 15, 3.5);
            c.stroke();
            stroke(GREEN, a, 2.2);
            tick(275.5, y + 14.5, 4.4, seg(p, s + 0.1, s + 0.17));
        }
    } };

    // BookNest: books leave one shelf and land on someone else's
    SCENES.books = { time: 7, still: 0.5, draw: function (p) {
        var a = ends(p), floor = 138, i;
        var KEPT = [[30, 13, 62], [44, 10, 52], [55, 15, 70]];
        var SOLD = [[78, 14, 66], [94, 11, 56], [107, 16, 72]];
        var OWNED = [[196, 12, 58], [209, 15, 68]];
        var SPOT = [226, 242, 255];
        function book(x, y, w, h, rgb, turn, held) {
            c.save();
            c.translate(x + w / 2, y - h / 2);
            c.rotate(turn);
            box(-w / 2, -h / 2, w, h, 2);
            fill("12,18,15", 1);
            c.fill();
            fill(rgb, rgb === GREEN ? 0.3 : 0.1);
            c.fill();
            stroke(rgb, rgb === GREEN ? 1 : 0.55, 1.3);
            c.stroke();
            line(-w / 2, -h / 2 + 9, w / 2, -h / 2 + 9);
            line(-w / 2, h / 2 - 9, w / 2, h / 2 - 9);
            if (held > 0) {   // price tag on its string
                stroke(INK, 0.7 * held, 1);
                line(w / 2, -h / 2 + 14, w / 2 + 9, -h / 2 + 21);
                fill(INK, held);
                path([[w / 2 + 9, -h / 2 + 16], [w / 2 + 24, -h / 2 + 16], [w / 2 + 24, -h / 2 + 27], [w / 2 + 9, -h / 2 + 27], [w / 2 + 5, -h / 2 + 21.5]], true);
                c.fill();
                fill("4,20,11", held);
                dot(w / 2 + 10, -h / 2 + 21.5, 1.4);
            }
            c.restore();
        }
        stroke(INK, 0.6, 2);
        line(20, floor + 1, 134, floor + 1);
        line(186, floor + 1, 300, floor + 1);
        stroke(INK, 0.3, 1.2);
        [32, 122, 198, 288].forEach(function (x) { line(x, floor + 2, x, floor + 12); });
        KEPT.forEach(function (b) { book(b[0], floor, b[1], b[2], INK, 0, 0); });
        OWNED.forEach(function (b) { book(b[0], floor, b[1], b[2], INK, 0, 0); });
        c.globalAlpha = a;
        for (i = 2; i >= 0; i--) {
            var b = SOLD[i], s = (2 - i) * 0.24, t = inOut(seg(p, 0.08 + s, 0.36 + s)), air = Math.sin(t * Math.PI);
            book(mix(b[0], SPOT[2 - i], t), floor - air * 48, b[1], b[2], t > 0.5 ? GREEN : INK, air * 0.3, clamp(air * 2.4 - 0.6));
        }
        c.globalAlpha = 1;
    } };

    // Learning Path: a learner walks the route, ticking off each step to the flag
    var ROUTE = (function () {
        var pts = [], i;
        for (i = 0; i <= 90; i++) {
            var u = i / 90;
            pts.push([28 + u * 254, 104 - Math.sin(u * Math.PI * 2.5) * 40 - u * 18]);
        }
        return pts;
    })();
    SCENES.route = { time: 7.5, still: 0.62, draw: function (p) {
        var a = ends(p), stops = [0, 18, 36, 54, 72, 90], legs = stops.length - 1, u = 0, i;
        // walks a leg, pauses at the step, walks the next
        for (i = 0; i < legs; i++) u += inOut(seg(p, 0.06 + i * 0.16, 0.18 + i * 0.16)) / legs;
        c.lineCap = "round";
        c.lineJoin = "round";
        stroke(INK, 0.1, 13);
        path(ROUTE);
        c.stroke();
        stroke(INK, 0.45, 1.2);
        c.setLineDash([4, 6]);
        path(ROUTE);
        c.stroke();
        c.setLineDash([]);
        stroke(GREEN, a, 3);
        if (u > 0) trace(ROUTE, u);
        c.lineCap = "butt";
        stops.forEach(function (n, k) {
            var q = ROUTE[n], on = out(seg(u * legs, k - 0.12, k + 0.02)) * a;
            if (k === 0) on = a;
            if (k === legs) {
                stroke(INK, 0.9, 1.8);
                line(q[0], q[1], q[0], q[1] - 32);
                var wave = Math.sin(p * TAU * 4) * 2;
                path([[q[0], q[1] - 32], [q[0] + 20, q[1] - 26 + wave], [q[0], q[1] - 19]], true);
                fill(on > 0.05 ? GREEN : INK, on > 0.05 ? Math.max(0.3, on) : 0.3);
                c.fill();
                return;
            }
            fill("10,15,12", 1);
            dot(q[0], q[1], 10);
            stroke(on > 0.05 ? GREEN : INK, on > 0.05 ? 1 : 0.5, 1.5);
            ring(q[0], q[1], 10);
            if (on > 0) {
                fill(GREEN, on);
                dot(q[0], q[1], 10 * on);
                stroke("4,20,11", on, 2);
                tick(q[0], q[1], 4, on);
            }
        });
        // the learner
        var at = u * 90, lo = Math.floor(at), hi = Math.min(90, lo + 1);
        var x = mix(ROUTE[lo][0], ROUTE[hi][0], at - lo), y = mix(ROUTE[lo][1], ROUTE[hi][1], at - lo) - 25 + Math.sin(p * TAU * 5) * 1.2;
        if (u < 0.985) {
            fill(INK, a);
            path([[x - 4, y + 7], [x + 4, y + 7], [x, y + 13]], true);
            c.fill();
            dot(x, y, 9);
            fill("10,15,12", a);
            dot(x, y - 2.6, 2.7);
            c.beginPath();
            c.arc(x, y + 5.4, 4.6, Math.PI, TAU);
            c.fill();
        }
        // overall progress
        fill(INK, 0.12);
        box(28, 160, 254, 5, 2.5);
        c.fill();
        fill(GREEN, a);
        box(28, 160, Math.max(5, 254 * u), 5, 2.5);
        c.fill();
    } };

    // Dish Decoder: ingredients become a dish, then its nutrition is worked out
    var AMBER = "245,166,72";
    SCENES.dish = { time: 7, still: 0.84, draw: function (p) {
        var a = ends(p), cx = 160, cy = 92, i;
        function tomato(s) {
            fill(RED, 1);
            dot(0, 0, 12 * s);
            fill(GREEN, 1);
            for (var k = 0; k < 5; k++) {
                c.save();
                c.rotate(k / 5 * TAU);
                path([[-2 * s, 0], [0, -7 * s], [2 * s, 0]], true);
                c.fill();
                c.restore();
            }
        }
        function carrot(s) {
            fill(AMBER, 1);
            path([[-6.5 * s, -9 * s], [6.5 * s, -9 * s], [0, 16 * s]], true);
            c.fill();
            stroke(GREEN, 1, 2 * s);
            [-4, 0, 4].forEach(function (x) { line(0, -9 * s, x * s, -18 * s); });
        }
        function leaf(s) {
            fill(GREEN, 1);
            c.beginPath();
            c.moveTo(0, -15 * s);
            c.quadraticCurveTo(13 * s, -2 * s, 0, 14 * s);
            c.quadraticCurveTo(-13 * s, -2 * s, 0, -15 * s);
            c.fill();
            stroke("4,20,11", 0.7, 1.2);
            line(0, -9 * s, 0, 11 * s);
        }
        function egg(s) {
            fill(INK, 1);
            c.beginPath();
            c.ellipse(0, 0, 12 * s, 10 * s, 0.4, 0, TAU);
            c.fill();
            fill(AMBER, 1);
            dot(0, 0, 4.8 * s);
        }
        var FOOD = [[tomato, 44, 48, -15, -12], [carrot, 274, 52, 15, -9], [leaf, 48, 134, -13, 15], [egg, 276, 134, 14, 14]];
        // plate, fork and knife
        stroke(INK, 0.65, 1.6);
        ring(cx, cy, 50);
        stroke(INK, 0.25, 1);
        ring(cx, cy, 38);
        stroke(INK, 0.5, 2);
        line(84, 88, 84, 134);
        [-6, 0, 6].forEach(function (x) { line(84 + x, 52, 84 + x, 72); });
        c.beginPath();
        c.arc(84, 72, 6, 0, Math.PI);
        c.stroke();
        line(84, 78, 84, 90);
        line(236, 52, 236, 134);
        c.beginPath();
        c.moveTo(236, 52);
        c.quadraticCurveTo(246, 68, 243, 92);
        c.lineTo(236, 92);
        c.stroke();
        FOOD.forEach(function (f, k) {
            var t = inOut(seg(p, 0.1 + k * 0.09, 0.3 + k * 0.09)), bob = Math.sin(p * TAU * 2 + k * 1.6) * 3 * (1 - t);
            c.save();
            c.globalAlpha = a;
            c.translate(mix(f[1], cx + f[3], t), mix(f[2], cy + f[4], t) - Math.sin(t * Math.PI) * 26 + bob);
            c.rotate(t * TAU * (k % 2 ? -1 : 1) + (k === 1 ? 0.5 * t : 0));
            f[0](1);
            c.restore();
        });
        // nutrition split around the rim
        var from = -Math.PI / 2, all = inOut(seg(p, 0.6, 0.8)), used = 0;
        [[GREEN, 0.45], [AMBER, 0.33], [RED, 0.22]].forEach(function (q) {
            var share = clamp((all - used) / q[1]) * q[1];
            if (share > 0.012) {
                stroke(q[0], a, 6);
                c.beginPath();
                c.arc(cx, cy, 60, from + used * TAU + 0.05, from + (used + share) * TAU - 0.02);
                c.stroke();
            }
            used += q[1];
        });
    } };

    // Smart Classroom: a sensor sweep takes attendance, then sets the lights and fan
    SCENES.classroom = { time: 6.5, still: 0.66, draw: function (p) {
        var a = ends(p), hub = [160, 34], r = seg(p, 0.08, 0.56) * 190, comfy = out(seg(p, 0.58, 0.7)) * a, i, k;
        // light over the room
        if (comfy > 0) {
            var glow = c.createLinearGradient(0, 36, 0, 170);
            glow.addColorStop(0, "rgba(" + AMBER + "," + 0.2 * comfy + ")");
            glow.addColorStop(1, "rgba(" + AMBER + ",0)");
            c.fillStyle = glow;
            path([[30, 36], [58, 36], [140, 172], [0, 172], [0, 100]], true);
            c.fill();
        }
        stroke(comfy > 0 ? AMBER : INK, comfy > 0 ? Math.max(0.5, comfy) : 0.5, 1.5);
        line(44, 6, 44, 20);
        path([[30, 34], [36, 20], [52, 20], [58, 34]], true);
        c.stroke();
        // fan speeds up when the room is occupied
        var spin = p < 0.58 ? p * TAU * 2 : 0.58 * TAU * 2 + (p - 0.58) / 0.42 * TAU * 5.84;
        stroke(INK, 0.3, 1);
        ring(276, 26, 18);
        fill(comfy > 0 ? GREEN : INK, comfy > 0 ? Math.max(0.55, comfy) : 0.55);
        for (k = 0; k < 3; k++) {
            c.save();
            c.translate(276, 26);
            c.rotate(spin + k / 3 * TAU);
            c.beginPath();
            c.ellipse(0, -9, 3.6, 7.5, 0.35, 0, TAU);
            c.fill();
            c.restore();
        }
        dot(276, 26, 2.6);
        // board with the sensor under it
        stroke(INK, 0.6, 1.4);
        box(108, 8, 104, 20, 3);
        c.stroke();
        stroke(GREEN, 0.5, 1.4);
        path([[118, 21], [130, 15], [142, 19], [154, 13], [166, 17]]);
        c.stroke();
        fill(GREEN, 1);
        dot(hub[0], hub[1], 3.4);
        for (k = 0; k < 3; k++) {
            var rr = r - k * 9;
            if (rr <= 5 || r >= 190) continue;
            stroke(GREEN, (0.75 - k * 0.22) * a, 1.5);
            c.beginPath();
            c.arc(hub[0], hub[1], rr, 0.12 * Math.PI, 0.88 * Math.PI);
            c.stroke();
        }
        for (i = 0; i < 12; i++) {
            var col = i % 4, row = Math.floor(i / 4), w = 34 + row * 5;
            var x = 160 + (col - 1.5) * (50 + row * 9), y = 68 + row * 38;
            var away = i === 6, on = away ? 0 : out(clamp((r - Math.hypot(x - hub[0], y - hub[1])) / 22)) * a;
            stroke(on > 0.03 ? GREEN : INK, on > 0.03 ? 0.4 + 0.6 * on : 0.35, 1.3);
            box(x - w / 2, y + 8, w, 9, 2);
            c.stroke();
            if (away) continue;   // one empty seat
            fill(on > 0.03 ? GREEN : INK, on > 0.03 ? 0.5 + 0.5 * on : 0.45);
            dot(x, y - 6, 4.6 + row * 0.4);
            c.beginPath();
            c.arc(x, y + 7, 8 + row * 0.6, Math.PI, TAU);
            c.fill();
        }
    } };

    // ---- Put a stage at the top of each card ----
    var stages = [];
    Array.prototype.forEach.call(document.querySelectorAll("[data-scene]"), function (icon, i) {
        var scene = SCENES[icon.getAttribute("data-scene")];
        var canvas = document.createElement("canvas");
        var context = canvas.getContext && canvas.getContext("2d");
        if (!scene || !context) return;
        canvas.className = "scene";
        canvas.setAttribute("aria-hidden", "true");   // the text below says the same thing
        icon.parentNode.insertBefore(canvas, icon);
        icon.hidden = true;
        stages.push({ canvas: canvas, ctx: context, scene: scene, offset: rand(i + 1) * 0.35, on: false, scale: 0 });
    });
    if (!stages.length) return;

    function render(stage, p) {
        if (!stage.scale) return;
        c = stage.ctx;
        c.setTransform(stage.scale, 0, 0, stage.scale, 0, 0);
        c.clearRect(0, 0, W, H);
        stage.scene.draw(p);
    }

    var running = false;
    function loop(now) {
        var any = false;
        stages.forEach(function (stage) {
            if (!stage.on) return;
            any = true;
            if (!stage.start) stage.start = now - stage.offset * stage.scene.time * 1000;
            render(stage, ((now - stage.start) / 1000 / stage.scene.time) % 1);
        });
        running = any;
        if (any) requestAnimationFrame(loop);
    }
    function wake() {
        if (!running) { running = true; requestAnimationFrame(loop); }
    }

    // Match the drawing to the card's real size; hidden sections measure as zero
    function fit(stage) {
        var w = stage.canvas.clientWidth;
        if (!w) return;
        var px = Math.round(w * Math.min(window.devicePixelRatio || 1, 2));
        if (stage.canvas.width !== px) {
            stage.canvas.width = px;
            stage.canvas.height = Math.round(px * H / W);
        }
        stage.scale = px / W;
        if (calm) render(stage, stage.scene.still);
    }

    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) {
        calm = true;
        window.addEventListener("resize", function () { stages.forEach(fit); });
        document.addEventListener("click", function () { setTimeout(function () { stages.forEach(fit); }, 500); });
        stages.forEach(fit);
        return;
    }

    var find = function (el) { return stages.filter(function (s) { return s.canvas === el; })[0]; };
    var sizes = new ResizeObserver(function (entries) {
        entries.forEach(function (e) { fit(find(e.target)); });
    });
    var sight = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { find(e.target).on = e.isIntersecting; });
        if (!calm) wake();
    }, { rootMargin: "60px 0px" });
    stages.forEach(function (stage) {
        sizes.observe(stage.canvas);
        sight.observe(stage.canvas);
    });
    // Labels use a web font: redraw the still versions once it arrives
    if (calm && document.fonts && document.fonts.ready) document.fonts.ready.then(function () { stages.forEach(fit); });

    // For checking a single moment: GJ.scenes.at(0.8) stops every scene there
    window.GJ = window.GJ || {};
    window.GJ.scenes = {
        at: function (p) { stages.forEach(function (s) { s.on = false; fit(s); render(s, p); }); }
    };
})();
