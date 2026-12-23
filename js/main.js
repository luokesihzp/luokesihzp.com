/* ==========================================================================
   HK ROKKSE COSMETICS Co., LIMITED — Global Corporate Site
   js/main.js  —  [复用-B] 全站唯一脚本

   Responsibilities
   ----------------
   A) [复用-C] Inject the shared header (logo sprite + primary navigation)
   B) [复用-D] Inject the shared footer (company details, legal links, year)
   C) [复用-F] SEO configuration object + JSON-LD Organization injection
   D) [复用-G] IntersectionObserver reveal engine (.reveal / .stagger)
   E) [复用-E] SVG sprite loader + [data-mascot] resolution
   F) Mobile navigation, smooth anchor scroll, back-to-top, news filter,
      contact form validation
   G) Active navigation state resolved from location.pathname
   H) This file never touches the advertising sellers file.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 0. Company configuration (single source of truth for the site)
   * ------------------------------------------------------------------ */
  var COMPANY = {
    name: 'HK ROKKSE COSMETICS Co., LIMITED',
    address: 'Rm 135 1/F 143 WAI YIP ST, Kwun Tong, HK',
    website: 'luokesihzp.com',
    url: 'https://luokesihzp.com/',
    emailSupport: 'support@luokesihzp.com',
    emailAccount: 'caixiangguo@luokesihzp.com',
    tagline: 'Beauty & Skincare Trade'
  };

  var NAV_ITEMS = [
    { label: 'Home', href: './' },
    { label: 'Services', href: 'services.html' },
    { label: 'Culture', href: 'culture.html' },
    { label: 'News', href: 'news.html' },
    { label: 'Contact', href: 'contact.html' }
  ];

  var SPRITE_URL = 'images/sprite.svg';

  /* ------------------------------------------------------------------ *
   * 1. SEO configuration  [复用-F]
   * ------------------------------------------------------------------ */
  var SEO = {
    '/': {
      title: 'HK ROKKSE COSMETICS Co., LIMITED | Beauty & Skincare Trade and Brand Operations',
      description:
        'HK ROKKSE COSMETICS Co., LIMITED trades beauty and skincare products, offers cosmetic formulation consultation and packaging design, brand operation and marketing, and import & export of personal care products and beauty consumables from Hong Kong.',
      canonical: 'https://luokesihzp.com/',
      ogImage: 'https://luokesihzp.com/images/hero.png',
      ogType: 'website'
    },
    '/index.html': {
      title: 'HK ROKKSE COSMETICS Co., LIMITED | Beauty & Skincare Trade and Brand Operations',
      description:
        'HK ROKKSE COSMETICS Co., LIMITED trades beauty and skincare products, offers cosmetic formulation consultation and packaging design, brand operation and marketing, and import & export of personal care products and beauty consumables from Hong Kong.',
      canonical: 'https://luokesihzp.com/',
      ogImage: 'https://luokesihzp.com/images/hero.png',
      ogType: 'website'
    },
    '/services.html': {
      title: 'Services | Beauty Trade, Formulation, Packaging & Brand Operations',
      description:
        'Five integrated business lines: trade of beauty and skincare products; cosmetic formulation consultation and packaging design; brand operation and marketing; import & export of personal care products and beauty consumables; business information consultation.',
      canonical: 'https://luokesihzp.com/services.html',
      ogImage: 'https://luokesihzp.com/images/app-1.png',
      ogType: 'website'
    },
    '/culture.html': {
      title: 'Culture & Milestones | Our Mission, Vision and Team Spirit',
      description:
        'The mission, vision and values behind HK ROKKSE COSMETICS Co., LIMITED, our milestone timeline, team spirit, global compliance and CSR commitments.',
      canonical: 'https://luokesihzp.com/culture.html',
      ogImage: 'https://luokesihzp.com/images/news-6.png',
      ogType: 'website'
    },
    '/news.html': {
      title: 'News & Insights | Beauty Trade, Packaging and Brand Updates',
      description:
        'Company announcements, beauty trade reports, packaging design cases, supply chain updates and app release notes from HK ROKKSE COSMETICS Co., LIMITED.',
      canonical: 'https://luokesihzp.com/news.html',
      ogImage: 'https://luokesihzp.com/images/news-3.png',
      ogType: 'website'
    },
    '/contact.html': {
      title: 'Contact Us | Business Support and Key Accounts',
      description:
        'Reach HK ROKKSE COSMETICS Co., LIMITED in Kwun Tong, Hong Kong for business support, key accounts, product sourcing, formulation consultation and brand operation enquiries.',
      canonical: 'https://luokesihzp.com/contact.html',
      ogImage: 'https://luokesihzp.com/images/map.png',
      ogType: 'website'
    },
    '/privacy.html': {
      title: 'Privacy Policy | HK ROKKSE COSMETICS Co., LIMITED',
      description:
        'How HK ROKKSE COSMETICS Co., LIMITED collects, uses, shares and protects personal data across our website and mobile applications, including advertising partners, regional rights and app store compliance.',
      canonical: 'https://luokesihzp.com/privacy.html',
      ogImage: 'https://luokesihzp.com/images/hero.png',
      ogType: 'article'
    },
    '/terms.html': {
      title: 'Terms of Service | HK ROKKSE COSMETICS Co., LIMITED',
      description:
        'The terms governing use of the HK ROKKSE COSMETICS Co., LIMITED website and mobile management applications, including licensing, payments, third-party services, liability and Hong Kong governing law.',
      canonical: 'https://luokesihzp.com/terms.html',
      ogImage: 'https://luokesihzp.com/images/hero.png',
      ogType: 'article'
    },
    '/404.html': {
      title: 'Page Not Found | HK ROKKSE COSMETICS Co., LIMITED',
      description:
        'The page you requested could not be found. Return to the homepage of HK ROKKSE COSMETICS Co., LIMITED, or explore our services, culture, news and contact pages.',
      canonical: 'https://luokesihzp.com/404.html',
      ogImage: 'https://luokesihzp.com/images/hero.png',
      ogType: 'website'
    }
  };

  /* ------------------------------------------------------------------ *
   * 2. Small helpers
   * ------------------------------------------------------------------ */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function icon(name, className) {
    return (
      '<svg class="' +
      (className || '') +
      '" aria-hidden="true" focusable="false"><use href="#' +
      name +
      '"></use></svg>'
    );
  }

  function currentPath() {
    var p = window.location.pathname.replace(/\\/g, '/');
    var file = p.substring(p.lastIndexOf('/') + 1);
    if (!file || file === 'index.html') return '/';
    return '/' + file;
  }

  function isActive(href) {
    var p = currentPath();
    // Normalise "./", "/" and "/page.html" to the same comparison form so the
    // active state survives root-domain and sub-path (GitHub Pages) hosting.
    var h = String(href).replace(/^\.\//, '').replace(/^\//, '');
    if (!h || h === 'index.html') return p === '/';
    return p === '/' + h;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------ *
   * 3. A) Shared header  [复用-C]
   * ------------------------------------------------------------------ */
  function renderHeader() {
    var host = $('#site-header');
    if (!host) return;

    var links = NAV_ITEMS.map(function (item) {
      var cls = 'nav__link' + (isActive(item.href) ? ' is-active' : '');
      return (
        '<li><a class="' +
        cls +
        '" href="' +
        item.href +
        '"' +
        (isActive(item.href) ? ' aria-current="page"' : '') +
        '>' +
        escapeHtml(item.label) +
        '</a></li>'
      );
    }).join('');

    host.className = 'site-header';
    host.innerHTML =
      '<div class="container site-header__inner">' +
      '<a class="brand" href="/" aria-label="' +
      escapeHtml(COMPANY.name) +
      ' — home">' +
      '<span class="brand__mark">' +
      icon('logo') +
      '</span>' +
      '<span class="brand__text">' +
      '<span class="brand__name">ROKKSE COSMETICS</span>' +
      '<span class="brand__tag">' +
      escapeHtml(COMPANY.tagline) +
      '</span>' +
      '</span></a>' +
      '<nav class="nav" id="primary-nav" aria-label="Primary">' +
      '<ul class="nav__list">' +
      links +
      '</ul>' +
      '</nav>' +
      '<div class="header-actions">' +
      '<a class="btn btn--primary btn--sm" href="/contact.html">Talk to us</a>' +
      '<button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="primary-nav">' +
      icon('menu', 'icon-menu') +
      icon('close', 'icon-close') +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="nav-backdrop" id="nav-backdrop"></div>';
  }

  /* ------------------------------------------------------------------ *
   * 4. B) Shared footer  [复用-D]
   * ------------------------------------------------------------------ */
  function renderFooter() {
    var host = $('#site-footer');
    if (!host) return;

    var year = new Date().getFullYear();

    host.className = 'site-footer';
    host.innerHTML =
      '<div class="container">' +
      '<div class="site-footer__grid">' +
      '<div>' +
      '<a class="brand" href="/" style="color:#fff;margin-bottom:1rem">' +
      '<span class="brand__mark" style="background:#fff;color:#0a1c2e">' +
      icon('logo') +
      '</span>' +
      '<span class="brand__text">' +
      '<span class="brand__name" style="color:#fff">ROKKSE COSMETICS</span>' +
      '<span class="brand__tag" style="color:rgba(255,255,255,.55)">' +
      escapeHtml(COMPANY.tagline) +
      '</span>' +
      '</span></a>' +
      '<p>Trade of beauty and skincare products; cosmetic formulation consultation and packaging design; brand operation and marketing; import &amp; export of personal care products and beauty consumables; business information consultation.</p>' +
      '</div>' +
      '<div>' +
      '<h4>Company</h4>' +
      '<ul class="footer-list">' +
      '<li><a href="/services.html">Beauty &amp; Skincare Trade</a></li>' +
      '<li><a href="/services.html">Formulation &amp; Packaging Design</a></li>' +
      '<li><a href="/services.html">Brand Operation &amp; Marketing</a></li>' +
      '<li><a href="/services.html">Import &amp; Export</a></li>' +
      '<li><a href="/services.html">Business Information Consultation</a></li>' +
      '</ul></div>' +
      '<div>' +
      '<h4>Explore</h4>' +
      '<ul class="footer-list">' +
      '<li><a href="/">Home</a></li>' +
      '<li><a href="/services.html">Services</a></li>' +
      '<li><a href="/culture.html">Culture</a></li>' +
      '<li><a href="/news.html">News</a></li>' +
      '<li><a href="/contact.html">Contact</a></li>' +
      '</ul></div>' +
      '<div>' +
      '<h4>Get in touch</h4>' +
      '<div class="footer-contact">' +
      '<div class="footer-contact__row">' +
      icon('map-pin') +
      '<span><span class="footer-contact__label">Office</span>' +
      escapeHtml(COMPANY.address) +
      '</span></div>' +
      '<div class="footer-contact__row">' +
      icon('globe') +
      '<span><span class="footer-contact__label">Website</span>' +
      '<a href="https://' +
      escapeHtml(COMPANY.website) +
      '">' +
      escapeHtml(COMPANY.website) +
      '</a></span></div>' +
      '<div class="footer-contact__row">' +
      icon('mail') +
      '<span><span class="footer-contact__label">Business support</span>' +
      '<a href="mailto:' +
      escapeHtml(COMPANY.emailSupport) +
      '">' +
      escapeHtml(COMPANY.emailSupport) +
      '</a></span></div>' +
      '<div class="footer-contact__row">' +
      icon('briefcase') +
      '<span><span class="footer-contact__label">Key accounts</span>' +
      '<a href="mailto:' +
      escapeHtml(COMPANY.emailAccount) +
      '">' +
      escapeHtml(COMPANY.emailAccount) +
      '</a></span></div>' +
      '</div></div>' +
      '</div>' +
      '<div class="footer-legal">' +
      '<span>&copy; ' +
      year +
      ' ' +
      escapeHtml(COMPANY.name) +
      '. All rights reserved.</span>' +
      '<div class="footer-legal__links">' +
      '<a href="/privacy.html">Privacy Policy</a>' +
      '<a href="/terms.html">Terms of Service</a>' +
      '<a href="/contact.html">Contact</a>' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 5. C) SEO + JSON-LD  [复用-F]
   * ------------------------------------------------------------------ */
  function upsertMeta(attr, key, content) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function upsertLink(rel, href) {
    var el = document.head.querySelector('link[rel="' + rel + '"]');
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', rel);
      document.head.appendChild(el);
    }
    el.setAttribute('href', href);
  }

  function applySEO() {
    var cfg = SEO[currentPath()] || SEO['/'];
    if (!cfg) return;

    document.title = cfg.title;

    upsertMeta('name', 'description', cfg.description);
    upsertMeta('property', 'og:title', cfg.title);
    upsertMeta('property', 'og:description', cfg.description);
    upsertMeta('property', 'og:type', cfg.ogType);
    upsertMeta('property', 'og:url', cfg.canonical);
    upsertMeta('property', 'og:site_name', COMPANY.name);
    upsertMeta('property', 'og:locale', 'en_US');
    upsertMeta('property', 'og:image', cfg.ogImage);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', cfg.title);
    upsertMeta('name', 'twitter:description', cfg.description);
    upsertMeta('name', 'twitter:image', cfg.ogImage);
    upsertMeta('name', 'twitter:url', cfg.canonical);

    upsertLink('canonical', cfg.canonical);

    var existing = document.getElementById('jsonld-organization');
    if (existing) existing.parentNode.removeChild(existing);

    var ld = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: COMPANY.name,
      legalName: COMPANY.name,
      url: COMPANY.url,
      email: COMPANY.emailSupport,
      description:
        'Trade of beauty and skincare products; cosmetic formulation consultation and packaging design; brand operation and marketing; import & export of personal care products and beauty consumables; business information consultation.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: COMPANY.address,
        addressLocality: 'Kwun Tong',
        addressRegion: 'Hong Kong',
        addressCountry: 'HK'
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'business support',
          email: COMPANY.emailSupport
        },
        {
          '@type': 'ContactPoint',
          contactType: 'key accounts',
          email: COMPANY.emailAccount
        }
      ],
      sameAs: ['https://' + COMPANY.website]
    };

    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'jsonld-organization';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);
  }

  /* ------------------------------------------------------------------ *
   * 6. E) Sprite loader + mascot resolution  [复用-E]
   * ------------------------------------------------------------------ */
  function loadSprite() {
    return fetch(SPRITE_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('sprite status ' + res.status);
        return res.text();
      })
      .then(function (text) {
        var holder = document.createElement('div');
        holder.style.display = 'none';
        holder.innerHTML = text;
        var svg = holder.querySelector('svg');
        if (!svg) throw new Error('sprite parse failed');
        svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
        svg.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(svg, document.body.firstChild);
        resolveMascots();
        return true;
      })
      .catch(function () {
        // Graceful degradation: mascots simply stay hidden, the site still works.
        return false;
      });
  }

  function resolveMascots() {
    $$('[data-mascot]').forEach(function (el) {
      if (el.getAttribute('data-mascot-resolved') === '1') return;
      var name = el.getAttribute('data-mascot');
      var size = el.getAttribute('data-mascot-size') || '';
      var tone = el.getAttribute('data-mascot-tone') || '';
      var cls = ['mascot'];
      if (size) cls.push('mascot--' + size);
      if (tone) cls.push('mascot--' + tone);
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', cls.join(' '));
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#' + name);
      svg.appendChild(use);
      el.innerHTML = '';
      el.appendChild(svg);
      el.setAttribute('data-mascot-resolved', '1');
    });
  }

  /* ------------------------------------------------------------------ *
   * 7. D) Reveal engine  [复用-G]
   * ------------------------------------------------------------------ */
  function initReveal() {
    var targets = $$('.reveal, .stagger');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('in');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------ *
   * 8. F) Navigation, scroll helpers, filter, form
   * ------------------------------------------------------------------ */
  function initNav() {
    var toggle = $('.nav-toggle');
    var nav = $('#primary-nav');
    var backdrop = $('#nav-backdrop');

    function closeNav() {
      if (!toggle || !nav) return;
      toggle.classList.remove('is-open');
      nav.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    }

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = !nav.classList.contains('is-open');
        toggle.classList.toggle('is-open', open);
        nav.classList.toggle('is-open', open);
        if (backdrop) backdrop.classList.toggle('is-open', open);
        document.body.classList.toggle('is-locked', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });

      if (backdrop) backdrop.addEventListener('click', closeNav);
      $$('.nav__link', nav).forEach(function (link) {
        link.addEventListener('click', closeNav);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeNav();
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth > 768) closeNav();
      });
    }

    // Sticky header state
    var header = $('#site-header');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-stuck', window.scrollY > 12);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var hash = link.getAttribute('href');
      if (!hash || hash === '#' || hash.length < 2) return;
      var target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  }

  function initBackToTop() {
    var btn = document.createElement('button');
    btn.className = 'to-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = icon('arrow-up');
    document.body.appendChild(btn);

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var onScroll = function () {
      btn.classList.toggle('is-visible', window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initFaq() {
    var items = $$('.faq__item');
    if (!items.length) return;

    items.forEach(function (item) {
      var btn = item.querySelector('.faq__q');
      var panel = item.querySelector('.faq__a');
      if (!btn || !panel) return;

      btn.addEventListener('click', function () {
        var open = item.classList.contains('is-open');

        items.forEach(function (other) {
          other.classList.remove('is-open');
          var otherBtn = other.querySelector('.faq__q');
          var otherPanel = other.querySelector('.faq__a');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (otherPanel) otherPanel.style.maxHeight = '';
        });

        if (!open) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          panel.style.maxHeight = panel.scrollHeight + 'px';
        }
      });
    });
  }

  function initFilters() {
    var chips = $$('[data-filter]');
    if (!chips.length) return;

    var cards = $$('[data-category]');
    var counter = $('#filter-count');

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var value = chip.getAttribute('data-filter');
        chips.forEach(function (c) {
          c.classList.toggle('is-active', c === chip);
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        var shown = 0;
        cards.forEach(function (card) {
          var match = value === 'all' || card.getAttribute('data-category') === value;
          card.classList.toggle('is-hidden', !match);
          if (match) shown++;
        });
        if (counter) counter.textContent = String(shown);
      });
    });
  }

  function initForm() {
    var form = $('#contact-form');
    if (!form) return;

    var status = form.querySelector('.form__status');

    function setError(field, message) {
      var wrap = field.closest('.field') || field.closest('.checkbox');
      if (!wrap) return;
      wrap.classList.toggle('has-error', !!message);
      var slot = wrap.querySelector('.field__error');
      if (slot) slot.textContent = message || '';
    }

    function validate() {
      var ok = true;
      var name = form.querySelector('[name="name"]');
      var email = form.querySelector('[name="email"]');
      var company = form.querySelector('[name="company"]');
      var message = form.querySelector('[name="message"]');
      var consent = form.querySelector('[name="consent"]');
      var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      if (!name || name.value.trim().length < 2) {
        setError(name, 'Please enter your full name.');
        ok = false;
      } else {
        setError(name, '');
      }

      if (!email || !emailRe.test(email.value.trim())) {
        setError(email, 'Please enter a valid email address.');
        ok = false;
      } else {
        setError(email, '');
      }

      if (!company || company.value.trim().length < 2) {
        setError(company, 'Please enter your company name.');
        ok = false;
      } else {
        setError(company, '');
      }

      if (!message || message.value.trim().length < 10) {
        setError(message, 'Please tell us a little more (at least 10 characters).');
        ok = false;
      } else {
        setError(message, '');
      }

      if (consent && !consent.checked) {
        setError(consent, 'Please accept the privacy policy to continue.');
        ok = false;
      } else {
        setError(consent, '');
      }

      return ok;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) {
        if (status) {
          status.textContent =
            'Please correct the highlighted fields and submit again.';
          status.style.background = 'rgba(255,90,54,.12)';
          status.style.color = '#a33015';
          status.style.borderColor = 'rgba(255,90,54,.35)';
        }
        return;
      }
      if (status) {
        status.textContent =
          'Thank you. Your enquiry has been recorded — our business support team will reply to you within one business day.';
        status.style.background = 'rgba(31,157,99,.12)';
        status.style.color = '#12633f';
        status.style.borderColor = 'rgba(31,157,99,.3)';
      }
      form.reset();
    });

    $$('input, textarea', form).forEach(function (el) {
      el.addEventListener('blur', function () {
        validate();
      });
    });
  }

  /* ------------------------------------------------------------------ *
   * 9. Boot sequence
   * ------------------------------------------------------------------ */
  function boot() {
    applySEO();
    renderHeader();
    renderFooter();
    initNav();
    initSmoothScroll();
    initBackToTop();
    initFilters();
    initFaq();
    initForm();
    initReveal();

    // Sprite loads asynchronously; mascots are resolved when it arrives.
    loadSprite();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
