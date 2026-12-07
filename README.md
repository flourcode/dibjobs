# DIB Jobs

Static site (plain HTML, CSS and JavaScript) plus one AWS Lambda that calls Google Gemini.

## What goes where

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The main app: Jobs (the board, home), Tailor a resume, Tracker |
| `jobs.json` | The listings. Managed from the `/add/` page |
| `add/`, `assets/add.js` | Your page for adding and managing listings. Unlisted and kept out of search engines |
| `assets/job-pages.js` | The templates for job pages, the employer page and the sitemap. Used by both `/add/` and the command-line generator |
| `tools/build-jobs.mjs` | Optional command-line generator. Writes the same files `/add/` puts in its zip |
| `jobs/`, `employers/`, `add/index.html`, `sitemap.xml` | Generated. Do not edit by hand |
| `screen/` | Recruiter page. Uses the same Lambda (`recruiter_screen` request) |
| `onepage/` | One-page resume tool (standalone) |
| `vendor/` | pdf.js and mammoth, used to read resume files in the browser |
| `favicon.*`, `apple-touch-icon.png`, `icon-*.png`, `site.webmanifest` | Icons |
| `og-jobs-2x.png`, `og-recruiters-2x.png` | 2400x1260 share images: the first for the main site and its About, Privacy and Terms pages, the second for `/screen/`. Give a file a new name whenever its picture changes, because LinkedIn caches by address |
| `robots.txt`, `sitemap.xml` | Search engine files |
| `lambda.js` | Backend source. Deploy it to Lambda as `index.mjs`. It does not need to be on the web server. |

## Deploying the site

Upload everything except `lambda.js` and this README to the web root. When `assets/app.js`, `assets/app.css` or `assets/files.js` change, bump the `?v=` number on their references in all five HTML pages (currently `?v=61`). The generated pages take their number from `add/index.html` (when built on `/add/`) or `index.html` (when built from the command line), so change it in `add/index.html` too.

## Deploying the Lambda

- Runtime Node.js 20 or newer, handler `index.handler`, timeout 60 s, memory 256 MB.
- Function URL with CORS configured for `https://dibjobs.com`. Leave `SEND_CORS_HEADERS` unset (or `false`) so headers are not sent twice.
- Environment: `GEMINI_API_KEY` (required), `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), optional `ALLOWED_ORIGINS`, `RATE_LIMIT_PER_MINUTE`, `RATE_LIMIT_PER_HOUR`, `GEMINI_TIMEOUT_MS`.
- Health check: open the Function URL in a browser. It returns `{ ok, service, version, model, ready }`.

## Privacy

Resume files are parsed in the browser. Text is sent to the Lambda only when the user tailors a resume or uses one of the tools around it. The Lambda does not log or store resumes, job descriptions, questions, or the answers a user gives to follow-up questions. Saved resumes, saved answers and the tracker (which keeps each job's tailored resume, source resume and answers) live in the browser's localStorage.

The page asks for the rewrite (`tailor_resume`) at the same moment as the fit analysis (`resume_match`), so every run makes two Gemini calls at once. Lambda 3.10.0 or later accepts a rewrite request with no analysis attached; with an older Lambda the page falls back to asking after the analysis. Find Jobs only builds links to LinkedIn, ClearanceJobs, Indeed and Google.


## About, Privacy and Terms

- `about/`, `privacy/` and `terms/` are plain pages that share `assets/app.css`. Upload the three folders next to `index.html`.
- The About page is written in Mark's name from the QuotaBird About page; edit it freely.
- The Privacy and Terms pages describe what this build actually does. If you change what is sent, stored or counted, update the Privacy page and its date. Have the Terms reviewed by a lawyer before relying on them.
- Contact address used on these pages: mark@quotabird.com (search the three files to change it).


## The job board

The home page lists the openings in `jobs.json`. Each has its own page at `/jobs/<id>/`.

### Add or change an opening

1. On the employer's own careers page, open the opening.
2. Open `https://dibjobs.com/add/` and paste the link (or click the "Add to DIB Jobs" bookmark from the employer's page, which does both). It reads the page and drafts the listing. If the page will not read, paste its text instead, or fill the form in by hand.
3. Check every field against the employer's page and put the summary in your own words. Add your own read in "My read" if you have one. Save.
4. Repeat for as many openings as you like. Your work is kept in that browser until you discard it.
5. Press "Download the update (.zip)", unzip it, and upload its contents over the site folder. Nothing needs to be run.

