# Contact page: live chat first, no "fully booked" notice

Approved by Sam on 19 Dec 2026.

## Why

Selfy is taking bookings again, so the "fully booked until Q3 2027" wording must go. The contact page only offers a form. Sam wants live chat over email, and always wants people pointed to opening an account or logging in to book or find out more.

## Remove

- The top bar, the first-visit pop-up and the contact page note: the whole `src/components/booking-notice/` folder, its use in `src/app/layout.tsx`, and the header offset it publishes (`--sb-h`).
- Any test or e2e step that dismisses the pop-up.

## Contact page order

1. **Live chat card** (first and most prominent).
   - Title "Live chat". Line: "Monday to Friday, 9am to 5pm UK time".
   - Status: in hours, a blue dot and "Online now". Outside hours and on bank holidays, a grey dot, "Away until Monday 9am" (worked out, e.g. "until tomorrow 9am"), then "Our assistant can answer questions and take your enquiry now."
   - Main button "Start a chat". It opens the same chat as the floating button (shared loader, same "Opening chat…" state and 8-second fallback).
2. **Account card.** "Book or see your details". Create an account to book, see prices and track your event. Primary "Create an account" (https://app.selfy.photo/sign-up), outline "Log in" (https://app.selfy.photo/sign-in).
3. **Form**, now titled "Prefer to write?", kept as the fallback. Email and phone stay in Contact details, not repeated or promoted.

## Online status

- Source: `GET https://app.selfy.photo/api/public/support-status`, which returns `{ open: boolean, nextOpen: ISO string | null }` from the platform's working hours and bank holidays. The website and the bot then always agree.
- Until that exists, or if it fails, the site works it out itself: Monday to Friday, 9:00 to 17:00 Europe/London.
- Refresh every 60 seconds while the page is open. Render no status on the server, to avoid a wrong first paint; show the hours line straight away.

## Style

British English, no em dashes. Blue accent #006ED6 or #4DA8FF, no green, amber, orange, brown or beige. No accent strokes on containers. Outline secondary buttons. Match the existing card look on the page.

## Testing

Unit tests for the status calculation: 16:59 and 17:00, 08:59 and 09:00, Saturday, Sunday, both clock changes, and a fetched bank holiday. Component tests for the card states and the shared chat opener. Before and after screenshots of the contact page and the home page top, desktop and mobile.
