/* DIB Jobs: the owner's page for adding and managing listings (/add/).
   Everything happens in this browser. The list is kept here until "Download the update" hands back the files to
   upload. A posting's own text is used once to draft the fields and is never saved or published. */
import { buildSite, ROLE_TYPES, ID_RULE, safeUrl, isDate, niceDate } from './job-pages.js';

const API = 'https://pchkhu4vitpzuppdmtnrlxx2sy0idjzp.lambda-url.us-east-1.on.aws/';
const KEY = 'dib_jobs_owner_draft';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (n) => { const d = new Date(Date.now() + n * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const slug = (s) => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
const one = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const version = (document.querySelector('link[rel="stylesheet"]').href.match(/v=(\d+)/) || [, '1'])[1];

let state = { data: { contact_email: '', payment_link: '', jobs: [] }, dirty: false, saved: '', editing: null };

// ---- storage: unpublished work survives a closed tab
function remember() { try { localStorage.setItem(KEY, JSON.stringify({ data: state.data, saved: new Date().toISOString() })); } catch (e) { /* private window: the work lasts until the tab closes */ } }
function forget() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
function touch() { state.dirty = true; remember(); draw(); }

async function loadLive() {
    const r = await fetch('../jobs.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('The live list could not be read.');
    const d = await r.json();
    return { note: d.note, byline: one(d.byline, 200), contact_email: one(d.contact_email, 120), payment_link: one(d.payment_link, 300), jobs: (Array.isArray(d.jobs) ? d.jobs : []).filter(j => j && typeof j === 'object').map(clean) };
}
// One listing, with only the fields the site uses. A stored copy of the posting's text is dropped here.
function clean(j) {
    const out = { id: one(j.id, 80), title: one(j.title, 120), company: one(j.company, 80), role_type: one(j.role_type, 40), market: one(j.market, 80), location: one(j.location, 80), remote: one(j.remote, 12),
        clearance: one(j.clearance, 60), pay: one(j.pay, 60), summary: (Array.isArray(j.summary) ? j.summary : []).map(x => one(x, 220)).filter(Boolean).slice(0, 5), take: one(j.take, 400), url: safeUrl(j.url),
        posted: isDate(j.posted) ? j.posted : '', expires: isDate(j.expires) ? j.expires : '' };
    const reqs = (Array.isArray(j.requirements) ? j.requirements : []).map(x => one(x, 200)).filter(Boolean).slice(0, 10);
    if (reqs.length) out.requirements = reqs;
    if (j.link_reads === false) out.link_reads = false;
    if (isDate(j.sponsored_until)) out.sponsored_until = j.sponsored_until;
    if (j.example === true) out.example = true;
    return out;
}

// ---- the list
const status = (j) => {
    const t = day(0), bits = [];
    if (j.example) bits.push(['example', 'Example']);
    if (j.sponsored_until && j.sponsored_until >= t) bits.push(['sponsored', 'Sponsored until ' + niceDate(j.sponsored_until)]);
    if (j.expires && j.expires < t) bits.push(['closed', 'Closed ' + niceDate(j.expires)]);
    else if (j.expires) { const left = Math.round((new Date(j.expires) - new Date(t)) / 864e5); bits.push([left <= 7 ? 'soon' : 'open', left <= 7 ? `Closes in ${left} day${left === 1 ? '' : 's'}` : 'Open until ' + niceDate(j.expires)]); }
    else bits.push(['open', 'Open, no end date']);
    const age = isDate(j.posted) ? Math.round((new Date(t) - new Date(j.posted)) / 864e5) : 0;
    if (!j.example && age >= 14 && !(j.expires && j.expires < t)) bits.push(['soon', `Listed ${age} days ago: check it is still open`]);
    return bits;
};
function draw() {
    const jobs = state.data.jobs, t = day(0);
    const real = jobs.filter(j => !j.example), examples = jobs.length - real.length;
    $('ownDropExamples').hidden = !examples;
    $('ownListNote').textContent = !jobs.length ? 'No listings yet. Add the first one above.'
        : `${real.length} real ${real.length === 1 ? 'opening' : 'openings'}${examples ? `, ${examples} example ${examples === 1 ? 'listing' : 'listings'}` : ''}. Open each posting now and then to check it is still live.`
          + (examples && real.length ? ' The examples are hidden on the site while a real opening is listed.' : '');
    // The mix: how many are live, how spread out they are, and what is missing. The target is a board worth browsing.
    const live = real.filter(j => !(j.expires && j.expires < t)), TARGET = 25;
    const week = live.filter(j => isDate(j.posted) && (new Date(t) - new Date(j.posted)) / 864e5 < 7).length;
    const chip = (label, n, need) => `<span class="mix-chip${need && !n ? ' none' : ''}">${esc(label)} <b>${n}</b></span>`;
    $('ownMix').hidden = !real.length;
    $('ownMix').innerHTML = !real.length ? '' : `<p class="body-md"><b>${live.length} of ${TARGET} live</b> across ${new Set(live.map(j => j.company.toLowerCase())).size} employers. ${week} added in the last 7 days.${live.length < 15 ? ' About 15 is enough to start sharing the board.' : ''}</p>
        <p class="mix-chips">${ROLE_TYPES.filter(r => r !== 'Other').map(r => chip(r, live.filter(j => j.role_type === r).length, true)).join('')}</p>
        <p class="mix-chips">${chip('Remote or hybrid', live.filter(j => j.remote === 'Remote' || j.remote === 'Hybrid').length, true)}${chip('No clearance needed', live.filter(j => !j.clearance || /^(none|no\b|not required)/i.test(j.clearance)).length, true)}${chip('With a "Why I picked it"', live.filter(j => j.take).length, false)}</p>`;
    const order = jobs.slice().sort((a, b) => ((a.expires || '9') < t) - ((b.expires || '9') < t) || String(b.posted || '').localeCompare(String(a.posted || '')));
    $('ownList').innerHTML = order.map(j => {
        const sponsored = j.sponsored_until && j.sponsored_until >= t, closed = j.expires && j.expires < t;
        return `<li class="owner-row${closed ? ' is-closed' : ''}" data-id="${esc(j.id)}">
            <div class="grow"><p class="title-md">${esc(j.title)}</p><p class="body-md">${esc(j.company)}${j.location ? ' / ' + esc(j.location) : ''}</p>
                <p class="owner-tags">${status(j).map(([c, label]) => `<span class="own-tag ${c}">${esc(label)}</span>`).join('')}</p></div>
            <div class="owner-actions">
                ${j.url ? `<a class="btn text" href="${esc(j.url)}" target="_blank" rel="noopener">Open posting</a>` : ''}
                <button class="btn text" type="button" data-do="edit">Edit</button>
                ${j.example ? '' : `<button class="btn text" type="button" data-do="extend">${closed ? 'Reopen for 30 days' : 'Extend 30 days'}</button>
                <button class="btn text" type="button" data-do="${sponsored ? 'unsponsor' : 'sponsor'}">${sponsored ? 'End sponsorship' : 'Sponsor 30 days'}</button>`}
                <button class="btn text danger" type="button" data-do="remove">Remove</button>
            </div></li>`;
    }).join('');
    const site = buildSite(state.data, { version, today: t, hasOnepage: true });
    $('ownPubNote').innerHTML = (state.dirty ? '<b>You have changes that are not on the site yet.</b> ' : 'Nothing has changed since the live list was loaded. ')
        + `The update holds ${site.built} listing ${site.built === 1 ? 'page' : 'pages'}.` + (site.problems.length ? ' <b>Needs a look:</b> ' + esc(site.problems.join('; ')) + '.' : '');
    $('ownResetBtn').hidden = !state.dirty;
    $('ownDraftNote').hidden = !(state.dirty && state.saved);
    if (state.dirty && state.saved) $('ownDraftNote').innerHTML = `<b>Picking up where you left off.</b> These are your unpublished changes from ${esc(niceDate(state.saved.slice(0, 10)))}, kept in this browser.`;
    $('sByline').value = state.data.byline || ''; $('sEmail').value = state.data.contact_email || ''; $('sPay').value = state.data.payment_link || '';
}

// ---- the editor
const FIELDS = { fTitle: 'title', fCompany: 'company', fRole: 'role_type', fMarket: 'market', fLocation: 'location', fRemote: 'remote', fClearance: 'clearance', fPay: 'pay', fTake: 'take', fUrl: 'url', fPosted: 'posted', fExpires: 'expires', fSponsored: 'sponsored_until', fId: 'id' };
let idTouched = false;
function openEditor(j, note) {
    state.editing = j && state.data.jobs.some(x => x.id === j.id) ? j.id : null;
    const v = Object.assign({ role_type: 'Account executive', posted: day(0), expires: day(30), summary: [] }, j || {});
    Object.entries(FIELDS).forEach(([id, key]) => { $(id).value = v[key] || ''; });
    if (v.role_type && ![...$('fRole').options].some(o => o.value === v.role_type)) $('fRole').value = 'Other';
    $('fSummary').value = (v.summary || []).join('\n');
    $('fReqs').value = (v.requirements || []).join('\n');
    $('fNoRead').checked = v.link_reads === false;
    idTouched = !!state.editing; $('fId').readOnly = !!state.editing;
    $('fIdHint').textContent = state.editing ? 'Fixed once a listing exists, so links to it keep working.' : 'dibjobs.com/jobs/' + ($('fId').value || '…') + '/';
    $('ownEditTitle').textContent = state.editing ? 'Edit the listing' : '2. Check the listing';
    $('ownSaveBtn').textContent = state.editing ? 'Save changes' : 'Add this listing';
    $('ownEditNote').hidden = !note; $('ownEditNote').textContent = note || '';
    $('ownFormError').hidden = true; $('ownEditor').hidden = false;
    $('ownEditor').scrollIntoView({ block: 'start', behavior: 'smooth' });
    $('fTitle').focus({ preventScroll: true });
}
function closeEditor() { $('ownEditor').hidden = true; state.editing = null; }
function syncId() { if (idTouched) return; $('fId').value = slug($('fTitle').value + ' ' + $('fCompany').value); $('fIdHint').textContent = 'dibjobs.com/jobs/' + ($('fId').value || '…') + '/'; }
function readEditor() {
    const j = {}; Object.entries(FIELDS).forEach(([id, key]) => { j[key] = $(id).value; });
    j.summary = $('fSummary').value.split('\n').map(x => x.replace(/^[\s\-*•]+/, ''));
    j.requirements = $('fReqs').value.split('\n').map(x => x.replace(/^[\s\-*•]+/, ''));
    if ($('fNoRead').checked) j.link_reads = false;
    return clean(j);
}
function saveEditor(e) {
    e.preventDefault();
    const j = readEditor(), err = $('ownFormError'), others = state.data.jobs.filter(x => x.id !== state.editing);
    const fail = (msg, id) => { err.textContent = msg; err.hidden = false; $(id).focus(); };
    if (!j.title) return fail('Add the job title.', 'fTitle');
    if (!j.company) return fail('Add the company.', 'fCompany');
    if (!j.url) return fail("Add the link to the application page on the employer's own site, starting with https://", 'fUrl');
    if (!j.summary.length) return fail("Add at least one line on what the person would actually do, in your own words.", 'fSummary');
    if (!ID_RULE.test(j.id)) return fail('The page address needs lower-case letters, numbers and hyphens, at least three characters.', 'fId');
    if (others.some(x => x.id === j.id)) return fail('Another listing already uses that page address. Change it a little.', 'fId');
    const twin = others.find(x => x.url && x.url === j.url);
    if (twin && !confirmTwin(twin)) return;
    if (j.expires && j.posted && j.expires < j.posted) return fail('The closing date is before the listing date.', 'fExpires');
    if (state.editing) { const i = state.data.jobs.findIndex(x => x.id === state.editing); state.data.jobs[i] = j; } else state.data.jobs.unshift(j);
    closeEditor(); touch(); $('ownLink').value = ''; $('ownText').value = '';
    const row = document.querySelector(`.owner-row[data-id="${CSS.escape(j.id)}"]`); if (row) { row.classList.add('just-saved'); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
let twinOk = '';
function confirmTwin(twin) {
    if (twinOk === twin.id) return true;
    twinOk = twin.id; $('ownFormError').textContent = `"${twin.title}" already links to this application page. Press the button again to add it anyway.`; $('ownFormError').hidden = false;
    return false;
}

// ---- drafting from a link or pasted text
const post = (body) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) })
    .then(r => r.json().then(d => { if (!r.ok) throw new Error(d.error || 'The request failed.'); return d; }));
async function draft(e) {
    if (e) e.preventDefault();
    const link = $('ownLink').value.trim(), pasted = $('ownText').value.trim(), err = $('ownQuickError'), btn = $('ownDraftBtn');
    err.hidden = true;
    const url = safeUrl(link);
    if (!url && pasted.length < 200) { err.textContent = link ? 'That is not a full link. It should start with https://' : "Paste the link to the opening on the employer's site."; err.hidden = false; $('ownLink').focus(); return; }
    if (url && state.data.jobs.some(j => j.url === url)) { err.textContent = 'That opening is already in your list. Use Edit on its row to change it.'; err.hidden = false; return; }
    btn.disabled = true;
    try {
        const fromPaste = pasted.length >= 200; let text = fromPaste ? pasted : '';
        if (!text) { btn.textContent = 'Reading the posting…'; text = (await post({ request_type: 'read_posting', url })).text || ''; }
        btn.textContent = 'Drafting the listing…';
        const l = (await post({ request_type: 'draft_listing', job_description: text })).listing;
        text = '';                                   // the posting's wording goes no further than this
        $('ownText').value = '';
        const notes = [];
        if (l.not_a_fit) notes.push('This does not read like a federal sales, BD, capture or partner role.');
        if (!url) notes.push("Add the link to the employer's application page before you save.");
        notes.push('Drafted by AI from the posting. Check every field against the employer\'s page, and put the summary in your own words.');
        openEditor({ id: slug(l.title + ' ' + l.company), title: l.title, company: l.company, role_type: l.role_type, market: l.market, location: l.location, remote: l.remote, clearance: l.clearance, pay: l.pay, summary: l.summary, requirements: l.requirements || [], link_reads: fromPaste ? false : undefined, take: '', url, posted: day(0), expires: day(30) }, notes.join(' '));
    } catch (x) {
        err.textContent = (x && x.message ? x.message + ' ' : '') + 'Open "Paste the posting\'s text" below and paste it, or fill the listing in by hand.'; err.hidden = false;
        document.querySelector('.owner-paste').open = true;
    } finally { btn.disabled = false; btn.textContent = 'Draft from this link'; }
}

// ---- downloads
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
// A plain, uncompressed zip: small text files only, so there is nothing to gain from a library.
function zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
    const u16 = (n) => [n & 255, (n >>> 8) & 255], u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    Object.entries(files).forEach(([name, text]) => {
        const nb = enc.encode(name), body = enc.encode(text), crc = CRC(body);
        const head = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(body.length), ...u32(body.length), ...u16(nb.length), ...u16(0)];
        parts.push(new Uint8Array([0x50, 0x4B, 3, 4, ...head]), nb, body);
        central.push(new Uint8Array([0x50, 0x4B, 1, 2, ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nb);
        offset += 30 + nb.length + body.length;
    });
    const size = central.reduce((n, p) => n + p.length, 0), count = Object.keys(files).length;
    return new Blob([...parts, ...central, new Uint8Array([0x50, 0x4B, 5, 6, ...u16(0), ...u16(0), ...u16(count), ...u16(count), ...u32(size), ...u32(offset), ...u16(0)])], { type: 'application/zip' });
}
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const built = () => buildSite(state.data, { version, today: day(0), hasOnepage: true });

// ---- wiring
ROLE_TYPES.forEach(r => { const o = document.createElement('option'); o.textContent = r; $('fRole').appendChild(o); });
$('ownQuick').addEventListener('submit', draft);
$('ownBlankBtn').addEventListener('click', () => openEditor({ url: safeUrl($('ownLink').value.trim()) }));
$('ownForm').addEventListener('submit', saveEditor);
$('ownCancelBtn').addEventListener('click', closeEditor);
$('ownSponsorBtn').addEventListener('click', () => { $('fSponsored').value = day(30); if (!$('fExpires').value || $('fExpires').value < day(30)) $('fExpires').value = day(30); });
['fTitle', 'fCompany'].forEach(id => $(id).addEventListener('input', syncId));
$('fId').addEventListener('input', () => { idTouched = true; $('fIdHint').textContent = 'dibjobs.com/jobs/' + ($('fId').value || '…') + '/'; });
$('ownList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return;
    const id = b.closest('.owner-row').dataset.id, j = state.data.jobs.find(x => x.id === id); if (!j) return;
    const act = b.dataset.do;
    if (act === 'edit') return openEditor(j);
    if (act === 'extend') j.expires = day(30);
    if (act === 'sponsor') { j.sponsored_until = day(30); if (!j.expires || j.expires < day(30)) j.expires = day(30); }
    if (act === 'unsponsor') delete j.sponsored_until;
    if (act === 'remove') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to remove'; return; }
        state.data.jobs = state.data.jobs.filter(x => x.id !== id); if (state.editing === id) closeEditor();
    }
    touch();
});
$('ownDropExamples').addEventListener('click', () => { state.data.jobs = state.data.jobs.filter(j => !j.example); touch(); });
$('ownZipBtn').addEventListener('click', () => { save(zip(built().files), `dibjobs-update-${day(0)}.zip`); });
$('ownJsonBtn').addEventListener('click', () => { save(new Blob([built().files['jobs.json']], { type: 'application/json' }), 'jobs.json'); });
$('ownResetBtn').addEventListener('click', async (e) => {
    if (e.currentTarget.dataset.sure !== '1') { e.currentTarget.dataset.sure = '1'; e.currentTarget.textContent = 'Press again to discard'; return; }
    e.currentTarget.dataset.sure = ''; e.currentTarget.textContent = 'Discard my changes';
    forget(); try { state.data = await loadLive(); } catch (x) { state.data.jobs = []; }
    state.dirty = false; state.saved = ''; closeEditor(); draw();
});
$('sByline').addEventListener('change', () => { state.data.byline = one($('sByline').value, 200); touch(); });
$('sEmail').addEventListener('change', () => { state.data.contact_email = one($('sEmail').value, 120); touch(); });
$('sPay').addEventListener('change', () => { state.data.payment_link = safeUrl($('sPay').value.trim()); touch(); });
$('ownBookmarklet').href = `javascript:(function(){window.open(${JSON.stringify(location.origin + location.pathname)}+'?url='+encodeURIComponent(location.href));})();`;
$('ownBookmarklet').addEventListener('click', (e) => e.preventDefault());

(async function start() {
    let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* ignore */ }
    if (kept && kept.data && Array.isArray(kept.data.jobs)) { state.data = Object.assign({}, kept.data, { jobs: kept.data.jobs.map(clean) }); state.dirty = true; state.saved = String(kept.saved || ''); }
    else { try { state.data = await loadLive(); } catch (e) { $('ownListNote').textContent = e.message; } }
    draw();
    const from = safeUrl(new URLSearchParams(location.search).get('url') || '');
    if (from) { history.replaceState(null, '', location.pathname); $('ownLink').value = from; draft(); }
    document.documentElement.dataset.ownerReady = '1';
})();
