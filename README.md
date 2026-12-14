# ArenaBook — Sports Court Booking & Player Matching Prototype

**Live Demo:** [https://ali-zakaria-gh.github.io/ArenaBook-Court-Booking/](https://ali-zakaria-gh.github.io/ArenaBook-Court-Booking/)

**ArenaBook** is an interactive, multi-role frontend web prototype for booking sports courts (**Football**, **Basketball**, **Padel**, **Tennis**, and **Volleyball**) and finding teammates for open matches. Built with pure HTML5, CSS3, and Vanilla JavaScript using browser `localStorage` for client-side state persistence.

> **Note:** This repository is a **client-side interactive frontend prototype** — all bookings, payments, analytics, and role switches are simulated locally in the browser with zero backend required.

---

## Screenshots

### Player View — Browse & Filter Sports Courts
![ArenaBook Player View](docs/screenshots/player-courts.png)

### Court Owner View — Analytics & Reservations
![ArenaBook Owner Analytics](docs/screenshots/owner-analytics.png)

### Admin View — Platform Control Center
![ArenaBook Admin Control Center](docs/screenshots/admin-control.png)

---

## Features

- **Player Experience:**
  - Browse and filter sports arenas by sport category or search query.
  - Interactive court booking modal with time-slot selection and simulated checkout.
  - **Find Players:** Join or create open match requests to fill teams.
  - **My Bookings:** Track upcoming and past reservations.
- **Court Owner Experience:**
  - Revenue and occupancy **Analytics** dashboard.
  - **Manage Reservations** and **Manage Courts** (add/edit court listings).
- **Administrator Experience:**
  - **Control Center** overview, **Moderation** queue, and **Financials** reporting.
- **Instant Role Switcher:** Switch seamlessly between **Player**, **Owner**, and **Admin** roles in the top bar.
- **Zero Dependencies:** Pure HTML5, CSS3, and Vanilla JS — deploys directly to **GitHub Pages**.

---

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/Ali-Zakaria-gh/ArenaBook-Court-Booking.git
   cd ArenaBook-Court-Booking
   ```
2. Open `index.html` directly in any modern web browser.

---

## Live Demo via GitHub Pages

1. Open repository **Settings** → **Pages**.
2. Under **Build and deployment**, select **Deploy from a branch** → `main` / `/ (root)` and click **Save**.

---

## Project Structure

```text
ArenaBook-Court-Booking/
├── index.html                        # Multi-role SPA layout & booking modals
├── style.css                         # Dark-mode sports UI design system
├── state.js                          # Client-side state & localStorage persistence
├── app.js                            # Views, filtering, booking, matching & analytics logic
├── assets/                           # Sports arena imagery (Football, Padel, Basketball, Tennis, Volleyball)
├── docs/screenshots/                 # Preview screenshots for all 3 roles
└── README.md                         # Documentation
```
