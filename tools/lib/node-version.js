// Checks the running Node.js against `engines.node` in package.json. npm only
// warns about it, and `loglevel=error` in .npmrc hides that warning.
// Load this file before any dependency: an older Node can fail on the first
// require() of an ESM-only package, with an error that does not name the cause.
const range = require('../../package.json').engines.node;

// A prerelease counts as its release: 26.0.0-rc.1 is read as 26.0.0.
const parse = (version) => version.split('-')[0].split('.').map(Number);

// Reads only the two forms that engines.node uses: ^x.y.z and >=x.y.z.
const satisfies = (version, wanted) => {
  const have = parse(version);
  // Read every item before the comparison, so a bad one always throws.
  const items = wanted.split('||').map((item) => {
    const match = /^(\^|>=)(\d+\.\d+\.\d+)$/.exec(item.trim());
    if (!match) throw new Error(`Cannot read "${item.trim()}" in engines.node`);
    return {caret: match[1] === '^', min: parse(match[2])};
  });
  return items.some(({caret, min}) => {
    if (caret && have[0] !== min[0]) return false;
    const diff = have.map((part, i) => part - min[i]).find((part) => part !== 0);
    return diff === undefined || diff > 0;
  });
};

const message = (version) => `fog-node needs Node.js ${range}. This is Node.js ${version}.\n`
  + 'Install a newer version from https://nodejs.org or with your package manager.';

module.exports = {
  range,
  satisfies,
  // The installer: stop before the first question.
  require: () => {
    if (satisfies(process.versions.node, range)) return;
    console.error(message(process.versions.node));
    process.exit(1);
  },
  // A server that already runs: say it, and start anyway.
  warn: () => {
    if (satisfies(process.versions.node, range)) return;
    console.warn(message(process.versions.node));
  }
};
