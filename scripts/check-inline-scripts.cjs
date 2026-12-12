const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)];
let failed = false;
scripts.forEach((match, index) => {
  const source = match[1];
  if (!source.trim()) return;
  try {
    new vm.Script(source, { filename: `index.html:inline-script-${index + 1}` });
    console.log(`PASS inline script ${index + 1} (${source.length} chars)`);
  } catch (error) {
    failed = true;
    console.error(`FAIL inline script ${index + 1}: ${error.message}`);
    console.error(error.stack);
  }
});
if (failed) process.exit(1);
