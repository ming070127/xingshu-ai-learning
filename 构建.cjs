const path = require('node:path');
const { execFileSync } = require('node:child_process');

const source = path.join(__dirname, '源码', '星河学习版');
execFileSync(process.execPath, [path.join(source, '构建.cjs'), '--流动星河', ...process.argv.slice(2)], {
  stdio: 'inherit',
  windowsHide: true,
});
