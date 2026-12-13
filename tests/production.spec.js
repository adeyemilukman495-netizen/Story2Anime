const { test, expect } = require('@playwright/test');

async function openStage(page, stage) {
  await page.locator(`.nav button[data-view="${stage}"]`).click();
  await expect(page.locator(`#${stage}`)).toHaveClass(/active/);
}

test.beforeEach(async ({ page }) => {
  page.on("pageerror", error => console.log("BROWSER_PAGEERROR:", error.stack || error.message));
  page.on("console", message => { if (message.type() === "error") console.log("BROWSER_CONSOLE_ERROR:", message.text()); });
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.abort());
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
});

test('diagnostic: app initialises core controls', async ({ page }) => {
  const state = await page.evaluate(() => ({ makeEpisodes: typeof document.getElementById('makeEpisodes')?.onclick, addCharacter: typeof document.getElementById('addCharacter')?.onclick, saveProject: typeof document.getElementById('saveProject')?.onclick, current: localStorage.getItem('story2anime-current') }));
  console.log('APP_DIAGNOSTIC:', JSON.stringify(state));
  expect(state.makeEpisodes).toBe('function');
  expect(state.addCharacter).toBe('function');
  expect(state.saveProject).toBe('function');
});


test('Google Drive backup targets the user-owned Drive quota', async ({ page }) => {
  await openStage(page, 'account');
  await expect(page.locator('#account')).toContainText('your own Google Drive');
  await expect(page.locator('#account')).toContainText('your Google Drive quota');
  await page.locator('#connectGoogleDrive').click();
  await expect(page.locator('#googleDriveStatus')).toContainText('owner must add a free Google OAuth Client ID');
});

test('all production workspaces open from the navigation', async ({ page }) => {
  for (const stage of ['story', 'episodes', 'characters', 'board', 'preview', 'projects', 'account']) {
    await openStage(page, stage);
  }
});

test('story and episode planning persist after reload', async ({ page }) => {
  const story = 'A young mage discovers a hidden city. A rival clan attacks the city. The mage learns an ancient power. The friends defend their home.';
  await page.locator('#title').fill('The Hidden City');
  await page.locator('#storyText').fill(story);
  await page.locator('#makeEpisodes').click();
  await expect(page.locator('#episodes')).toHaveClass(/active/);
  const episodeCount = await page.evaluate(() => JSON.parse(localStorage.getItem('story2anime-current')).episodes.length);
  expect(episodeCount).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#title')).toHaveValue('The Hidden City');
  await expect(page.locator('#storyText')).toHaveValue(story);
});

test('character design can be created and retained', async ({ page }) => {
  await openStage(page, 'characters');
  await page.locator('#charName').fill('Aren');
  await page.locator('#charLook').fill('Silver hair, blue eyes, small scar above the eyebrow');
  await page.locator('#charOutfit').fill('Dark travelling coat with silver trim');
  await page.locator('#charPersonality').fill('Quiet, brave and observant');
  await page.locator('#addCharacter').click();
  await expect(page.locator('#characterList')).toContainText('Aren');
  await page.reload();
  await openStage(page, 'characters');
  await expect(page.locator('#characterList')).toContainText('Aren');
});

test('storyboard scenes expose camera, movement and continuity controls', async ({ page }) => {
  await page.locator('#storyText').fill('A young mage discovers a hidden city. A rival clan attacks the city. The mage learns an ancient power.');
  await page.locator('#buildProduction').click();
  await openStage(page, 'board');
  await page.locator('#buildEpisodeScenes').click();
  const sceneCount = await page.evaluate(() => JSON.parse(localStorage.getItem('story2anime-current')).scenes.length);
  expect(sceneCount).toBeGreaterThan(0);
  await expect(page.locator('[data-scene="0"][data-key="continuity"]')).toBeVisible();
  await expect(page.locator('[data-scene="0"][data-key="transitionIn"]')).toBeVisible();
});

