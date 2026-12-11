!(function($) {
    "use strict";

    // Nav Menu: one section at a time. Leaving the home screen, the name and menu
    // glide up into the top bar; every switch gives the sky a short jump to light speed.
    var pendingShow = 0;

    function showSection(hash) {
        $("section").removeClass("section-show");
        $(hash).addClass("section-show");
    }

    function warpJump() {
        if (window.GJ && GJ.sky && GJ.sky.warp) GJ.sky.warp("travel");
    }

    function hero() {
        return (window.GJ && GJ.hero) || {
            toBar: function (apply) { apply(); },
            toHero: function (apply) { apply(); },
            isLeaving: function () { return false; }
        };
    }

    $(document).on("click", ".nav-menu a, .mobile-nav a", function(e) {
        if (
            location.pathname.replace(/^\//, "") ==
            this.pathname.replace(/^\//, "") &&
            location.hostname == this.hostname
        ) {
            var hash = this.hash;
            var target = $(hash);
            if (target.length) {
                e.preventDefault();

                if ($(this).parents(".nav-menu, .mobile-nav").length) {
                    $(".nav-menu .active, .mobile-nav .active").removeClass("active");
                    $(".nav-menu, .mobile-nav").find('a[href="' + hash + '"]').closest("li").addClass("active");
                }

                if ($("body").hasClass("mobile-nav-active")) {
                    $("body").removeClass("mobile-nav-active");
                    $(".mobile-nav-toggle i").toggleClass(
                        "icofont-navigation-menu icofont-close"
                    );
                    $(".mobile-nav-overly").fadeOut();
                }

                var $header = $("#header");
                var atHome = !$header.hasClass("header-top") && !hero().isLeaving();
                clearTimeout(pendingShow);

                if (hash == "#header") {
                    if (atHome) return false;
                    $("section").removeClass("section-show");
                    warpJump();
                    hero().toHero(function () {
                        $header.removeClass("header-top");
                    });
                    return false;
                }

                if ($(hash).hasClass("section-show")) {
                    $("html, body").animate({ scrollTop: 0 }, "slow");
                    return false;
                }

                warpJump();
                if (!$header.hasClass("header-top")) {
                    hero().toBar(function () {
                        $header.addClass("header-top");
                    });
                    pendingShow = setTimeout(function() {
                        showSection(hash);
                    }, 350);
                } else {
                    $("html, body").scrollTop(0);
                    showSection(hash);
                }

                return false;
            }
        }
    });

    // Buttons on the home screen open a section the same way the menu does
    $(document).on("click", ".js-goto", function(e) {
        var link = $('.nav-menu a[href="' + this.hash + '"]');
        if (link.length) {
            e.preventDefault();
            link.trigger("click");
        }
    });

    // Activate/show sections on load with hash links
    if (window.location.hash) {
        var initial_nav = window.location.hash;
        if ($(initial_nav).length) {
            $("#header").addClass("header-top");
            $(".nav-menu .active, .mobile-nav .active").removeClass("active");
            $(".nav-menu, .mobile-nav")
                .find('a[href="' + initial_nav + '"]')
                .parent("li")
                .addClass("active");
            setTimeout(function() {
                $("section").removeClass("section-show");
                $(initial_nav).addClass("section-show");
            }, 350);
        }
    }

    // Mobile Navigation
    if ($(".nav-menu").length) {
        var $mobile_nav = $(".nav-menu").clone().prop({
            class: "mobile-nav d-lg-none",
        });
        $("body").append($mobile_nav);
        $("body").prepend(
            '<button type="button" class="mobile-nav-toggle d-lg-none" aria-label="Open menu"><i class="icofont-navigation-menu" aria-hidden="true"></i></button>'
        );
        $("body").append('<div class="mobile-nav-overly"></div>');

        $(document).on("click", ".mobile-nav-toggle", function(e) {
            $("body").toggleClass("mobile-nav-active");
            $(".mobile-nav-toggle i").toggleClass(
                "icofont-navigation-menu icofont-close"
            );
            $(".mobile-nav-overly").toggle();
        });

        $(document).click(function(e) {
            var container = $(".mobile-nav, .mobile-nav-toggle");
            if (!container.is(e.target) && container.has(e.target).length === 0) {
                if ($("body").hasClass("mobile-nav-active")) {
                    $("body").removeClass("mobile-nav-active");
                    $(".mobile-nav-toggle i").toggleClass(
                        "icofont-navigation-menu icofont-close"
                    );
                    $(".mobile-nav-overly").fadeOut();
                }
            }
        });
    } else if ($(".mobile-nav, .mobile-nav-toggle").length) {
        $(".mobile-nav, .mobile-nav-toggle").hide();
    }

    // jQuery counterUp
    $('[data-toggle="counter-up"]').counterUp({
        delay: 10,
        time: 1000,
    });

    // Skills section
    $(".skills-content").waypoint(
        function() {
            $(".progress .progress-bar").each(function() {
                $(this).css("width", $(this).attr("aria-valuenow") + "%");
            });
        }, {
            offset: "80%",
        }
    );

    // Testimonials carousel (uses the Owl Carousel library)
    $(".testimonials-carousel").owlCarousel({
        autoplay: true,
        dots: true,
        loop: true,
        responsive: {
            0: {
                items: 1,
            },
            768: {
                items: 2,
            },
            900: {
                items: 3,
            },
        },
    });

    // Porfolio isotope and filter
    $(window).on("load", function() {
        var portfolioIsotope = $(".portfolio-container").isotope({
            itemSelector: ".portfolio-item",
            layoutMode: "fitRows",
        });

        $("#portfolio-flters li").on("click", function() {
            $("#portfolio-flters li").removeClass("filter-active");
            $(this).addClass("filter-active");

            portfolioIsotope.isotope({
                filter: $(this).data("filter"),
            });
        });
    });

    // Initiate venobox (lightbox feature used in portofilo)
    $(document).ready(function() {
        $(".venobox").venobox();
    });
})(jQuery);

/** Scroll bar bottom to top button JS */

// Appears after a little scrolling; the green ring fills as you read down the section
(function() {
    var btn = document.getElementById("back2Top");
    if (!btn) return;
    var ring = btn.querySelector(".b2t-ring circle");
    var LENGTH = 2 * Math.PI * 22.5;
    var queued = false;

    function update() {
        queued = false;
        var top = window.scrollY || document.documentElement.scrollTop;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        btn.classList.toggle("is-visible", top > 100);
        if (ring) ring.style.strokeDashoffset = (LENGTH * (1 - (max > 0 ? Math.min(1, top / max) : 0))).toFixed(1);
    }

    window.addEventListener("scroll", function() {
        if (!queued) {
            queued = true;
            requestAnimationFrame(update);
        }
    }, { passive: true });

    btn.addEventListener("click", function(event) {
        event.preventDefault();
        var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    });

    update();
})();
/*Scroll to top when arrow up clicked END*/

//Copy to clipboard
function copyToClipboard(id) {
    var copyText = document.getElementById("myAnchor" + id).title;
    document.addEventListener('copy', function(event) {
        event.clipboardData.setData('text/plain', copyText);
        event.preventDefault();
        document.removeEventListener('copy', copyToClipboard, true);
    }, true);
    document.execCommand('copy');
    var x = document.getElementById("snackbar");
    x.className = "show";
    setTimeout(function() {
        x.className = x.className.replace("show", "");
    }, 3000);
}