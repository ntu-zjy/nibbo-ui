#!/usr/bin/env node
// Old Node versions must be able to read this file, so it only checks the version and hands over
const major = Number(process.versions.node.split('.')[0]);
if (major < 22) {
  console.error('Nibbo needs Node 22 or newer. This is Node ' + process.versions.node + '. / Nibbo 需要 Node 22 或更新的版本，现在是 ' + process.versions.node + '。');
  process.exit(1);
} else {
  import('../lib/main.mjs').then((m) => m.main(process.argv.slice(2)));
}
