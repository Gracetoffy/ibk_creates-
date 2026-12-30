# IBKCREATES

Original paintings and drawings storefront from Lagos, Nigeria — built from the **Oxblood** design mockup, complete with a password-protected **Artist Studio Admin** for uploading new artwork and managing orders.

## Features

### Public Storefront (`/`)
- **Oxblood & Cream Visual System**: Cream background (`#fdfbf5`), Oxblood accent (`#6b0f18`), Blush story band (`#e9bdb4`), and bundled `Jost` & `Poppins` typography.
- **Signature Animations**: Handwritten *"Every piece has a story"* SVG stroke reveal and the *"Shop the art"* paint-splash hover effect.
- **Available Work Gallery**: Filterable by `All`, `Paintings`, and `Drawings`, with framed/full-bleed card styles, detail modal lightbox, and `Sold` badges.
- **Shopping Bag Drawer**: Add/remove pieces and submit an order inquiry directly to the backend.
- **Story Spotlight**: Full-width blush showcase controllable from Admin.
- **Custom Orders & Newsletter**: Commission request modal and footer email signup persisted on the server.

### Artist Studio Admin (`/admin`)
- **Upload New Artwork**: Drag-and-drop or file picker (`JPG`, `PNG`, `WebP`, `GIF` up to 15 MB) with live preview, category, size, price (`₦`), framing style, availability (`Available`, `Sold`, `Draft`), story text, and Story Spotlight toggle.
- **Manage Gallery**: Edit details, replace images, mark pieces Sold/Available, feature in Story Spotlight, or delete artworks.
- **Orders & Inquiries**: Track bag orders and custom commission requests with status updates.
- **Newsletter Subscribers**: View, copy all emails, or remove subscribers.
- **Site & About Settings**: Update bio, upload studio photo, replace hero banner painting, edit contact links, and change the studio password.

## Getting Started

Requires **Node.js 18+** (zero external npm dependencies).

```bash
npm start
```

- Storefront: `http://localhost:3000/`
- Admin Studio: `http://localhost:3000/admin`
- Default admin password: `ibk2026` (changeable under **Site & About**, or override with the `ADMIN_PASSWORD` environment variable)

## Project Structure

```
server.js             Zero-dependency Node.js HTTP server & REST API
public/
  index.html          Public storefront
  styles.css          Oxblood & Cream storefront styles
  app.js              Gallery, filters, modals, and bag drawer logic
  admin.html          Artist Studio Admin page
  admin.css           Admin styles
  admin.js            Upload, gallery CRUD, orders, and settings logic
  assets/             Brand SVGs and seeded artwork images
  fonts/              Bundled Jost & Poppins webfonts
```

Runtime data (`data/store.json`) and uploaded artwork photos (`uploads/`) are created automatically on first launch.