The same page extends, closes, removes and sponsors listings, and removes the example listings.

What is kept: the facts (title, company, location, clearance, pay), your summary, and the link to the employer's page. The posting's own text is never saved or published. It is sent to the Lambda once to draft the listing and then dropped. A `description` field in `jobs.json`, if one is ever added by hand, is ignored and stripped.

Only list openings from the employer's own site, and always link there. Do not copy listings from LinkedIn, Indeed, ClearanceJobs or other boards.

Fields in `jobs.json`: `id` (lower-case, hyphens; it becomes the URL and is fixed once published), `title`, `company`, `role_type`, `market`, `location`, `remote` (Remote, Hybrid, On site), `clearance`, `pay`, `summary` (list), `take`, `url` (the employer's application page; required for a real opening), `posted`, `expires`, `sponsored_until`, `requirements` (list: what they ask for, in your own words), `link_reads` (`false` when the employer's page can't be read automatically).

When a visitor presses "Tailor my resume" on a listing, the site reads the employer's page. If that fails, or the listing has `link_reads: false`, it tailors from the listing itself (facts, summary and requirements) and tells the visitor they can paste the full description for a closer match. The fuller the "What they ask for" lines, the better that tailoring is.

The six entries marked `"example": true` are made-up placeholders. They are labelled as examples and disappear from the board as soon as one real opening is listed. "Remove the example listings" on `/add/` deletes them.

An opening past its `expires` date drops off the board by itself and its page says it has closed. A removed opening's page stays on the server until you delete its folder; it also says the opening has closed, because it checks `jobs.json`.

If you prefer the command line: edit `jobs.json`, run `node tools/build-jobs.mjs` from the site folder, and upload the folder. It prints anything it skipped and why.

### Sponsor an opening

On `/add/`, press "Sponsor 30 days" on the listing, download the update and upload it. The listing is pinned to the top of the board and of every filter it matches, labelled Sponsored, until that date, then returns to normal by itself.

### Curating the board

"Your listings" on `/add/` shows how many openings are live against a target of 25, how many employers, how many were added this week, and the mix by role type, remote and clearance, with gaps marked. A live listing older than 14 days is flagged so you can check the posting is still open.

"Why I picked it" (the `take` field) shows on the board card and the job page. The line above the listings (the `byline` field, under Settings) says who picks the jobs; it shows once a real opening is listed.

Under "Settings" on the same page: the Stripe Payment Link (when set, the employer page shows a pay button) and the address the employer form sends to.

### The 30-day report

The site sends these Google Analytics 4 events, each with `job_id`, `company` and `sponsored`:

- `job_view`: a job page was opened
- `apply_click`: someone clicked through to the employer's application page. Its `placement` is `job_page` or `tailored_resume` (the apply button next to a finished resume), so a report can say how many people tailored a resume and then went to apply
- `marked_applied`: someone confirmed they applied and saved it to their tracker
- `posting_apply_click`: the same button on a posting the visitor pasted themselves. Counted only; no link or job is sent
- `job_open`, `job_tailor_click`: clicks on a listing on the board
- `job_tailor_start`: tailoring started from a listing

In GA4, register `job_id` once as an event-scoped custom dimension (Admin, Custom definitions). Then Explore, free-form: rows `job_id`, columns `Event name`, values `Event count`, for the 30 days. New custom dimensions only collect from the day they are registered, so do this before the first sponsored listing goes up.

### Lambda

`draft_listing` (Lambda 3.13.0, which adds the "What they ask for" lines) powers the `/add/` page. The board and job pages need no Lambda.
