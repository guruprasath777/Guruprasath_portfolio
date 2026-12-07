!(function($) {
    "use strict";

    // Nav Menu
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
                    $(this).closest("li").addClass("active");
                }

                if (!$("#header").hasClass("header-top")) {
                    $("#header").addClass("header-top");
                    setTimeout(function() {
                        $("section").removeClass("section-show");
                        $(hash).addClass("section-show");
                    }, 350);
                } else {
                    $("html, body").animate({
                        scrollTop: 0
                    }, "slow");
                    $("section").removeClass("section-show");
                    $(hash).addClass("section-show");
                }

                if ($("body").hasClass("mobile-nav-active")) {
                    $("body").removeClass("mobile-nav-active");
                    $(".mobile-nav-toggle i").toggleClass(
                        "icofont-navigation-menu icofont-close"
                    );
                    $(".mobile-nav-overly").fadeOut();
                }

                if (hash == "#header") {
                    $("#header").removeClass("header-top");
                    $("section").removeClass("section-show");
                    return;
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

/** For animation in home page */

jQuery(document).ready(function($) {
    //set animation timing
    var animationDelay = 2500,
        //loading bar effect
        barAnimationDelay = 3800,
        barWaiting = barAnimationDelay - 3000, //3000 is the duration of the transition on the loading bar - set in the scss/css file
        //letters effect
        lettersDelay = 50,
        //type effect
        typeLettersDelay = 150,
        selectionDuration = 500,
        typeAnimationDelay = selectionDuration + 800,
        //clip effect
        revealDuration = 600,
        revealAnimationDelay = 1500;

    initHeadline();

    function initHeadline() {
        //insert <i> element for each letter of a changing word
        singleLetters($(".cd-headline.letters").find("b"));
        //initialise headline animation
        animateHeadline($(".cd-headline"));
    }

    function singleLetters($words) {
        $words.each(function() {
            var word = $(this),
                letters = word.text().split(""),
                selected = word.hasClass("is-visible");
            for (i in letters) {
                if (word.parents(".rotate-2").length > 0)
                    letters[i] = "<em>" + letters[i] + "</em>";
                letters[i] = selected ?
                    '<i class="in">' + letters[i] + "</i>" :
                    "<i>" + letters[i] + "</i>";
            }
            var newLetters = letters.join("");
            word.html(newLetters).css("opacity", 1);
        });
    }

    function animateHeadline($headlines) {
        var duration = animationDelay;
        $headlines.each(function() {
            var headline = $(this);

            if (headline.hasClass("loading-bar")) {
                duration = barAnimationDelay;
                setTimeout(function() {
                    headline.find(".cd-words-wrapper").addClass("is-loading");
                }, barWaiting);
            } else if (headline.hasClass("clip")) {
                var spanWrapper = headline.find(".cd-words-wrapper"),
                    newWidth = spanWrapper.width() + 10;
                spanWrapper.css("width", newWidth);
            } else if (!headline.hasClass("type")) {
                //assign to .cd-words-wrapper the width of its longest word
                var words = headline.find(".cd-words-wrapper b"),
                    width = 0;
                words.each(function() {
                    var wordWidth = $(this).width();
                    if (wordWidth > width) width = wordWidth;
                });
                headline.find(".cd-words-wrapper").css("width", width);
            }

            //trigger animation
            setTimeout(function() {
                hideWord(headline.find(".is-visible").eq(0));
            }, duration);
        });
    }

    function hideWord($word) {
        var nextWord = takeNext($word);

        if ($word.parents(".cd-headline").hasClass("type")) {
            var parentSpan = $word.parent(".cd-words-wrapper");
            parentSpan.addClass("selected").removeClass("waiting");
            setTimeout(function() {
                parentSpan.removeClass("selected");
                $word
                    .removeClass("is-visible")
                    .addClass("is-hidden")
                    .children("i")
                    .removeClass("in")
                    .addClass("out");
            }, selectionDuration);
            setTimeout(function() {
                showWord(nextWord, typeLettersDelay);
            }, typeAnimationDelay);
        } else if ($word.parents(".cd-headline").hasClass("letters")) {
            var bool =
                $word.children("i").length >= nextWord.children("i").length ?
                true :
                false;
            hideLetter($word.find("i").eq(0), $word, bool, lettersDelay);
            showLetter(nextWord.find("i").eq(0), nextWord, bool, lettersDelay);
        } else if ($word.parents(".cd-headline").hasClass("clip")) {
            $word
                .parents(".cd-words-wrapper")
                .animate({
                    width: "2px"
                }, revealDuration, function() {
                    switchWord($word, nextWord);
                    showWord(nextWord);
                });
        } else if ($word.parents(".cd-headline").hasClass("loading-bar")) {
            $word.parents(".cd-words-wrapper").removeClass("is-loading");
            switchWord($word, nextWord);
            setTimeout(function() {
                hideWord(nextWord);
            }, barAnimationDelay);
            setTimeout(function() {
                $word.parents(".cd-words-wrapper").addClass("is-loading");
            }, barWaiting);
        } else {
            switchWord($word, nextWord);
            setTimeout(function() {
                hideWord(nextWord);
            }, animationDelay);
        }
    }

    function showWord($word, $duration) {
        if ($word.parents(".cd-headline").hasClass("type")) {
            showLetter($word.find("i").eq(0), $word, false, $duration);
            $word.addClass("is-visible").removeClass("is-hidden");
        } else if ($word.parents(".cd-headline").hasClass("clip")) {
            $word
                .parents(".cd-words-wrapper")
                .animate({
                    width: $word.width() + 10
                }, revealDuration, function() {
                    setTimeout(function() {
                        hideWord($word);
                    }, revealAnimationDelay);
                });
        }
    }

    function hideLetter($letter, $word, $bool, $duration) {
        $letter.removeClass("in").addClass("out");

        if (!$letter.is(":last-child")) {
            setTimeout(function() {
                hideLetter($letter.next(), $word, $bool, $duration);
            }, $duration);
        } else if ($bool) {
            setTimeout(function() {
                hideWord(takeNext($word));
            }, animationDelay);
        }

        if ($letter.is(":last-child") && $("html").hasClass("no-csstransitions")) {
            var nextWord = takeNext($word);
            switchWord($word, nextWord);
        }
    }

    function showLetter($letter, $word, $bool, $duration) {
        $letter.addClass("in").removeClass("out");

        if (!$letter.is(":last-child")) {
            setTimeout(function() {
                showLetter($letter.next(), $word, $bool, $duration);
            }, $duration);
        } else {
            if ($word.parents(".cd-headline").hasClass("type")) {
                setTimeout(function() {
                    $word.parents(".cd-words-wrapper").addClass("waiting");
                }, 200);
            }
            if (!$bool) {
                setTimeout(function() {
                    hideWord($word);
                }, animationDelay);
            }
        }
    }

    function takeNext($word) {
        return !$word.is(":last-child") ?
            $word.next() :
            $word.parent().children().eq(0);
    }

    function takePrev($word) {
        return !$word.is(":first-child") ?
            $word.prev() :
            $word.parent().children().last();
    }

    function switchWord($oldWord, $newWord) {
        $oldWord.removeClass("is-visible").addClass("is-hidden");
        $newWord.removeClass("is-hidden").addClass("is-visible");
    }
});

/** Scroll bar bottom to top button JS */

$(window).scroll(function() {
    var height = $(window).scrollTop();
    if (height > 100) {
        $("#back2Top").fadeIn();
    } else {
        $("#back2Top").fadeOut();
    }
});
$(document).ready(function() {
    $("#back2Top").click(function(event) {
        event.preventDefault();
        $("html, body").animate({
            scrollTop: 0
        }, "slow");
        return false;
    });
});
/*Scroll to top when arrow up clicked END*/

function hideLoader() {
    $("#loading").hide();
}

// Hide the loader as soon as the page has loaded, and never show it longer than 4.5s
$(window).on("load", hideLoader);
setTimeout(hideLoader, 4500);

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