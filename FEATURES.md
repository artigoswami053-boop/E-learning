# The Fortune Academy website: feature list

Last updated: 4 Dec 2026

## ✅ Done (added to the website)

### Design and motion
| # | Feature | Where |
|---|---|---|
| 1 | Krackerz-style design: Motel + Geist fonts, scallop shapes, clouds, stickers | Whole site |
| 2 | Purple + orange colour scheme (BYJU'S style) | Whole site |
| 3 | Intro loader, hero word-flip, fan cards with hover | Top of page |
| 4 | Scroll progress bar, ribbon that follows scroll speed, floating doodles | Whole site |
| 5 | Stacked sticky course cards (desktop) | Courses |
| 6 | Curtain parallax: testimonials stay, faculty slides over | Testimonials → Faculty |
| 6b | Testimonials move on their own **and** can be scrolled by hand (drag with mouse, swipe on phone) | Testimonials |
| 7 | Pencil cursor; hand cursor on buttons | Desktop |
| 8 | Draggable stickers board | Top Categories |
| 9 | Phone layout for every section | Phone |
| 9b | Compact phone view: less space between sections (page about 33% shorter); courses, About cards and Parents points are swipe carousels with dots | Phone |

### Getting enrolments
| # | Feature | Where |
|---|---|---|
| 10 | Free demo booking form → opens WhatsApp with details filled in (+ leads saved in the browser) | "Book your free demo" section |
| 11 | Course filter chips + search | Courses |
| 12 | Course details popup (what you'll learn, enroll, demo, WhatsApp) | "View details" on each course |
| 13 | 3-question course-finder quiz | Below courses |
| 14 | FAQ (6 questions) | FAQ section |
| 15 | Google Map + directions + call buttons | Footer |
| 16 | Phone action bar: Call / WhatsApp / Free Demo | Bottom of screen on phone |
| 17 | One-time "Try a free class" offer popup | After 35 s or when leaving |
| 18 | Back-to-top button, SEO tags, Google rich-result data | Whole site |

### New in this round
| # | Feature | Where |
|---|---|---|
| 19 | **AI chat support (TFA Assistant)** with a cute blinking robot icon: answers questions about courses, demo, location, certificate, fees policy; buttons to book a demo, open a course, or talk to the team on WhatsApp. Replies in the language the user writes in | Round robot button, bottom-right |
| 20 | **WhatsApp button on the right edge, middle of the screen** (slides out on hover) | Right side |
| 21 | **Save for later (wishlist)**: ♥ on every course; saved list with "Send list on WhatsApp" | ♥ on cards + ♥ in header |
| 22 | **Course compare**: compare up to 3 courses side by side (category, best for, level, fee, mode, certificate, topics) | "Compare" on cards → bar at bottom |
| 23 | **Share course**: WhatsApp, Facebook, LinkedIn, copy link (phone uses the phone's own share menu). A shared link opens that course directly | Share icon on cards and in details popup |
| 24 | **Exit survey**: "What stopped you from joining today?" with a helpful next step for each answer | Shown once, when leaving |
| 25 | **Parents section** for I-Sense School (CBSE/GSEB, personal attention, online/offline, a real parent's review) | Before the demo form |
| 26 | **Learning path / roadmap**: 6 steps on a curvy road (3+3 on desktop, 2-2-2 on phone) that draws itself as you scroll; each course's topics now show as a numbered learning path in its details popup | "Your road to success" section |
| 27 | **Dark mode** (moon button) | Header |
| 28 | **Google reviews badge** | Testimonials + footer map card |

## ⏳ Needs your input (ready in the code, waiting for real data)

| What | Why it's waiting | How to finish |
|---|---|---|
| **AI key for the chatbot** | The AI needs a Claude API key on the server. Without it, the chatbot still works with built-in answers. | Start the server with `ANTHROPIC_API_KEY=your-key node server.js`, or run `ant auth login`. |
| **Hosting with Node.js** | The AI chat uses `server.js` (`/api/chat`). Plain WordPress/static hosting can't run it. | Host on any Node.js server (Render, Railway, a VPS), or the chatbot falls back to built-in answers. |
| **Google rating number** | I couldn't find a public Google listing with a rating for TFA, and a made-up rating would be wrong. | In `site/assets/tfa-features.js` → `CONFIG.google`, fill `rating` (e.g. `'4.9'`), `count` and your Google profile `url`. The badge will then show stars + "N reviews on Google". |
| **Google Sheet for leads** | Demo-form leads and survey answers go to WhatsApp and the visitor's browser only. | Make a Google Apps Script web app and paste its URL in `CONFIG.sheetUrl`. |
| **Social media links** | Footer Facebook / Instagram / YouTube / LinkedIn icons point to `#`. | Send the real profile links. |
| **Fees & batch timings** | Not shown anywhere on purpose (no real data). Chatbot and survey send people to WhatsApp for these. | Share them if you want them on the site. |
| **Motel font licence** | "Highway Motel" is a paid font. | Buy a web licence before going live, or switch to a free display font. |

## 🗑️ Removed on request

- Bigger-text (Aa) button
- Footer lines "Copyright 2025 The Fortune Academy" and "Powered by The Digital Connect"

## 💡 Not done yet (ideas for next time)

- Online payment / enrol-and-pay on the site
- Hindi and Gujarati versions of the whole page
- Google Analytics / Meta Pixel to measure enquiries
- Blog / free study resources section
- Upcoming events & workshops calendar
- Student success stories with video
- Refer-a-friend offer
- Scholarship / free assessment test
