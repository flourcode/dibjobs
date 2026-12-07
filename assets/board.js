/* DIB Jobs: the job board on the home page. Reads jobs.json and draws the listings.
   Listings are kept in jobs.json by hand; tools/build-jobs.mjs turns each into its own page. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const track = (event, params) => { if (typeof gtag === 'function') gtag('event', event, Object.assign({ transport_type: 'beacon' }, params || {})); };
    const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    const safeUrl = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
    const list = $('jobList');
    if (!list) return;

    const CLEARANCE_GROUPS = [['none', 'No clearance needed'], ['trust', 'Public Trust'], ['secret', 'Secret'], ['ts', 'Top Secret and above']];
    const clearanceGroup = (c) => { const t = String(c || '').toLowerCase(); return /ts|top secret|sci|poly/.test(t) ? 'ts' : /secret/.test(t) ? 'secret' : /public trust/.test(t) ? 'trust' : 'none'; };
    const isSponsored = (j) => !!j.sponsored_until && j.sponsored_until >= today();
    const isOpen = (j) => !j.expires || j.expires >= today();
    let jobs = [];

    function card(j) {
        const sponsored = isSponsored(j);
        const facts = [j.market, j.location, j.remote, j.clearance].filter(Boolean);
        return `<li class="listing${sponsored ? ' sponsored' : ''}">
            <a class="listing-main" href="jobs/${esc(j.id)}/" data-job="${esc(j.id)}">
                <span class="listing-tags">${sponsored ? '<span class="tag-sponsored">Sponsored</span>' : ''}${j.example ? '<span class="tag-example">Example listing</span>' : ''}<span class="tag-role">${esc(j.role_type || '')}</span></span>
                <span class="listing-title">${esc(j.title)}</span>
                <span class="listing-company">${esc(j.company)}</span>
                <span class="listing-facts">${facts.map(esc).join('<span aria-hidden="true"> / </span>')}</span>
                ${j.pay ? `<span class="listing-pay">${esc(j.pay)}</span>` : ''}
                ${j.take && !j.example ? `<span class="listing-take"><b>Why I picked it:</b> ${esc(j.take)}</span>` : ''}
            </a>
            <a class="btn listing-tailor" href="?tailor=${encodeURIComponent(j.id)}#tailor" data-tailor="${esc(j.id)}">Tailor my resume</a>
        </li>`;
    }

    function draw() {
        const role = $('boardRole').value, remote = $('boardRemote').value, clearance = $('boardClearance').value;
        const where = $('boardLocation').value.trim().toLowerCase();
        const shown = jobs.filter(j => (!role || j.role_type === role) && (!remote || j.remote === remote) && (!clearance || clearanceGroup(j.clearance) === clearance)
            && (!where || [j.location, j.market, j.company, j.title].join(' ').toLowerCase().includes(where)));
        // Sponsored openings first, wherever they match; then newest.
        shown.sort((a, b) => (isSponsored(b) - isSponsored(a)) || String(b.posted || '').localeCompare(String(a.posted || '')));
        list.innerHTML = shown.map(card).join('');
        const filtered = !!(role || remote || clearance || where);
        $('boardCount').textContent = shown.length === jobs.length ? `${jobs.length} ${jobs.length === 1 ? 'opening' : 'openings'}` : `${shown.length} of ${jobs.length} openings`;
        $('boardNone').hidden = shown.length > 0 || !jobs.length;
        $('boardClear').hidden = !filtered;
        const n = [role, remote, clearance, where].filter(Boolean).length;
        $('boardFilterLabel').textContent = n ? `Filter jobs (${n} on)` : 'Filter jobs';
    }

    function fill(select, values) { values.forEach(([v, label]) => { const o = document.createElement('option'); o.value = v; o.textContent = label; select.appendChild(o); }); }

    fetch('jobs.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : Promise.reject(new Error('jobs'))))
        .then(data => {
            const all = (data && Array.isArray(data.jobs) ? data.jobs : []).filter(j => j && /^[a-z0-9][a-z0-9-]{2,80}$/.test(j.id || '') && j.title && j.company && (j.example || safeUrl(j.url)) && isOpen(j));      // the same test the page generator applies, so every listing has a page
            const real = all.filter(j => !j.example);
            jobs = real.length ? real : all;             // examples step aside as soon as one real opening is listed
            window.DIB_JOBS = all;
            $('boardExample').hidden = real.length > 0 || !all.length;
            const by = typeof data.byline === 'string' ? data.byline.trim().slice(0, 200) : '';
            $('boardByline').textContent = by; $('boardByline').hidden = !by || !real.length;
            $('boardEmpty').hidden = all.length > 0;
            $('boardFilterWrap').hidden = !all.length;
            const roles = [...new Set(jobs.map(j => j.role_type).filter(Boolean))].sort();
            fill($('boardRole'), roles.map(r => [r, r]));
            fill($('boardRemote'), [...new Set(jobs.map(j => j.remote).filter(Boolean))].sort().map(r => [r, r]));
            fill($('boardClearance'), CLEARANCE_GROUPS.filter(([k]) => jobs.some(j => clearanceGroup(j.clearance) === k)));
            draw();
            document.dispatchEvent(new CustomEvent('dibjobs:loaded'));
        })
        .catch(() => { window.DIB_JOBS = []; $('boardEmpty').hidden = false; $('boardFilterWrap').hidden = true; $('boardCount').textContent = ''; document.dispatchEvent(new CustomEvent('dibjobs:loaded')); });

    // Folded on a phone, open where there is room. A change of window size only moves it if the visitor has not.
    const wrap = $('boardFilterWrap'), roomy = window.matchMedia('(min-width: 700px)');
    let touched = false; wrap.querySelector('summary').addEventListener('click', () => { touched = true; });
    const fold = () => { if (!touched) wrap.open = roomy.matches; };
    roomy.addEventListener('change', fold); fold();

    ['boardRole', 'boardRemote', 'boardClearance'].forEach(id => $(id).addEventListener('change', () => { draw(); track('board_filter', { filter: id.replace('board', '').toLowerCase() }); }));
    $('boardLocation').addEventListener('input', draw);
    $('boardFilters').addEventListener('submit', (e) => e.preventDefault());
    $('boardClear').addEventListener('click', () => { ['boardRole', 'boardRemote', 'boardClearance', 'boardLocation'].forEach(id => { $(id).value = ''; }); draw(); $('boardRole').focus(); });
    list.addEventListener('click', (e) => {
        const open = e.target.closest('[data-job]'), tailor = e.target.closest('[data-tailor]');
        const id = (open && open.dataset.job) || (tailor && tailor.dataset.tailor);
        const j = jobs.find(x => x.id === id);
        if (j) track(open ? 'job_open' : 'job_tailor_click', { job_id: j.id, company: j.company, sponsored: isSponsored(j) ? 'yes' : 'no', placement: 'list' });
    });
})();
