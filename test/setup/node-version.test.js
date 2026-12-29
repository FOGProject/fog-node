const assert = require('assert');
const {execFileSync, spawnSync} = require('child_process');
const path = require('path');
const {range, satisfies} = require('../../tools/lib/node-version');

const root = path.join(__dirname, '..', '..');

describe('the minimum Node.js version', () => {
  it('accepts and refuses versions by engines.node', () => {
    const wanted = '^22.24.0 || ^24.15.0 || >=26.0.0';
    ['22.24.0', '22.25.1', '24.15.0', '24.22.3', '26.0.0', '27.1.0', '26.0.0-nightly', '26.0.0-rc.1']
      .forEach((v) => assert.strictEqual(satisfies(v, wanted), true, v));
    ['18.20.0', '22.13.0', '22.23.9', '23.11.0', '24.14.9', '25.9.0']
      .forEach((v) => assert.strictEqual(satisfies(v, wanted), false, v));
  });

  it('can read the range in package.json, and this Node.js is in it', () => {
    assert.strictEqual(satisfies(process.versions.node, range), true);
  });

  it('throws on a range form that it cannot read', () => {
    assert.throws(() => satisfies('22.24.0', '22.x'), /engines\.node/);
    assert.throws(() => satisfies('22.24.0', '^22.24.0 || 24.x'), /engines\.node/);
  });

  // Each run gets a false process.versions.node before the script loads.
  const oldNode = ['-e', `
    Object.defineProperty(process, 'versions', {value: {...process.versions, node: '22.13.0'}});
    require(process.argv[1]);`];

  it('stops the installer on an older Node.js, before the first question', () => {
    const run = spawnSync(process.execPath,
      [...oldNode, path.join(root, 'tools', 'setup', 'index.js')],
      {cwd: root, encoding: 'utf8', timeout: 20000});
    assert.strictEqual(run.status, 1, run.stderr);
    assert.match(run.stderr, /needs Node\.js .*22\.24\.0.*This is Node\.js 22\.13\.0/);
    assert.strictEqual(run.stdout, '');
  });

  it('only warns when the server starts', () => {
    const out = execFileSync(process.execPath, ['-e', `
      Object.defineProperty(process, 'versions', {value: {...process.versions, node: '22.13.0'}});
      console.warn = console.log;
      require(process.argv[1]).warn();
      console.log('still running');`, path.join(root, 'tools', 'lib', 'node-version.js')],
    {encoding: 'utf8'});
    assert.match(out, /This is Node\.js 22\.13\.0[^]*still running/);
  });
});
