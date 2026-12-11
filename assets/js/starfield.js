/* Starfield (Three.js): thousands of stars at real depth fill the whole page.
   The sky turns slowly, every star twinkles on its own rhythm, and the planets of
   our solar system and faint nebulae drift by.
   Warp: on the first visit the page arrives at light speed (streaks, a camera
   fly-in and a widening view), and switching sections gives a short jump.
   A still sky for visitors who prefer reduced motion; paused while the tab is
   hidden. If Three.js can't load, the page simply keeps its galaxy background. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const mount = document.getElementById("starfield");

function hasWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
        return false;
    }
}

if (mount && !hasWebGL()) {
    document.dispatchEvent(new Event("gj:sky-ready"));
} else if (mount) {
    const html = document.documentElement;
    const GJ = (window.GJ = window.GJ || {});
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const introMode = html.getAttribute("data-intro");   // full | short | calm

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const BASE_FOV = 60;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 400);
    scene.add(camera);   // the warp streaks ride along with the camera
    const sky = new THREE.Group();
    scene.add(sky);

    // Stars spread through a thick shell around the camera, so they are in every direction
    const COUNT = small ? 5000 : 10000;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const size = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);

    const white = new THREE.Color("#eef3ff");
    const blue = new THREE.Color("#b9d0ff");
    const warm = new THREE.Color("#ffe6c4");
    const green = new THREE.Color("#18d26e");
    const c = new THREE.Color();

    for (let i = 0; i < COUNT; i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = 6 + Math.pow(Math.random(), 0.8) * 140;
        const s = Math.sqrt(1 - u * u);
        pos.set([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r], i * 3);

        const pick = Math.random();
        if (pick < 0.08) c.copy(green);
        else if (pick < 0.2) c.copy(blue);
        else if (pick < 0.28) c.copy(warm);
        else c.copy(white);
        col.set([c.r, c.g, c.b], i * 3);

        // most stars are pinpricks, a few are bright
        size[i] = Math.random() < 0.05 ? 4.5 + Math.random() * 3 : 1.8 + Math.random() * 2;
        phase[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTime: { value: 0 },
            uScale: { value: dpr }
        },
        vertexShader: `
            attribute float aSize; attribute float aPhase; attribute vec3 color;
            uniform float uTime; uniform float uScale;
            varying vec3 vColor; varying float vAlpha;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                float depth = -mv.z;
                float twinkle = 0.6 + 0.4 * sin(aPhase + uTime * (0.6 + fract(aPhase) * 1.6));
                vAlpha = twinkle * clamp(1.5 - depth / 160.0, 0.5, 1.0);
                vColor = color;
                gl_PointSize = aSize * uScale * clamp(50.0 / depth, 0.75, 2.2);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `
            varying vec3 vColor; varying float vAlpha;
            void main() {
                vec2 d = gl_PointCoord - 0.5;
                float r = length(d);
                if (r > 0.5) discard;
                float glow = smoothstep(0.5, 0.0, r);
                float core = smoothstep(0.22, 0.0, r);
                gl_FragColor = vec4(vColor, vAlpha * (glow * 0.55 + core));
            }`
    });

    sky.add(new THREE.Points(geo, material));

    // ---- Planets: the eight worlds of our solar system, in their real colours ----
    // Lit by a distant sun off to the left, in world space, so each day side holds still
    const SUN = new THREE.Vector3(-0.9, 0.35, -0.1).normalize();
    const planetVert = `
        varying vec3 vN; varying vec3 vP; varying vec3 vView;
        void main() {
            vP = position;
            vN = normalize(mat3(modelMatrix) * normal);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vView = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
        }`;
    const planetFrag = `
        uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uRim; uniform vec3 uSun;
        uniform float uBands; uniform float uSharp; uniform float uCaps; uniform float uClouds;
        uniform float uSeed; uniform float uRimAmt;
        varying vec3 vN; varying vec3 vP; varying vec3 vView;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)) + uSeed) * 43758.5453); }
        float noise(vec3 p) {
            vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.1) * 0.28 + noise(p * 4.3) * 0.12 + noise(p * 8.7) * 0.05; }
        void main() {
            vec3 p = normalize(vP);
            vec3 base;
            if (uBands > 0.0) {
                // gas giant: soft latitude bands with a little turbulence
                float w = fbm(p * vec3(2.0, 6.0, 2.0)) * 1.6;
                float t = 0.5 + 0.5 * sin(p.y * uBands + w * 2.2);
                base = mix(uA, uB, t);
                base = mix(base, uC, smoothstep(0.62, 0.9, fbm(p * vec3(1.5, 14.0, 1.5) + 3.0)) * 0.7);
            } else {
                // rocky world: patches of two tones, with a detail colour mixed in
                float n = fbm(p * 2.6);
                float t = smoothstep(0.5 - uSharp, 0.5 + uSharp, n);
                base = mix(uA, uB, t);
                base = mix(base, uC, smoothstep(0.55, 0.85, fbm(p * 6.0 + 7.0)) * 0.45 * t);
            }
            base = mix(base, vec3(0.95), smoothstep(0.78, 0.9, abs(p.y)) * uCaps);
            float cl = smoothstep(0.52, 0.72, fbm(p * vec3(4.0, 7.0, 4.0) + 20.0));
            base = mix(base, vec3(0.96), cl * uClouds);

            float soft = smoothstep(-0.15, 0.6, dot(normalize(vN), uSun));
            vec3 col = base * (0.03 + soft * 1.0);
            float rim = pow(1.0 - max(dot(normalize(vN), vView), 0.0), 3.0);
            col += uRim * rim * uRimAmt * (0.1 + soft);
            gl_FragColor = vec4(col, 1.0);
        }`;

    // Saturn-style rings: translucent bands with gaps, shaded by distance from the centre
    const ringVert = `
        varying vec2 vXY;
        void main() { vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    const ringFrag = `
        uniform vec3 uColor; uniform float uInner; uniform float uOuter; uniform float uAlpha;
        varying vec2 vXY;
        void main() {
            float r = (length(vXY) - uInner) / (uOuter - uInner);
            float bands = 0.55 + 0.45 * sin(r * 60.0) * sin(r * 17.0);
            float gap = smoothstep(0.58, 0.6, r) * (1.0 - smoothstep(0.64, 0.66, r));
            float edge = smoothstep(0.0, 0.08, r) * (1.0 - smoothstep(0.9, 1.0, r));
            float a = uAlpha * bands * edge * (1.0 - gap * 0.9);
            gl_FragColor = vec4(uColor * (0.75 + 0.35 * (1.0 - r)), a);
        }`;

    function dir(yaw, pitch, dist) {
        return new THREE.Vector3(
            Math.sin(yaw) * Math.cos(pitch) * dist,
            Math.sin(pitch) * dist,
            -Math.cos(yaw) * Math.cos(pitch) * dist
        );
    }

    // Sizes are scaled for the screen, not to true scale; colours follow the real planets.
    // yaw/pitch place each one around the viewer so one or two are usually in view.
    const PLANETS = [
        { name: "Earth", yaw: 0.55, pitch: 0.12, dist: 42, r: 1.9, tilt: 0.41,
          a: "#0d2a5c", b: "#4a6b34", c: "#b49a6a", rim: "#6fa8ff", rimAmt: 0.7, sharp: 0.03, caps: 1, clouds: 0.75 },
        { name: "Mars", yaw: 1.5, pitch: -0.14, dist: 46, r: 1.2, tilt: 0.44,
          a: "#8a3b1e", b: "#c1643a", c: "#5a2614", rim: "#e09a72", rimAmt: 0.25, sharp: 0.2, caps: 0.8 },
        { name: "Jupiter", yaw: 2.35, pitch: 0.16, dist: 70, r: 4.4, tilt: 0.05, bands: 22,
          a: "#a8784e", b: "#e9dcc4", c: "#c2643a", rim: "#e6d2b0", rimAmt: 0.2 },
        { name: "Saturn", yaw: -0.95, pitch: -0.16, dist: 72, r: 3.6, tilt: 0.47, bands: 26,
          a: "#c9a764", b: "#ecdcaa", c: "#b08a4c", rim: "#f0e2b8", rimAmt: 0.2,
          ring: { inner: 1.25, outer: 2.3, color: "#d8c49a", alpha: 0.75 } },
        { name: "Uranus", yaw: -2.0, pitch: 0.22, dist: 62, r: 2.3, tilt: 1.71, bands: 8,
          a: "#9fdbe0", b: "#c6eef0", c: "#b4e6ea", rim: "#c8f4f6", rimAmt: 0.45,
          ring: { inner: 1.6, outer: 1.85, color: "#a9c8cc", alpha: 0.25 } },
        { name: "Neptune", yaw: 3.1, pitch: -0.06, dist: 64, r: 2.2, tilt: 0.49, bands: 10,
          a: "#2a4fc9", b: "#4c78e6", c: "#1a2f8a", rim: "#7ea2ff", rimAmt: 0.5 },
        { name: "Venus", yaw: -1.55, pitch: -0.02, dist: 44, r: 1.6, tilt: 0.05, bands: 5,
          a: "#d9b77a", b: "#f2e3bd", c: "#c9a160", rim: "#fff0cc", rimAmt: 0.45 },
        { name: "Mercury", yaw: -2.75, pitch: 0.12, dist: 40, r: 0.8, tilt: 0.0,
          a: "#5e5a56", b: "#9c958c", c: "#3f3c39", rim: "#b8b2aa", rimAmt: 0.15, sharp: 0.18 }
    ];

    const spinners = [];
    PLANETS.forEach((d, i) => {
        const holder = new THREE.Group();
        holder.position.copy(dir(d.yaw, d.pitch, d.dist));
        holder.rotation.set(0, i * 0.9, d.tilt);   // axial tilt
        sky.add(holder);

        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(d.r, 64, 40),
            new THREE.ShaderMaterial({
                uniforms: {
                    uA: { value: new THREE.Color(d.a) },
                    uB: { value: new THREE.Color(d.b) },
                    uC: { value: new THREE.Color(d.c) },
                    uRim: { value: new THREE.Color(d.rim) },
                    uRimAmt: { value: d.rimAmt },
                    uSun: { value: SUN },
                    uBands: { value: d.bands || 0 },
                    uSharp: { value: d.sharp || 0.2 },
                    uCaps: { value: d.caps || 0 },
                    uClouds: { value: d.clouds || 0 },
                    uSeed: { value: i * 7.13 }
                },
                vertexShader: planetVert,
                fragmentShader: planetFrag
            })
        );
        holder.add(mesh);
        spinners.push({ mesh, speed: d.bands ? 0.09 : 0.04 });

        if (d.ring) {
            const inner = d.r * d.ring.inner;
            const outer = d.r * d.ring.outer;
            const ringMesh = new THREE.Mesh(
                new THREE.RingGeometry(inner, outer, 128),
                new THREE.ShaderMaterial({
                    transparent: true, depthWrite: false, side: THREE.DoubleSide,
                    uniforms: {
                        uColor: { value: new THREE.Color(d.ring.color) },
                        uInner: { value: inner }, uOuter: { value: outer }, uAlpha: { value: d.ring.alpha }
                    },
                    vertexShader: ringVert,
                    fragmentShader: ringFrag
                })
            );
            ringMesh.rotation.x = Math.PI / 2;   // lies in the planet's equator
            holder.add(ringMesh);
        }
    });

    // ---- Nebulae: faint coloured clouds far behind everything ----
    function cloudTexture() {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.4, "rgba(255,255,255,0.35)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }
    const cloud = cloudTexture();
    [
        { yaw: 0.2, pitch: 0.3, color: "#18d26e", scale: 90, opacity: 0.07 },
        { yaw: -1.3, pitch: -0.2, color: "#5a3cff", scale: 110, opacity: 0.08 },
        { yaw: 2.4, pitch: 0.1, color: "#ff5a8a", scale: 95, opacity: 0.06 },
        { yaw: 3.6, pitch: -0.25, color: "#2aa8ff", scale: 120, opacity: 0.07 },
        { yaw: -2.6, pitch: 0.35, color: "#18d26e", scale: 80, opacity: 0.05 }
    ].forEach((n) => {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: cloud, color: new THREE.Color(n.color), transparent: true,
            opacity: n.opacity, blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sprite.position.copy(dir(n.yaw, n.pitch, 150));
        sprite.scale.setScalar(n.scale);
        sky.add(sprite);
    });

    // ---- Warp: light-speed streaks drawn as thin screen-space quads in camera space ----
    // Each streak has a head and a tail along the view axis; its length follows the
    // current speed, so at rest the streaks vanish and at full speed they stretch.
    const STREAKS = small ? 420 : 900;
    const streakGeo = new THREE.InstancedBufferGeometry();
    streakGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
    streakGeo.setAttribute("aSide", new THREE.Float32BufferAttribute([-1, 1, -1, 1], 1));
    streakGeo.setAttribute("aEnd", new THREE.Float32BufferAttribute([0, 0, 1, 1], 1));
    streakGeo.setIndex([0, 2, 1, 2, 3, 1]);
    const sXY = new Float32Array(STREAKS * 2);
    const sPhase = new Float32Array(STREAKS);
    const sTint = new Float32Array(STREAKS);
    const sW = new Float32Array(STREAKS);
    for (let i = 0; i < STREAKS; i++) {
        // keep the exact centre clear, so streaks open out around the vanishing point
        const a = Math.random() * Math.PI * 2;
        const r = 2.5 + Math.pow(Math.random(), 0.7) * 58;
        sXY[i * 2] = Math.cos(a) * r;
        sXY[i * 2 + 1] = Math.sin(a) * r;
        sPhase[i] = Math.random();
        sTint[i] = Math.random() < 0.14 ? 1 : 0;   // a share of them carry the site's green
        sW[i] = 0.6 + Math.random() * 0.9;
    }
    streakGeo.setAttribute("aXY", new THREE.InstancedBufferAttribute(sXY, 2));
    streakGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(sPhase, 1));
    streakGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(sTint, 1));
    streakGeo.setAttribute("aW", new THREE.InstancedBufferAttribute(sW, 1));
    streakGeo.instanceCount = STREAKS;

    const streakMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTravel: { value: 0 },
            uLen: { value: 0 },
            uDepth: { value: 180 },
            uFade: { value: 0 },
            uRes: { value: new THREE.Vector2(1, 1) },
            uWidth: { value: 0.75 * dpr },
            uGreen: { value: new THREE.Color("#18d26e") }
        },
        vertexShader: `
            attribute float aSide; attribute float aEnd;
            attribute vec2 aXY; attribute float aPhase; attribute float aTint; attribute float aW;
            uniform float uTravel; uniform float uLen; uniform float uDepth; uniform float uFade;
            uniform vec2 uRes; uniform float uWidth;
            varying float vEnd; varying float vSide; varying float vAlpha; varying float vTint;
            void main() {
                float d = mod(aPhase * uDepth - uTravel, uDepth);   // how far ahead the head is
                vec4 head = projectionMatrix * vec4(aXY, -(d + 2.0), 1.0);
                vec4 tail = projectionMatrix * vec4(aXY, -(d + 2.0 + uLen), 1.0);
                vec2 dir = head.xy / head.w * uRes - tail.xy / tail.w * uRes;
                float len = length(dir);
                dir = len > 0.0001 ? dir / len : vec2(0.0, 1.0);
                vec4 p = mix(tail, head, aEnd);
                p.xy += vec2(-dir.y, dir.x) * aSide * uWidth * aW / uRes * p.w;
                gl_Position = p;
                vEnd = aEnd; vSide = aSide; vTint = aTint;
                vAlpha = uFade * (1.0 - smoothstep(uDepth * 0.55, uDepth, d)) * smoothstep(0.0, 8.0, d);
            }`,
        fragmentShader: `
            uniform vec3 uGreen;
            varying float vEnd; varying float vSide; varying float vAlpha; varying float vTint;
            void main() {
                float across = 1.0 - vSide * vSide;   // soft edges
                float along = vEnd * vEnd;            // bright head, fading tail
                vec3 col = mix(vec3(0.86, 0.92, 1.0), uGreen, vTint);
                gl_FragColor = vec4(col, vAlpha * across * along);
            }`
    });
    const streaks = new THREE.Mesh(streakGeo, streakMat);
    streaks.frustumCulled = false;
    streaks.visible = false;
    camera.add(streaks);

    function smooth(a, b, x) {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
    }
    // Speed over the run, 0..1. Arrivals jump fast, cruise, then drop out of light
    // speed slowly; a section jump is a short pulse.
    const SHAPES = {
        arrive: (p) => smooth(0, 0.16, p) * (1 - smooth(0.38, 1, p)),
        travel: (p) => Math.pow(Math.sin(Math.PI * p), 1.6)
    };
    const RUNS = {
        arrive: { dur: 1.8, z0: 75, speed: 330, len: 52, fov: 26, shape: "arrive" },
        "arrive-short": { dur: 1.0, z0: 32, speed: 220, len: 30, fov: 14, shape: "arrive" },
        travel: { dur: 0.55, z0: 0, speed: 150, len: 14, fov: 5, shape: "travel" }
    };
    // camera position follows the integral of the speed, so it stops exactly as the streaks die
    function distanceTable(shape) {
        const n = 240;
        const tab = new Float32Array(n + 1);
        let acc = 0;
        for (let i = 1; i <= n; i++) {
            acc += shape((i - 0.5) / n);
            tab[i] = acc;
        }
        for (let i = 1; i <= n; i++) tab[i] /= acc;
        return tab;
    }
    const TABLES = { arrive: distanceTable(SHAPES.arrive), travel: distanceTable(SHAPES.travel) };
    function travelled(tab, p) {
        const n = tab.length - 1;
        const x = p * n;
        const i = Math.min(n - 1, Math.floor(x));
        return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
    }

    const warp = { on: false, t: 0, run: null };

    // Before the first-visit intro, wait just outside the solar system, ready to jump
    let holding = !reduceMotion && html.classList.contains("intro-pending") &&
        (introMode === "full" || introMode === "short");
    if (holding) camera.position.z = RUNS[introMode === "full" ? "arrive" : "arrive-short"].z0;

    function startWarp(kind) {
        const run = RUNS[kind];
        if (!run || reduceMotion) return 0;
        if (warp.on && kind === "travel") return 0;   // never interrupt an arrival
        warp.on = true;
        warp.t = 0;
        warp.run = run;
        if (!run.z0) camera.position.z = 0;
        streaks.visible = true;
        holding = false;
        update();
        return run.dur * 1000;
    }

    function stepWarp(dt) {
        const run = warp.run;
        warp.t += dt;
        const p = Math.min(1, warp.t / run.dur);
        const v = SHAPES[run.shape](p);
        const u = streakMat.uniforms;
        u.uTravel.value = (u.uTravel.value + dt * v * run.speed) % u.uDepth.value;
        streakMat.uniforms.uLen.value = v * run.len;
        streakMat.uniforms.uFade.value = Math.min(1, v * 1.8);
        camera.fov = BASE_FOV + run.fov * v;
        if (run.z0) camera.position.z = run.z0 * (1 - travelled(TABLES[run.shape], p));
        camera.updateProjectionMatrix();
        if (p >= 1) {
            warp.on = false;
            streaks.visible = false;
            streakMat.uniforms.uFade.value = 0;
            camera.fov = BASE_FOV;
            camera.position.z = 0;
            camera.updateProjectionMatrix();
        }
    }

    const drawSize = new THREE.Vector2();
    function resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.getDrawingBufferSize(drawSize);
        streakMat.uniforms.uRes.value.set(drawSize.x / 2, drawSize.y / 2);
    }
    window.addEventListener("resize", resize);
    resize();

    const clock = new THREE.Clock();
    let running = false;
    let spin = 0;

    function render() {
        const raw = clock.getDelta();
        const dt = Math.min(raw, 0.05);
        if (!reduceMotion) {
            material.uniforms.uTime.value += dt;
            spin += dt * 0.012;
            sky.rotation.y = spin;
            sky.rotation.x = 0.25 + Math.sin(spin * 0.7) * 0.05;
            for (const p of spinners) p.mesh.rotation.y += dt * p.speed;
            if (warp.on) stepWarp(Math.min(raw, 0.1));
        }
        renderer.render(scene, camera);
    }

    function loop() {
        if (!running) return;
        render();
        requestAnimationFrame(loop);
    }

    function update() {
        const should = !document.hidden && !reduceMotion && !holding;
        if (should && !running) {
            running = true;
            clock.getDelta();
            requestAnimationFrame(loop);
        } else if (!should) {
            running = false;
        }
    }
    document.addEventListener("visibilitychange", update);

    // If the intro finishes without a jump (or never asks for one), settle in place
    function release() {
        if (!holding) return;
        holding = false;
        camera.position.z = 0;
        render();
        update();
    }
    if (holding) {
        new MutationObserver(() => {
            if (!html.classList.contains("intro-pending")) release();
        }).observe(html, { attributes: true, attributeFilter: ["class"] });
        setTimeout(release, 10000);
    }

    sky.rotation.x = 0.25;
    render();
    mount.classList.add("is-ready");
    update();

    GJ.sky = { warp: startWarp };
    document.dispatchEvent(new Event("gj:sky-ready"));
}
