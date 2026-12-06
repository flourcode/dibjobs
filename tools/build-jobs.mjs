// DIB Jobs: turns jobs.json into one page per opening and refreshes the sitemap.
// Run from the site folder after editing jobs.json:   node tools/build-jobs.mjs
// No packages needed. It rewrites the jobs/ folder, employers/index.html, add/index.html and sitemap.xml, and
// touches nothing else. The owner's page (/add/) produces the same files as a zip, with no command to run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The page templates live in assets/job-pages.js so the owner's page can use the very same file in the browser.
// It is loaded as text here, which works on any Node version without a package.json.
const { buildSite } = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(ROOT, 'assets', 'job-pages.js')).toString('base64'));
const version = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/app\.css\?v=(\d+)/) || [, '1'])[1];
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'jobs.json'), 'utf8'));
const site = buildSite(data, { version, hasOnepage: fs.existsSync(path.join(ROOT, 'onepage')) });

fs.rmSync(path.join(ROOT, 'jobs'), { recursive: true, force: true });
Object.entries(site.files).forEach(([file, text]) => {
    if (file === 'jobs.json') return;                 // your data file is yours: this script never rewrites it
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, file), text);
});
console.log(`Built ${site.built} job page${site.built === 1 ? '' : 's'} (${site.real} real, ${site.built - site.real} example), the employers page and sitemap.xml.`);
if (site.problems.length) { console.log('\nSkipped or needs a look:'); site.problems.forEach(p => console.log('  - ' + p)); process.exitCode = 1; }
