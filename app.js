/* ==========================================================
   Book Verse – shared logic
   • BOOKS         : the catalogue (add new books here, nothing else to edit)
   • Borrowing     : fee = 25% of the format's price, for 14 days
   • Cart, library, orders and profile are saved in the browser (localStorage)
   • Header and footer are injected on every page from here
   ========================================================== */
(function () {
    'use strict';

    /* ---------- Settings ---------- */
    var BORROW_DAYS = 14;
    var BORROW_RATE = 0.25;           // a quarter of the price
    var DAY = 86400000;

    /* ---------- Catalogue (prices are in cents) ----------
       Replace the prices / details with your real ones.        */
    var BOOKS = [
        {
            id: 'the-alchemist', title: 'The Alchemist', author: 'Paulo Coelho',
            genre: 'Fiction & Fable', cover: 'covers/alchemist.jpeg',
            publisher: 'HarperOne', year: 1988, pages: 208, language: 'English',
            desc: 'Santiago, a young Andalusian shepherd, sets out for the Egyptian pyramids after a recurring dream. Along the way he meets people who teach him to read the signs of the world and to listen to his own heart. A short, gentle fable about following your Personal Legend.',
            price: { ebook: 799, print: 1299 }, isNew: false
        },
        {
            id: 'time-and-space', title: 'Time and Space', author: 'Barry Dainton',
            genre: 'Science & Ideas', cover: 'covers/time-and-space.jpeg',
            language: 'English',
            desc: 'A philosophical exploration of two of the biggest questions there are: what are time and space, and how do we experience them? The book brings together physics, metaphysics and everyday experience in a clear, readable way.',
            price: { ebook: 1499, print: 2999 }, isNew: false
        },
        {
            id: 'slammed', title: 'Slammed', author: 'Colleen Hoover',
            genre: 'Romance & Drama', cover: 'covers/slammed.jpeg',
            series: 'The Slammed Series, Book 1',
            publisher: 'Atria Books', year: 2012, pages: 317, language: 'English (US)', isbn: '1476715904',
            desc: 'Following the unexpected death of her father, eighteen-year-old Layken becomes the rock for both her grieving mother and younger brother. Outwardly she appears resilient, but inwardly she is losing hope. Then she meets her new neighbour, Will, a passionate slam poet whose vulnerability changes her world.',
            price: { ebook: 999, print: 2499 }, isNew: false
        },
        {
            id: 'the-girl-from-rawblood', title: 'The Girl from Rawblood', author: 'Catriona Ward',
            genre: 'Mystery & Thriller', cover: 'covers/girl-from-rawblood.jpg',
            year: 2015, language: 'English',
            desc: 'A gothic ghost story about a secluded family, a house with a reputation, and a curse that has followed the family for generations. Atmospheric, unsettling and beautifully written.',
            price: { ebook: 899, print: 1699 }, isNew: true
        },
        {
            id: 'the-wicked-king', title: 'The Wicked King', author: 'Holly Black',
            genre: 'Fantasy', cover: 'covers/wicked-king.webp',
            series: 'The Folk of the Air, Book 2',
            publisher: 'Little, Brown', year: 2019, pages: 336, language: 'English',
            desc: 'Jude Duarte, a mortal raised in the High Court of Faerie, holds real power at last as the High King\u2019s seneschal, and finds that holding it is far harder than winning it. Plots, betrayals and a very dangerous king await.',
            price: { ebook: 1099, print: 1899 }, isNew: true
        },
        {
            id: 'in-the-shadows', title: 'In The Shadows', author: 'J.A. Owenby',
            genre: 'Mystery & Thriller', cover: 'covers/in-the-shadows.jpeg',
            language: 'English',
            desc: 'A dark, suspense-driven story for readers who like their pages turned late at night. Some monsters, it turns out, are not under the bed at all.',
            price: { ebook: 699, print: 1499 }, isNew: true
        }
    ];

    var FORMAT_NAME = { ebook: 'E-book', print: 'Print edition' };
    var GENRES = BOOKS.reduce(function (a, b) { if (a.indexOf(b.genre) < 0) a.push(b.genre); return a; }, []);

    /* ---------- Small helpers ---------- */
    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function money(c) { return '$' + (c / 100).toFixed(2); }
    function fmtDate(t) { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
    function param(n) { return new URLSearchParams(location.search).get(n); }
    function getBook(id) { for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].id === id) return BOOKS[i]; return null; }
    function borrowFee(cents) { return Math.round(cents * BORROW_RATE); }
    function lowestPrice(b) { return Math.min(b.price.ebook, b.price.print); }

    /* ---------- Storage (falls back to memory if the browser blocks it) ---------- */
    var mem = {};
    var Store = {
        get: function (k, d) {
            try { var v = localStorage.getItem('bv_' + k); return v ? JSON.parse(v) : d; }
            catch (e) { return mem.hasOwnProperty(k) ? mem[k] : d; }
        },
        set: function (k, v) {
            mem[k] = v;
            try { localStorage.setItem('bv_' + k, JSON.stringify(v)); } catch (e) { /* memory only */ }
        },
        wipe: function () {
            mem = {};
            ['profile', 'cart', 'library', 'orders'].forEach(function (k) { try { localStorage.removeItem('bv_' + k); } catch (e) { } });
        }
    };

    /* ---------- Profile ---------- */
    var Profile = {
        get: function () { return Store.get('profile', null); },
        save: function (p) {
            var old = this.get();
            p.since = old && old.since ? old.since : Date.now();
            Store.set('profile', p);
        },
        initial: function () { var p = this.get(); return p && p.name ? p.name.trim().charAt(0).toUpperCase() : ''; },
        firstName: function () { var p = this.get(); return p && p.name ? p.name.trim().split(/\s+/)[0] : ''; },
        hasContact: function () { var p = this.get(); return !!(p && p.name && p.email); },
        hasAddress: function () { var p = this.get(); return !!(p && p.address && p.city && p.postcode); }
    };

    /* ---------- Library (what the person owns / has borrowed) ---------- */
    var Library = {
        all: function () { return Store.get('library', []); },
        /* state: 'owned' | 'active' | 'late' | 'returned' */
        state: function (it) {
            if (it.mode === 'buy') return 'owned';
            if (it.returned) return 'returned';
            return Date.now() <= it.due ? 'active' : 'ended';
        },
        daysLeft: function (it) { return Math.max(0, Math.ceil((it.due - Date.now()) / DAY)); },
        /* what the person currently has for this book+format */
        statusFor: function (id, format) {
            var found = null;
            this.all().forEach(function (it) {
                if (it.id !== id || it.format !== format) return;
                var s = Library.state(it);
                if (s === 'owned') found = { kind: 'owned', item: it };
                else if (s === 'active' && (!found || found.kind !== 'owned')) found = { kind: 'borrowed', item: it };
            });
            return found;
        },
        addFromOrder: function (line, orderDate) {
            var list = this.all();
            if (line.mode === 'upgrade') {
                list.forEach(function (it) {
                    if (it.id === line.id && it.format === line.format && it.mode === 'borrow' && !it.returned) { it.mode = 'buy'; it.due = null; it.upgraded = orderDate; }
                });
            } else {
                list.push({
                    id: line.id, format: line.format, mode: line.mode, start: orderDate,
                    due: line.mode === 'borrow' ? orderDate + BORROW_DAYS * DAY : null, returned: false
                });
            }
            Store.set('library', list);
        },
        giveBack: function (id, format) {
            var list = this.all();
            list.forEach(function (it) {
                if (it.id === id && it.format === format && it.mode === 'borrow' && !it.returned && Date.now() <= it.due) { it.returned = Date.now(); }
            });
            Store.set('library', list);
        }
    };

    /* ---------- Cart ---------- */
    var Cart = {
        items: function () { return Store.get('cart', []); },
        count: function () { return this.items().length; },
        price: function (line) {
            var b = getBook(line.id); if (!b) return 0;
            var full = b.price[line.format];
            if (line.mode === 'borrow') return borrowFee(full);
            if (line.mode === 'upgrade') return full - borrowFee(full);
            return full;
        },
        total: function () { var t = 0; this.items().forEach(function (l) { t += Cart.price(l); }); return t; },
        add: function (line) {
            var list = this.items().filter(function (l) { return !(l.id === line.id && l.format === line.format); });
            list.push({ id: line.id, format: line.format, mode: line.mode });
            Store.set('cart', list);
            refreshChrome();
        },
        has: function (id, format) { return this.items().some(function (l) { return l.id === id && l.format === format; }); },
        remove: function (id, format) {
            Store.set('cart', this.items().filter(function (l) { return !(l.id === id && l.format === format); }));
            refreshChrome();
        },
        clear: function () { Store.set('cart', []); refreshChrome(); },
        modeLabel: function (m) { return m === 'borrow' ? 'Borrow \u00b7 ' + BORROW_DAYS + ' days' : m === 'upgrade' ? 'Upgrade to own' : 'Buy'; }
    };

    /* ---------- Orders ---------- */
    var Orders = {
        all: function () { return Store.get('orders', []); },
        place: function (payment) {
            var lines = Cart.items(); if (!lines.length) return null;
            var now = Date.now(), d = new Date(now);
            var no = 'BV-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + Math.floor(1000 + Math.random() * 9000);
            var order = { no: no, date: now, payment: payment, total: Cart.total(), lines: lines.map(function (l) { return { id: l.id, format: l.format, mode: l.mode, price: Cart.price(l) }; }) };
            lines.forEach(function (l) { Library.addFromOrder(l, now); });
            var all = this.all(); all.unshift(order); Store.set('orders', all);
            Cart.clear();
            return order;
        }
    };

    /* ---------- Reusable HTML pieces ---------- */
    function bookCard(b) {
        var eb = b.price.ebook;
        return '<article class="book">' +
            '<a class="cover" href="book.html?id=' + b.id + '" aria-label="' + esc(b.title) + '">' +
            (b.isNew ? '<span class="badge">New</span>' : '') +
            '<img src="' + b.cover + '" alt="Cover of ' + esc(b.title) + '" loading="lazy"></a>' +
            '<div class="book-body"><h3><a href="book.html?id=' + b.id + '">' + esc(b.title) + '</a></h3>' +
            '<p class="by">' + esc(b.author) + '</p><p class="genre">' + esc(b.genre) + '</p>' +
            '<dl class="ledger"><div><dt>Buy from</dt><dd>' + money(lowestPrice(b)) + '</dd></div>' +
            '<div class="b"><dt>Borrow ' + BORROW_DAYS + ' days</dt><dd>' + money(borrowFee(lowestPrice(b))) + '</dd></div></dl>' +
            '<div class="actions"><a class="btn btn-solid" href="book.html?id=' + b.id + '&mode=buy">Buy</a>' +
            '<a class="btn btn-outline" href="book.html?id=' + b.id + '&mode=borrow">Borrow</a></div></div></article>';
    }

    function toast(msg) {
        var t = $('#toast');
        if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
        t.textContent = msg; t.classList.add('show');
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
    }

    /* ---------- Header and footer (same on every page) ---------- */
    function headerHTML(page) {
        var link = function (href, key, label) { return '<li><a href="' + href + '"' + (page === key ? ' class="active" aria-current="page"' : '') + '>' + label + '</a></li>'; };
        var n = Cart.count(), name = Profile.firstName(), ini = Profile.initial();
        return '<div class="topbar">Borrow any title for a quarter of its price \u2014 or buy it as an e-book or print edition.</div>' +
            '<div class="masthead"><a class="wordmark" href="index.html"><span class="wm-name">Book Verse</span><span class="wm-sub">Library &amp; Bookshop</span></a></div>' +
            '<nav class="mainnav" aria-label="Main"><ul>' +
            link('index.html', 'home', 'Home') + link('catalog.html', 'catalog', 'Catalog') + link('new-arrivals.html', 'new', 'New Arrivals') + link('how-it-works.html', 'how', 'How It Works') +
            '<li class="push"><a href="cart.html"' + (page === 'cart' ? ' class="active"' : '') + '>Cart <span class="count" id="cart-count"' + (n ? '' : ' hidden') + '>' + n + '</span></a></li>' +
            '<li><a href="profile.html"' + (page === 'profile' ? ' class="active"' : '') + '><span class="avatar" aria-hidden="true">' + (ini ? esc(ini) : '\u263A') + '</span>' + (name ? esc(name) : 'My Profile') + '</a></li>' +
            '</ul></nav>';
    }
    function footerHTML() {
        return '<footer class="site-footer"><div class="footer-grid">' +
            '<div><h4>Book Verse Library &amp; Bookshop</h4><p>Your gateway to infinite stories. Buy a book, read the e-book, or borrow it for a quarter of the price.</p>' +
            '<p style="margin-top:12px">123 Library Lane<br>(555) 123-4567<br><a href="mailto:support@bookverse.com">support@bookverse.com</a></p></div>' +
            '<div><h4>Explore</h4><ul><li><a href="catalog.html">Full catalog</a></li><li><a href="new-arrivals.html">New arrivals</a></li><li><a href="how-it-works.html">How borrowing works</a></li><li><a href="profile.html#library">My library</a></li></ul></div>' +
            '<div><h4>Genres</h4><ul>' + GENRES.map(function (g) { return '<li><a href="catalog.html?genre=' + encodeURIComponent(g) + '">' + esc(g) + '</a></li>'; }).join('') + '</ul></div>' +
            '</div><p class="footer-copy">\u00a9 2026 Book Verse Library. All rights reserved.</p></footer>';
    }
    function refreshChrome() {
        var c = $('#cart-count'); if (!c) return;
        var n = Cart.count(); c.textContent = n; c.hidden = !n;
    }
    function mountChrome() {
        var page = document.body.getAttribute('data-page') || '';
        var h = $('#site-header'), f = $('#site-footer');
        if (h) h.innerHTML = headerHTML(page);
        if (f) f.outerHTML = footerHTML();
    }

    /* ---------- Expose ---------- */
    window.BV = {
        BOOKS: BOOKS, GENRES: GENRES, FORMAT_NAME: FORMAT_NAME, BORROW_DAYS: BORROW_DAYS, DAY: DAY,
        Store: Store, Profile: Profile, Library: Library, Cart: Cart, Orders: Orders,
        $: $, $$: $$, esc: esc, money: money, fmtDate: fmtDate, param: param, getBook: getBook,
        borrowFee: borrowFee, lowestPrice: lowestPrice, bookCard: bookCard, toast: toast, mountChrome: mountChrome
    };

    document.addEventListener('DOMContentLoaded', mountChrome);
})();
