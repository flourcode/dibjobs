// DIB Jobs: everything the listings turn into, as text. One module, used twice:
//   - tools/build-jobs.mjs runs it with Node and writes the files into the site folder;
//   - the owner's page (/add/) runs it in the browser and hands the same files back as a zip.
// It reads no files and writes none, so both get exactly the same pages.
export const SITE = 'https://dibjobs.com';
export const ROLE_TYPES = ['Account executive', 'Partner sales', 'Business development', 'Capture', 'Sales leadership', 'Sales engineering', 'Other'];
export const ID_RULE = /^[a-z0-9][a-z0-9-]{2,80}$/;
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
export const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
export const niceDate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${day} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`; };

// data: the contents of jobs.json. opts: { version, today: 'YYYY-MM-DD', hasOnepage }.
export function buildSite(data, opts = {}) {
    const VERSION = String(opts.version || '1'), today = opts.today || new Date().toISOString().slice(0, 10);
    const problems = [], seen = new Set();
    const jobs = (Array.isArray(data.jobs) ? data.jobs : []).filter((j, i) => {
        const where = `jobs[${i}]${j && j.id ? ' (' + j.id + ')' : ''}`;
        if (!j || !ID_RULE.test(j.id || '')) { problems.push(`${where}: "id" must be lower-case letters, numbers and hyphens`); return false; }
        if (seen.has(j.id)) { problems.push(`${where}: this id is used twice`); return false; }
        if (!j.title || !j.company) { problems.push(`${where}: needs a title and a company`); return false; }
        if (!j.example && !safeUrl(j.url)) { problems.push(`${where}: a real opening needs "url", the employer's own application page`); return false; }
        ['posted', 'expires', 'sponsored_until'].forEach(k => { if (j[k] && !isDate(j[k])) problems.push(`${where}: "${k}" should look like 2026-12-31`); });
        if (typeof j.description === 'string' && j.description.trim()) problems.push(`${where}: "description" is no longer used and is left out of what is published. Remove it: the posting's own text should stay on the employer's site`);
        seen.add(j.id); return true;
    });

    const head = (title, description, url, depth, extra = '') => `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${esc(title)}</title>
        <meta name="description" content="${esc(description)}">
        <meta name="theme-color" content="#ffffff">
        <meta name="color-scheme" content="light">
        <link rel="canonical" href="${url}">
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="DIB Jobs">
        <meta property="og:title" content="${esc(title)}">
        <meta property="og:description" content="${esc(description)}">
        <meta property="og:url" content="${url}">
        <meta property="og:image" content="${SITE}/og-jobs-2x.png">
        <meta property="og:image:width" content="2400">
        <meta property="og:image:height" content="1260">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${esc(title)}">
        <meta name="twitter:description" content="${esc(description)}">
        <meta name="twitter:image" content="${SITE}/og-jobs-2x.png">
        <link rel="icon" href="${depth}favicon.ico" sizes="48x48">
        <link rel="icon" type="image/svg+xml" href="${depth}favicon.svg">
        <link rel="apple-touch-icon" href="${depth}apple-touch-icon.png">
        <link rel="manifest" href="${depth}site.webmanifest">
        <link rel="preload" href="${depth}assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
        <link rel="stylesheet" href="${depth}assets/app.css?v=${VERSION}">
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-N10ZLNFZHE"></script>
        <script>
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-N10ZLNFZHE');
        </script>${extra}
    </head>
    <body>
    <svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
        <symbol id="i-chevron" viewBox="0 -960 960 960"><path d="M469-358q-5-2-10-7L261-563q-9-9-8.5-21.5T262-606q9-9 21.5-9t21.5 9l175 176 176-176q9-9 21-8.5t21 9.5q9 9 9 21.5t-9 21.5L501-365q-5 5-10 7t-11 2q-6 0-11-2Z"/></symbol>
    </svg>
    <div class="app">
    <header class="site-header">
        <a class="brand" href="${depth}">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><path fill="#2b8fd9" d="M50 5.5 95.2 38.3 77.9 91.5H22.1L4.8 38.3z"/><path fill="#fff" d="M50 31 71.4 46.5 63.2 71.7H36.8L28.6 46.5z"/></svg>
            <span class="brand-title">DIB Jobs</span>
        </a>
        <nav class="nav" id="mainTabs" aria-label="Sections">
            <a class="nav-item" href="${depth}" aria-current="page">Jobs</a>
            <a class="nav-item" href="${depth}#tailor">Tailor a resume</a>
            <a class="nav-item" href="${depth}#tracker">Tracker</a>
        </nav>
        <button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="navMore">Menu<svg class="icon"><use href="#i-chevron"/></svg></button>
        <div class="nav-more" id="navMore">
            <a class="nav-item" href="${depth}employers/">For employers</a>
            <a class="nav-item promote" href="${depth}employers/#promote">Promote a job &middot; $300</a>
            <a class="nav-item menu-only" href="${depth}about/">About</a>
            <a class="nav-item menu-only" href="${depth}privacy/">Privacy</a>
            <a class="nav-item menu-only" href="${depth}terms/">Terms</a>
        </div>
    </header>
    <main>`;

    const foot = (depth, script = '') => `</main>
    <footer class="site-footer">
        <nav class="foot-links" aria-label="About this site">
            <a href="${depth}about/">About</a><a href="${depth}privacy/">Privacy</a><a href="${depth}terms/">Terms</a><a href="${depth}employers/">For employers</a>
        </nav>
        <p>Free for job seekers. Sponsored listings are paid for by the employer and labelled.<br>Not affiliated with the U.S. government or Amazon.</p>
    </footer>
    </div>
    <script>
    (function(){var n=document.getElementById('navMore'),t=document.getElementById('navToggle');if(!n||!t)return;function s(o){n.classList.toggle('open',o);t.setAttribute('aria-expanded',o?'true':'false');}t.addEventListener('click',function(e){e.stopPropagation();s(!n.classList.contains('open'));});document.addEventListener('click',function(e){if(!n.contains(e.target))s(false);});document.addEventListener('keydown',function(e){if(e.key==='Escape')s(false);});})();
    </script>${script}
    </body>
    </html>
    `;

    function jobPage(j) {
        const url = `${SITE}/jobs/${j.id}/`, apply = safeUrl(j.url), summary = (Array.isArray(j.summary) ? j.summary : []).filter(Boolean), reqs = (Array.isArray(j.requirements) ? j.requirements : []).filter(Boolean);
        const title = `${j.title} at ${j.company} | DIB Jobs`;
        const description = [j.role_type, j.market, j.location, j.clearance && 'Clearance: ' + j.clearance].filter(Boolean).join('. ') + '. ' + (summary[0] || '');
        const facts = [['Sells to', j.market], ['Role type', j.role_type], ['Location', [j.location, j.remote].filter(Boolean).join(' / ')], ['Clearance', j.clearance], ['Pay', j.pay || 'Not published in the posting']].filter(f => f[1]);
        // Search engines get a JobPosting only for a real opening that carries its dates.
        const ld = !j.example && isDate(j.posted) ? `
        <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title, description: [summary.join(' '), facts.map(f => f[0] + ': ' + f[1]).join('. ')].filter(Boolean).join(' '), datePosted: j.posted, validThrough: isDate(j.expires) ? j.expires : undefined,
            hiringOrganization: { '@type': 'Organization', name: j.company }, jobLocation: { '@type': 'Place', address: j.location || 'United States' }, jobLocationType: /remote/i.test(j.remote || '') ? 'TELECOMMUTE' : undefined, applicantLocationRequirements: /remote/i.test(j.remote || '') ? { '@type': 'Country', name: 'USA' } : undefined, directApply: false, url }).replace(/</g, '\\u003c')}</script>` : '';
        return head(title, description.trim(), url, '../../', (j.example ? '\n    <meta name="robots" content="noindex">' : '') + ld) + `
        <article class="view job-page" id="jobPage" data-job-id="${esc(j.id)}" data-company="${esc(j.company)}" data-sponsored-until="${esc(j.sponsored_until || '')}" data-expires="${esc(j.expires || '')}">
            <p class="body-md"><a class="jump-link" href="../../">All jobs</a></p>
            <div class="page-intro">
                <p class="listing-tags"><span class="tag-sponsored" id="sponsoredTag" hidden>Sponsored</span>${j.example ? '<span class="tag-example">Example listing</span>' : ''}<span class="tag-role">${esc(j.role_type || '')}</span></p>
                <h1 class="h1">${esc(j.title)}</h1>
                <p class="lede">${esc(j.company)}</p>
            </div>
            ${j.example ? '<p class="board-note"><b>This is an example listing</b> from a made-up employer, shown so you can see how a job page works. There is nothing to apply for.</p>' : ''}
            <p class="board-note closed" id="closedNote" hidden><b>This opening has closed.</b> The other jobs are on the <a href="../../">home page</a>.</p>
            <dl class="job-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <div class="job-actions">
                ${apply ? `<a class="btn primary" id="applyBtn" href="${esc(apply)}" target="_blank" rel="noopener${j.sponsored_until ? ' sponsored' : ''}">Apply on company site</a>` : ''}
                <a class="btn${apply ? '' : ' primary'}" id="tailorBtn" href="../../?tailor=${encodeURIComponent(j.id)}#tailor">Tailor my resume for this role</a>
            </div>
            <p class="body-sm muted">Applying happens on the employer's own site. Tailoring is free, needs no sign-up, and starts with this job already filled in.</p>
            ${summary.length ? `<section><h2 class="h3">What you'd actually do</h2><ul class="job-do">${summary.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="body-sm muted">A plain-words summary of the posting. The employer's page is the authority.</p></section>` : ''}
            ${reqs.length ? `<section><h2 class="h3">What they ask for</h2><ul class="job-do">${reqs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
            ${j.take ? `<section class="job-take"><h2 class="h3">Why I picked it</h2><p class="body-md">${esc(j.take)}</p></section>` : ''}
            <p class="body-sm muted">${[isDate(j.posted) && 'Listed ' + niceDate(j.posted), isDate(j.expires) && 'Open on DIB Jobs until ' + niceDate(j.expires)].filter(Boolean).join('. ')}${isDate(j.posted) || isDate(j.expires) ? '.' : ''}</p>
        </article>
    ` + foot('../../', `\n<script src="../../assets/job.js?v=${VERSION}"></script>`);
    }

    function employersPage() {
        const email = /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(data.contact_email || '') ? data.contact_email : 'mark@quotabird.com';
        const pay = safeUrl(data.payment_link);
        return head('Promote a federal sales, BD or capture job | DIB Jobs', 'Put one opening in front of people who sell to the federal government: 30 days of featured placement, a spotlight in the weekly LinkedIn jobs post, and a report of views and apply clicks. $300.', `${SITE}/employers/`, '../').replace('<a class="nav-item" href="../" aria-current="page">Jobs</a>', '<a class="nav-item" href="../">Jobs</a>').replace('<a class="nav-item" href="../employers/">For employers</a>', '<a class="nav-item" href="../employers/" aria-current="page">For employers</a>') + `
        <article class="view employer-page">
            <div class="page-intro">
                <p class="eyebrow">For employers</p>
                <h1 class="h1">Put your opening in front of people who sell to the federal government.</h1>
                <p class="lede">DIB Jobs lists federal sales, business development, capture and partner roles. Promote one opening for 30 days, or screen the candidates you already have.</p>
            </div>
            <div class="two-products">
                <a href="#promote"><span class="title-md">Promote a job &middot; $300</span><span class="body-md">One opening, featured for 30 days, with a LinkedIn spotlight and a report of the response.</span></a>
                <a href="../screen/"><span class="title-md">Screen candidates &middot; free</span><span class="body-md">Rank a stack of resumes against one role, with the same must-have checks for every candidate.</span></a>
            </div>

            <section id="promote">
                <h2 class="h2">Promote a job</h2>
                <div class="offer">
                    <div class="price-card">
                        <p class="price">$300<small>one opening, 30 days</small></p>
                        <ul>
                            <li><strong>Featured placement for 30 days.</strong> Your opening sits at the top of the home page and of every filter it matches, labelled Sponsored.</li>
                            <li><strong>One spotlight in the weekly LinkedIn jobs post.</strong> The other picks in that post stay editorial.</li>
                            <li><strong>A report after 30 days.</strong> How many people opened your job page and how many clicked through to your application page.</li>
                        </ul>
                    </div>
                    <div class="stack">
                        <p class="title-md">What a sponsored listing looks like</p>
                        <ol class="listings">
                            <li class="listing sponsored"><span class="listing-main">
                                <span class="listing-tags"><span class="tag-sponsored">Sponsored</span><span class="tag-example">Example listing</span><span class="tag-role">Account executive</span></span>
                                <span class="listing-title">Federal Account Executive, DoD</span>
                                <span class="listing-company">Harborlight Software</span>
                                <span class="listing-facts">Department of Defense / Arlington, VA / Hybrid / Active Secret</span>
                                <span class="listing-pay">$280K to $340K OTE</span>
                            </span></li>
                        </ol>
                        <p class="body-md muted">Each listing has its own page with the agency or market, role type, location, clearance, pay when you publish it, and a plain-words summary of the work. Candidates apply on your site.</p>
                    </div>
                </div>
            </section>

            <section>
                <h2 class="h3">How it works</h2>
                <ol class="steps-plain">
                    <li><span>Send the link to the live requisition and a work email, using the form below.</span></li>
                    <li><span>We check that the opening is live and is a federal sales, BD, capture or partner role. If it is not a fit, we say so and nothing is charged.</span></li>
                    <li><span>You get a payment link for $300. The listing goes up when it is paid.</span></li>
                    <li><span>After 30 days you get the report by email, and the placement ends.</span></li>
                </ol>
            </section>

            <section>
                <h2 class="h3">What the $300 does and does not buy</h2>
                <p class="body-md">It buys the placement, the LinkedIn spotlight and the report. It does not buy a number of applicants or a hire, and the report counts views and clicks on DIB Jobs only: what happens on your application page is yours to see. Listing a relevant opening without promotion stays free.</p>
            </section>

            <section>
                <h2 class="h3">Send an opening</h2>
                <form class="promote-form" id="promoteForm" novalidate data-email="${esc(email)}">
                    <label class="field"><span class="field-label">Work email</span><input type="email" id="pfEmail" autocomplete="email" required maxlength="120" aria-describedby="pfError"></label>
                    <label class="field"><span class="field-label">Link to the live requisition</span><input type="url" id="pfUrl" required maxlength="500" placeholder="https://" aria-describedby="pfError"></label>
                    <label class="field"><span class="field-label">Company <span class="optional">optional</span></span><input type="text" id="pfCompany" autocomplete="organization" maxlength="100"></label>
                    <label class="field"><span class="field-label">Anything we should know <span class="optional">optional</span></span><textarea id="pfNote" rows="3" maxlength="800"></textarea></label>
                    <p class="field-error" id="pfError" role="alert" hidden></p>
                    <div class="row"><button class="btn primary" type="submit">Send this opening</button>${pay ? `<a class="btn" href="${esc(pay)}" target="_blank" rel="noopener">Already agreed? Pay $300</a>` : ''}</div>
                    <p class="body-sm muted" id="pfAfter" hidden>Your email app should have opened with the details filled in. If it did not, send the link to <a href="mailto:${esc(email)}">${esc(email)}</a>.</p>
                    <p class="body-sm muted">This opens an email to ${esc(email)} in your own email app. Nothing you type here is stored by this site.</p>
                </form>
            </section>
        </article>
    ` + foot('../', `
    <script>
    (function(){var f=document.getElementById('promoteForm');if(!f)return;var $=function(i){return document.getElementById(i);};
    f.addEventListener('submit',function(e){e.preventDefault();var em=$('pfEmail').value.trim(),u=$('pfUrl').value.trim(),err=$('pfError'),ok=true,msg='';
    var okUrl=false;try{var x=new URL(u);okUrl=/^https?:$/.test(x.protocol)&&x.hostname.indexOf('.')>0;}catch(_){}
    if(!/^[^@\\s]+@[^@\\s]+\\.[a-z]{2,}$/i.test(em)){ok=false;msg='Add a work email so we can reply.';$('pfEmail').focus();}
    else if(!okUrl){ok=false;msg='Add the full link to the live requisition, starting with https://';$('pfUrl').focus();}
    err.hidden=ok;err.textContent=msg;if(!ok)return;
    var body=['Requisition: '+u,'Work email: '+em,$('pfCompany').value.trim()&&('Company: '+$('pfCompany').value.trim()),$('pfNote').value.trim()&&('Note: '+$('pfNote').value.trim())].filter(Boolean).join('\\n');
    if(typeof gtag==='function')gtag('event','promote_request',{transport_type:'beacon'});
    $('pfAfter').hidden=false;
    location.href='mailto:'+f.dataset.email+'?subject='+encodeURIComponent('Promote a job on DIB Jobs')+'&body='+encodeURIComponent(body);});})();
    </script>`);
    }


    // The owner's tool for adding and managing listings. Unlisted and not indexed; its behaviour is in assets/add.js.
    function addPage() {
        return head('Manage listings | DIB Jobs', 'Add and manage the openings on DIB Jobs.', `${SITE}/add/`, '../', '\n    <meta name="robots" content="noindex, nofollow">').replace(' aria-current="page">Jobs</a>', '>Jobs</a>') + `
        <article class="view owner-page" id="ownerPage">
            <div class="page-intro">
                <p class="eyebrow">Site owner</p>
                <h1 class="h1">Manage listings</h1>
                <p class="lede">Paste the link to an opening on the employer's own site. Check the draft, add it, and download the update when you are done.</p>
            </div>
            <p class="board-note" id="ownDraftNote" hidden></p>

            <section class="owner-card" aria-labelledby="ownAddTitle">
                <h2 class="h3" id="ownAddTitle">1. Add an opening</h2>
                <form class="owner-quick" id="ownQuick" novalidate>
                    <label class="field"><span class="field-label">Link to the opening on the employer's site</span><input type="url" id="ownLink" maxlength="500" placeholder="https://" autocomplete="off"></label>
                    <details class="owner-paste"><summary>The link will not read? Paste the posting's text</summary>
                        <label class="field"><span class="field-label">Posting text</span><textarea id="ownText" rows="6"></textarea><span class="body-sm muted">Used once to draft the fields. It is not saved or published: the posting's wording stays on the employer's site.</span></label></details>
                    <p class="field-error" id="ownQuickError" role="alert" hidden></p>
                    <div class="row"><button class="btn primary" type="submit" id="ownDraftBtn">Draft from this link</button><button class="btn text" type="button" id="ownBlankBtn">Fill it in by hand</button></div>
                </form>
                <p class="body-sm muted">Faster: drag <a class="chip sm" id="ownBookmarklet" href="#">Add to DIB Jobs</a> to your bookmarks bar. On an employer's job page, click it and the draft starts here.</p>
            </section>

            <section class="owner-card" id="ownEditor" aria-labelledby="ownEditTitle" hidden>
                <h2 class="h3" id="ownEditTitle">2. Check the listing</h2>
                <p class="board-note" id="ownEditNote" hidden></p>
                <form class="owner-form" id="ownForm" novalidate>
                    <label class="field wide"><span class="field-label">Job title</span><input type="text" id="fTitle" maxlength="120"></label>
                    <label class="field"><span class="field-label">Company</span><input type="text" id="fCompany" maxlength="80"></label>
                    <label class="field"><span class="field-label">Role type</span><select id="fRole"></select></label>
                    <label class="field"><span class="field-label">Sells to (agency or market)</span><input type="text" id="fMarket" maxlength="80"></label>
                    <label class="field"><span class="field-label">Location</span><input type="text" id="fLocation" maxlength="80"></label>
                    <label class="field"><span class="field-label">Remote</span><select id="fRemote"><option value="">Not stated</option><option>Remote</option><option>Hybrid</option><option>On site</option></select></label>
                    <label class="field"><span class="field-label">Clearance</span><input type="text" id="fClearance" maxlength="60"></label>
                    <label class="field"><span class="field-label">Pay, only as the employer published it</span><input type="text" id="fPay" maxlength="60" placeholder="e.g. $240K to $290K OTE"></label>
                    <label class="field wide"><span class="field-label">What you'd actually do, one point per line, in your own words</span><textarea id="fSummary" rows="4"></textarea></label>
                    <label class="field wide"><span class="field-label">What they ask for, one per line, in your own words <span class="optional">optional</span></span><textarea id="fReqs" rows="5" placeholder="Required: 8+ years selling to the DoD"></textarea><span class="body-sm muted">Shown on the job page, and used to tailor a resume when the employer's page can't be read.</span></label>
                    <label class="field wide"><span class="field-label">Why I picked it, in one sentence <span class="optional">optional</span></span><textarea id="fTake" rows="2" maxlength="400" placeholder="e.g. A true direct-quota seat, despite the title."></textarea><span class="body-sm muted">Shown on the board and on the job page.</span></label>
                    <label class="field wide"><span class="field-label">Application link on the employer's site</span><input type="url" id="fUrl" maxlength="500" placeholder="https://"></label>
                    <label class="keep-row wide"><input type="checkbox" class="checkbox" id="fNoRead"><span>The employer's page can't be read automatically. Tailor resumes from this listing instead of the link.</span></label>
                    <label class="field"><span class="field-label">Listed on</span><input type="date" id="fPosted"></label>
                    <label class="field"><span class="field-label">Open on DIB Jobs until</span><input type="date" id="fExpires"></label>
                    <label class="field"><span class="field-label">Sponsored until <span class="optional">paid listings only</span></span><input type="date" id="fSponsored"></label>
                    <label class="field"><span class="field-label">Page address</span><input type="text" id="fId" maxlength="80" spellcheck="false"><span class="body-sm muted" id="fIdHint"></span></label>
                    <p class="field-error wide" id="ownFormError" role="alert" hidden></p>
                    <div class="row wide"><button class="btn primary" type="submit" id="ownSaveBtn">Add this listing</button><button class="btn" type="button" id="ownSponsorBtn">Sponsor for 30 days</button><button class="btn text" type="button" id="ownCancelBtn">Cancel</button></div>
                </form>
            </section>

            <section class="owner-card" aria-labelledby="ownListTitle">
                <div class="row between"><h2 class="h3" id="ownListTitle">Your listings</h2><button class="btn text" type="button" id="ownDropExamples" hidden>Remove the example listings</button></div>
                <p class="body-md muted" id="ownListNote"></p>
                <div class="owner-mix" id="ownMix" hidden></div>
                <ol class="owner-list" id="ownList"></ol>
            </section>

            <section class="owner-card" aria-labelledby="ownPubTitle">
                <h2 class="h3" id="ownPubTitle">3. Publish</h2>
                <p class="body-md" id="ownPubNote"></p>
                <div class="row"><button class="btn primary" type="button" id="ownZipBtn">Download the update (.zip)</button><button class="btn" type="button" id="ownJsonBtn">Download jobs.json only</button><button class="btn text" type="button" id="ownResetBtn">Discard my changes</button></div>
                <p class="body-sm muted">Unzip into the site folder, let it replace the files it holds, and upload the folder. The zip carries jobs.json, a page for every listing, the employer page and the sitemap. Nothing leaves this browser until you upload it.</p>
                <details class="owner-paste"><summary>Settings</summary>
                    <div class="owner-form" style="margin-top:12px">
                        <label class="field wide"><span class="field-label">Line above the listings <span class="optional">optional</span></span><input type="text" id="sByline" maxlength="200" placeholder="Handpicked by ..."><span class="body-sm muted">Who picks these jobs and why to trust the picks. Shown on the home page once a real opening is listed.</span></label>
                        <label class="field"><span class="field-label">Email the employer form sends to</span><input type="email" id="sEmail" maxlength="120"></label>
                        <label class="field"><span class="field-label">Stripe payment link <span class="optional">optional</span></span><input type="url" id="sPay" maxlength="300" placeholder="https://buy.stripe.com/..."></label>
                    </div></details>
            </section>
        </article>
    ` + foot('../', `\n<script type="module" src="../assets/add.js?v=${VERSION}"></script>`);
    }

    // ---- every file the listings produce, as text, keyed by its path in the site folder
    const files = {};
    files['jobs/index.html'] = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>DIB Jobs</title><link rel="canonical" href="https://dibjobs.com/"><meta http-equiv="refresh" content="0; url=../"></head><body><p><a href="../">All jobs are on the home page.</a></p></body></html>\n';
    jobs.forEach(j => { files[`jobs/${j.id}/index.html`] = jobPage(j); });
    files['employers/index.html'] = employersPage();
    files['add/index.html'] = addPage();
    const pages = ['', 'employers/', 'screen/', 'about/', 'privacy/', 'terms/'].map(p => `  <url><loc>${SITE}/${p}</loc><lastmod>${today}</lastmod></url>`)
        .concat(jobs.filter(j => !j.example && (!j.expires || j.expires >= today)).map(j => `  <url><loc>${SITE}/jobs/${j.id}/</loc><lastmod>${isDate(j.posted) ? j.posted : today}</lastmod></url>`))
        .concat(opts.hasOnepage ? [`  <url><loc>${SITE}/onepage/</loc></url>`] : []);
    files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>\n`;
    // jobs.json as it should be published: without any stored posting text
    const published = Object.assign({}, data, { jobs: (Array.isArray(data.jobs) ? data.jobs : []).map(j => { if (!j || typeof j !== 'object') return j; const c = Object.assign({}, j); delete c.description; return c; }) });
    files['jobs.json'] = JSON.stringify(published, null, 2) + '\n';
    return { files, jobs, problems, built: jobs.length, real: jobs.filter(j => !j.example).length };
}
