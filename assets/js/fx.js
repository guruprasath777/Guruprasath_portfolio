/* Extra motion around the site:
   - content rises into view as each section is opened or scrolled (Apple / Stripe style)
   - a soft ring trails the mouse and grows over anything clickable (Dennis Snellenberg / Lusion)
   - project cards tilt slightly and light up under the cursor (Linear / Vercel style)
   - menu labels scramble and resolve on hover, like the role on the home screen
   Everything here is skipped for visitors who prefer reduced motion, and the
   pointer effects only run with a mouse or trackpad. */
(function () {
    "use strict";

    var html = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    function each(selector, fn) {
        Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
    }

    // ---- Content rises in as it comes into view ----
    if ("IntersectionObserver" in window) {
        var REVEAL = [
            "section .section-title",
            "section .group-title",
            ".about-me .orbit",
            ".about-me .content",
            ".counts .count-box",
            ".skills-content > div",
            ".resume-item",
            ".quotes .icon-box",
            ".portfolio #portfolio-flters",
            ".portfolio .portfolio-wrap",
            ".contact .info-box",
            ".contact .contact-form"
        ].join(",");

        html.classList.add("fx");
        var observer = new IntersectionObserver(function (entries) {
            var shown = entries.filter(function (e) { return e.isIntersecting; });
            shown.forEach(function (entry, i) {
                var el = entry.target;
                observer.unobserve(el);
                var delay = Math.min(i, 6) * 70;
                el.style.setProperty("--fx-delay", delay + "ms");
                el.classList.add("fx-in");
                // hand the element back to its own hover transitions once it has arrived
                setTimeout(function () {
                    el.classList.remove("fx-item", "fx-in");
                    el.style.removeProperty("--fx-delay");
                }, 950 + delay);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        each(REVEAL, function (el) {
            el.classList.add("fx-item");
            observer.observe(el);
        });
    }

    if (!finePointer) return;

    // ---- A ring that trails the mouse ----
    var cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.appendChild(document.createElement("span"));
    document.body.appendChild(cursor);

    var CLICKABLE = "a, button, [role='button'], input, textarea, select, label, #portfolio-flters li, .portfolio-wrap, .quotes .icon-box";
    var x = -100, y = -100, cx = -100, cy = -100, moving = false;

    function follow() {
        cx += (x - cx) * 0.2;
        cy += (y - cy) * 0.2;
        cursor.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
        if (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) requestAnimationFrame(follow);
        else moving = false;
    }

    document.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        x = e.clientX;
        y = e.clientY;
        if (!cursor.classList.contains("is-on")) {
            cx = x;
            cy = y;
            cursor.classList.add("is-on");
        }
        if (!moving) {
            moving = true;
            requestAnimationFrame(follow);
        }
    }, { passive: true });

    document.addEventListener("pointerover", function (e) {
        cursor.classList.toggle("is-hover", !!(e.target.closest && e.target.closest(CLICKABLE)));
    });
    document.addEventListener("pointerdown", function () { cursor.classList.add("is-down"); });
    document.addEventListener("pointerup", function () { cursor.classList.remove("is-down"); });
    document.documentElement.addEventListener("mouseleave", function () { cursor.classList.remove("is-on"); });

    // ---- Project cards: a light that follows the cursor and a slight tilt ----
    each(".quotes .icon-box", function (card) {
        card.addEventListener("pointermove", function (e) {
            var r = card.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width;
            var py = (e.clientY - r.top) / r.height;
            card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
            if (card.classList.contains("fx-item")) return;   // still arriving
            card.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * 5).toFixed(2) +
                "deg) rotateY(" + ((px - 0.5) * 6).toFixed(2) + "deg) translateY(-3px)";
        });
        card.addEventListener("pointerleave", function () {
            card.style.transform = "";
        });
    });

    // ---- Menu labels scramble for a moment on hover ----
    var GLYPHS = "abcdefghijklmnopqrstuvwxyz";
    each(".nav-menu a", function (link) {
        var textNode = null;
        Array.prototype.forEach.call(link.childNodes, function (n) {
            if (n.nodeType === 3 && n.textContent.trim()) textNode = n;
        });
        if (!textNode) return;
        var label = document.createElement("span");
        label.className = "nav-label";
        label.textContent = textNode.textContent.trim();
        link.replaceChild(label, textNode);
        var word = label.textContent;
        var frame = 0;

        link.addEventListener("pointerenter", function () {
            cancelAnimationFrame(frame);
            label.style.width = label.getBoundingClientRect().width + "px";   // no jitter in the bar
            var t0 = performance.now();
            (function step(now) {
                var t = (now - t0) / 320;
                var fixed = Math.floor(t * word.length);
                var out = "";
                for (var i = 0; i < word.length; i++) {
                    out += i < fixed || word.charAt(i) === " " ? word.charAt(i) : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
                }
                label.textContent = out;
                if (t < 1) {
                    frame = requestAnimationFrame(step);
                } else {
                    label.textContent = word;
                    label.style.width = "";
                }
            })(t0);
        });
    });
})();