test('dialogue editor and device speech controls are available', async ({ page }) => {
  await page.locator('#storyText').fill('A young mage discovers a hidden city. A rival clan attacks the city. The mage learns an ancient power.');
  await page.locator('#buildProduction').click();
  await openStage(page, 'board');
  await page.locator('#buildEpisodeScenes').click();
  await expect(page.locator('[data-dialogue-text="0"]')).toBeVisible();
  await page.locator('[data-dialogue-text="0"]').fill('I will protect this city.');
  await expect.poll(async () => page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('story2anime-current'));
    return data.scenes[0].dialogueLines?.[0]?.text || data.scenes[0].dialogue || '';
  })).toContain('I will protect this city.');
  await openStage(page, 'preview');
  await expect(page.locator('#speakScene')).toBeVisible();
  await expect(page.locator('#s2aTestVoice')).toBeVisible();
});

test('device project save and JSON export work', async ({ page }) => {
  await page.locator('#title').fill('Export Check');
  await openStage(page, 'projects');
  await page.locator('#saveProject').click();
  await expect(page.locator('#toast')).toContainText('Project saved');
  const savedCount = await page.evaluate(() => JSON.parse(localStorage.getItem('story2anime-projects') || '[]').length);
  expect(savedCount).toBe(1);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportProject').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/Export-Check.*\.json$/);
});


test('offline project survives reload and can recover from a damaged primary copy', async ({ page, context }) => {
  await page.evaluate(async () => { if ('serviceWorker' in navigator) await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !("serviceWorker" in navigator) || !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const story = 'An apprentice discovers a forgotten sky kingdom. A storm awakens the ancient guardians. The apprentice protects the floating city.';
  await page.locator('#title').fill('Offline Recovery Test');
  await page.locator('#storyText').fill(story);
  await expect.poll(async () => page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('story2anime-local-backups', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return new Promise(resolve => {
      const tx = db.transaction('snapshots', 'readonly');
      const request = tx.objectStore('snapshots').get('latest');
      request.onsuccess = () => { const saved = request.result?.data; db.close(); resolve(saved?.story || ''); };
      request.onerror = () => { db.close(); resolve(''); };
    });
  })).toBe(story);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#title')).toHaveValue('Offline Recovery Test');
  await expect(page.locator('#storyText')).toHaveValue(story);
  await page.evaluate(() => localStorage.setItem('story2anime-current', '{damaged-json'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#title')).not.toHaveValue('');
  const recovered = await page.evaluate(() => {
    const value = JSON.parse(localStorage.getItem('story2anime-current'));
    return { title: value.title, story: value.story, backup: !!localStorage.getItem('story2anime-current-backup') };
  });
  expect(recovered.title).toBe('Offline Recovery Test');
  expect(recovered.story.length).toBeGreaterThan(40);
  expect(recovered.backup).toBeTruthy();
  await context.setOffline(false);
});


async function seedExportableEpisode(page) {
  await page.evaluate(() => {
    const project = window.S2AProjectData;
    project.episodes = [{ id: 'episode-test', title: 'Export Test Episode' }];
    project.scenes = [{
      id: 'scene-test', episodeId: 'episode-test', title: 'Opening',
      approved: true, duration: 1,
      imageData: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="#29304a"/></svg>'),
      dialogue: 'We made it to the sky kingdom.'
    }];
    document.getElementById('playbackEpisodeSelect').innerHTML = '<option value="0">Export Test Episode</option>';
    document.getElementById('playbackEpisodeSelect').value = '0';
    window.S2AProjectPersist();
  });
}

test('episode subtitles export as timed SRT captions', async ({ page }) => {
  await seedExportableEpisode(page);
  await openStage(page, 'preview');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportEpisodeSubtitles').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/Export-Test-Episode.*\.srt$/);
});

test('approved storyboard scenes export as a playable WebM video', async ({ page }) => {
  await seedExportableEpisode(page);
  await openStage(page, 'preview');
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#exportEpisodeVideo').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/Export-Test-Episode.*\.webm$/);
});

