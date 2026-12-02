# Book Verse – Library & Bookshop

Open `index.html` in a browser. No server needed.

## Where things live
- `app.js`  – the book list (BOOKS), the borrow rule (25% for 14 days), cart, library, orders, profile, and the header/footer used by every page.
- `style.css` – all styling.
- `covers/` – book cover images.

## Adding a book
1. Put the cover in `covers/`.
2. Copy one entry in the `BOOKS` list at the top of `app.js` and change it (prices are in cents: 799 = $7.99).
That's it – catalog, new arrivals, search and book page update automatically.

## Changing the borrow rule
`BORROW_DAYS` and `BORROW_RATE` at the top of `app.js`.

## Note
Profile, cart, library and orders are saved in the visitor's own browser (localStorage). Payment is a demo – no money is taken.
A real shop needs a back end (accounts, payments, e-book files).
