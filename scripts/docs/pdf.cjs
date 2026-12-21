const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const f of process.argv.slice(2)) {
    const p = await b.newPage();
    await p.goto('file://' + f, { waitUntil: 'load' });
    await p.pdf({ path: f.replace(/\.html$/, '.pdf'), format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
      displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888">CS425 · SkillBridge · <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
    await p.close();
  }
  await b.close();
})();
