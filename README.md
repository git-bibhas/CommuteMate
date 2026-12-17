# 🚕 CommuteMate

A responsive campus ride and cab share board for Bennett University students. Post a cab or auto trip, find co-passengers heading the same way, see the estimated fare per person, and reserve a seat.

Built as a Web Development mini-project (course 2026FSWD100) with **HTML5, CSS3 and JavaScript** only: no frameworks, no build step.

**Live demo:** https://github-beast.github.io/CommuteMate/ *(works once GitHub Pages is switched on for this repository)*

![CommuteMate home page on desktop](screenshots/home.png)

## Features

- **Ride board:** cards showing destination, pickup point and time, rider, vehicle, total fare, seats left and estimated split per person
- **Search and filter:** keyword search (destination, zone, pickup, rider, vehicle) plus a destination-zone dropdown
- **Post a ride:** nine-field form with validation messages and a live "split per person" preview
- **Join a ride:** reserves a seat, shows the rider's contact, and disables the button with a "Ride Full" badge at zero seats
- **Saved in the browser:** rides persist across reloads using `localStorage`
- **Responsive:** CSS Grid and Flexbox layout that collapses to one column below 768 px
- **Place suggestions:** drop-location and search suggestions from the free [Photon](https://photon.komoot.io) geocoder (OpenStreetMap data); needs an internet connection

## How the fare split works

`split per person = ceil(total fare / (open seats + 1))`. The `+ 1` counts the rider who posted the trip.

## Run it

No installation needed. Download or clone the repository and open `index.html` in a browser.

## Project structure

```
CommuteMate/
├── index.html    page structure and content
├── style.css     theme, layout and responsive rules
├── script.js     rendering, filtering, form logic, storage
└── screenshots/  images used in this README
```

## Mobile view

![CommuteMate on a 375 px screen](screenshots/mobile.png)

## Limitations

This is a front-end prototype, not a production service.

- No backend: each person sees only the rides saved in their own browser, so rides are not shared between users or devices
- No login or identity verification
- Contact details are visible to anyone who joins a ride
- Ride cards are rendered from user-entered text without sanitising it
- The 1–4 seat limit and the contact format are not enforced in the JavaScript validation, and the same user can join a ride more than once
- At very narrow widths the header logo and links wrap awkwardly

## Future scope

Shared database, Bennett email login, real-time seat updates, ride cancellation and expiry, notifications, a collapsible mobile menu, and UPI-based fare splitting.

## Team

| Member | Enrollment No. | Focus |
|---|---|---|
| Bibhas Bhattacharjee (team leader) | S26CSEU0682 | UI/UX, HTML and CSS |
| Darsh Jha | S26CSEU0733 | JavaScript and documentation |
| [Name] | [Enrollment No.] | [Focus] |
| [Name] | [Enrollment No.] | [Focus] |

Web Development course, School of Computer Science Engineering and Technology, Bennett University, Greater Noida. Submitted to Dr. Himanshu Sharma.
