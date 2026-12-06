/* DIB Jobs: one job page. Counts the view and the click through to the employer, and marks a closed opening. */
(function () {
    'use strict';
    const page = document.getElementById('jobPage');
    if (!page) return;
    const d = page.dataset;
    const track = (event, params) => { if (typeof gtag === 'function') gtag('event', event, Object.assign({ transport_type: 'beacon' }, params || {})); };
    const now = new Date(), today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const sponsored = !!d.sponsoredUntil && d.sponsoredUntil >= today;
    const base = { job_id: d.jobId, company: d.company, sponsored: sponsored ? 'yes' : 'no' };
    const tag = document.getElementById('sponsoredTag'); if (tag) tag.hidden = !sponsored;
    if (d.expires && d.expires < today) {
        document.getElementById('closedNote').hidden = false;
        const apply0 = document.getElementById('applyBtn'); if (apply0) apply0.hidden = true;
    }
    // A page can outlive its listing on the server. If the opening is no longer in jobs.json, it has been taken down.
    const close = () => { document.getElementById('closedNote').hidden = false; const apply = document.getElementById('applyBtn'); if (apply) apply.hidden = true; };
    fetch('../../jobs.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(data => {
        if (data && Array.isArray(data.jobs) && !data.jobs.some(j => j && j.id === d.jobId)) close();
    }).catch(() => { /* the page still works without the list */ });
    track('job_view', base);
    document.addEventListener('click', (e) => {
        if (e.target.closest('#applyBtn')) track('apply_click', Object.assign({ placement: 'job_page' }, base));
        else if (e.target.closest('#tailorBtn')) track('job_tailor_click', Object.assign({ placement: 'job_page' }, base));
    });
})();
