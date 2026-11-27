// Run: PLAYWRIGHT_MODULE=/path/to/playwright node check-site.cjs [preview URL]
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8088');
    await page.waitForTimeout(3100);
    await page.locator('.menu-toggle').click();
    await page.locator('.mobile-menu a[href="#about"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'about', 'Navigation transfers focus to its destination');
    assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
    await page.locator('.menu-toggle').click();
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('.menu-toggle').evaluate(button => button === document.activeElement));
    const setHeroProgress = async progress => {
      await page.evaluate(progress => {
        document.documentElement.style.scrollBehavior = 'auto';
        scrollTo(0, (document.querySelector('.hero').offsetHeight - document.querySelector('.hero-stage').offsetHeight) * progress);
      }, progress);
      await page.waitForTimeout(900);
    };
    const photoScale = () => page.locator('.hero-photo').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
    await setHeroProgress(0);
    assert.equal(await page.locator('.hero-photo img').count(), 1);
    await page.waitForFunction(() => Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.hero-photo')).transform).a - 1) < .001, null, { timeout: 5000 });
    assert.ok(Math.abs(await photoScale() - 1) < .001);
    await setHeroProgress(.18);
    assert.ok(await photoScale() < 1 && await photoScale() > .62);
    await setHeroProgress(.40);
    assert.ok(Math.abs(await photoScale() - .62) < .001);
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      const hero = document.querySelector('.hero');
      scrollTo(0, (hero.offsetHeight - document.querySelector('.hero-stage').offsetHeight) * .7);
    });
    await page.waitForTimeout(900);
    assert.ok(await page.locator('[data-ink]').first().evaluate(path => parseFloat(getComputedStyle(path).strokeDashoffset) === 0));
    assert.ok(await page.locator('[data-ink]').last().evaluate(path => parseFloat(getComputedStyle(path).strokeDashoffset) > 0));
    assert.equal(await page.locator('.signature-finish').getAttribute('opacity'), '0');
    assert.equal(await page.locator('.hero-stage').evaluate(stage => Math.round(stage.getBoundingClientRect().top)), 0);
    await page.evaluate(() => scrollTo(0, (document.querySelector('.hero').offsetHeight - document.querySelector('.hero-stage').offsetHeight) * .94));
    await page.waitForTimeout(900);
    assert.ok(await page.locator('[data-ink]').evaluateAll(paths => paths.every(path => Math.abs(parseFloat(getComputedStyle(path).strokeDashoffset)) < .01)));
    assert.equal(await page.locator('.signature-finish').getAttribute('opacity'), '1');
    assert.equal(await page.locator('.hero-stage').evaluate(stage => Math.round(stage.getBoundingClientRect().top)), 0);
    await page.evaluate(() => scrollBy(0, 500));
    await page.waitForTimeout(100);
    assert.ok(await page.locator('.hero-stage').evaluate(stage => stage.getBoundingClientRect().top < 0));
    await setHeroProgress(0);
    assert.ok(await page.locator('[data-ink]').first().evaluate(path => parseFloat(getComputedStyle(path).strokeDashoffset) > 0));
    await page.locator('#about').scrollIntoViewIfNeeded();
    const dotSnapshot = () => page.locator('.about-dots').evaluate(canvas => canvas.toDataURL());
    const firstDots = await dotSnapshot();
    await page.waitForTimeout(600);
    assert.notEqual(await dotSnapshot(), firstDots, 'Dot field should move');
    assert.equal(await page.locator('.capability-stage').getAttribute('data-renderer'), 'three');
    await page.locator('.capability-stage').scrollIntoViewIfNeeded();
    await page.locator('.capability-card').first().focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.activeElement.dataset.capability === '1');
    assert.equal(await page.locator('.capability-card').nth(1).getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.activeElement.dataset.capability === '0');
    await page.locator('.next').click();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('#capability-index').innerText(), '02');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#capability-index').innerText(), '02');
    assert.ok(await page.locator('.capability-card').nth(1).evaluate(card => {
      const item = card.getBoundingClientRect();
      const list = card.parentElement.getBoundingClientRect();
      return Math.abs(item.left + item.width / 2 - list.left - list.width / 2) < 3;
    }), 'Mobile layout keeps the selected card centered');
    await page.locator('.capability-card').nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.capability), '2');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#capability-index').innerText(), '03', 'Desktop layout preserves mobile selection');
    await page.locator('.previous').click();
    await page.waitForTimeout(900);
    await page.locator('.previous').click();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('#capability-index').innerText(), '01');
    const stage = await page.locator('.capability-stage').boundingBox();
    await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
    await page.mouse.down();
    await page.mouse.move(stage.x + stage.width / 2 - 320, stage.y + stage.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(900);
    assert.equal(await page.locator('#capability-index').innerText(), '02');
    for (const id of await page.locator('[data-open-case]').evaluateAll(nodes => nodes.map(node => node.dataset.openCase))) {
      const opener = page.locator(`[data-open-case="${id}"]`);
      await opener.click();
      assert.equal(await page.locator(`#${id}`).evaluate(dialog => dialog.open), true);
      await page.locator(`#${id} img`).evaluateAll(images => Promise.all(images.map(image => { image.loading = 'eager'; return image.decode(); })));
      await page.keyboard.press('Escape');
      assert.equal(await opener.evaluate(element => element === document.activeElement), true);
    }
    for (const href of await page.locator('a[download]').evaluateAll(nodes => nodes.map(node => node.href))) {
      assert.equal((await page.request.get(href)).status(), 200, href);
    }
    await page.locator('[data-lang="en"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await page.locator('[data-lang="zh"]').click();
    for (const width of [1920, 1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
      await page.waitForTimeout(200);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`);
      for (const section of ['#about', '#capabilities', '#projects', '#contact']) {
        await page.locator(section).scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
      }
    }
    await page.locator('.letter-cell').nth(1).click();
    assert.equal(await page.locator('.letter-cell').nth(1).getAttribute('aria-expanded'), 'true');
    await page.locator('.capability-stage').scrollIntoViewIfNeeded();
    await page.locator('.next').click();
    await page.waitForTimeout(800);
    assert.equal(await page.locator('.capability-stage').getAttribute('data-renderer'), 'native');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForTimeout(300);
    assert.ok(await page.locator('.capability-card').first().evaluate(card => card.style.transform.includes('matrix3d')));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    assert.equal(await page.locator('.loading-mask').count(), 0);
    await page.locator('#about').scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    const stillDots = await dotSnapshot();
    await page.waitForTimeout(200);
    assert.equal(await dotSnapshot(), stillDots, 'Reduced-motion dot field should stay still');
    assert.deepEqual(errors, []);
    console.log('PASS: responsive layouts, 3D arrows/drag, mobile fallback, four dialogs, images, downloads, language, reduced motion; no page errors or failed requests.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
