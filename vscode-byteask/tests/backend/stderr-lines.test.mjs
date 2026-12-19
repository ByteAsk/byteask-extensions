import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppServerRpc } from '../../out/appServer/rpc.js';

test('startup errors preserve stderr lines split across writes', async () => {
  const rpc = new AppServerRpc(process.execPath, ['-e', `
    process.stdin.once('data', () => {
      process.stderr.write('Unable to load', () => {
        setTimeout(() => {
          process.stderr.write(' settings\\r\\nSecond detail', () => {
            process.exitCode = 1;
            process.stdin.destroy();
          });
        }, 50);
      });
    });
  `], process.cwd());
  const lines = [];
  rpc.setStderrHandler((line) => lines.push(line));

  try {
    await assert.rejects(
      rpc.request('initialize', {}),
      /Unable to load settings Second detail$/,
    );
    assert.deepEqual(lines, ['Unable to load settings', 'Second detail']);
  } finally {
    rpc.dispose();
  }
});
