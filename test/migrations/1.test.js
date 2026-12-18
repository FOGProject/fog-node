const assert = require('assert');
const {MongoClient} = require('mongodb');
const {datastoreUrl} = require('../../tools/lib/database');
const migration = require('../../tools/migrate/lib/migration');

// Schema revision 1 called the mongodb 3.x update() with a callback. Driver
// 4+ has no update(), so a database at revision 0 could not migrate. This
// runs revision 1 up and down through the runner, on a scratch database.
describe('Schema revision 1::', () => {
  let client;
  let db;

  // As test/migrations/2.test.js: a scratch database next to the dev one.
  function scratch() {
    const ds = sails.config.datastores.fogdb;
    if (ds.url) {
      const url = new URL(ds.url);
      return {url: ds.url, name: `${decodeURIComponent(url.pathname.slice(1)) || 'fog'}_migration1_test`};
    }
    return {url: datastoreUrl(ds), name: `${decodeURIComponent(ds.database)}_migration1_test`};
  }

  const run = (from, to) => new Promise((resolve, reject) => {
    migration.run(db, from, to, () => {}, (err) => (err ? reject(err) : resolve()));
  });
  const schema = async () => (await db.collection('setting').findOne({name: 'schema'})).value;

  before(async () => {
    const target = scratch();
    client = await MongoClient.connect(target.url);
    db = client.db(target.name);
    await db.dropDatabase();
    await db.collection('role').insertOne({name: 'mocha-role'});
    await db.collection('setting').insertOne({name: 'schema', value: {revision: 0}});
  });
  after(async () => {
    if (db) { await db.dropDatabase(); }
    if (client) { await client.close(); }
  });

  it('up sets isCool and the schema Setting to 1', async () => {
    await run(0, 1);
    assert.strictEqual((await db.collection('role').findOne({name: 'mocha-role'})).isCool, true);
    assert.deepStrictEqual(await schema(), {revision: 1});
  });

  it('down clears isCool and sets the schema Setting to 0', async () => {
    await run(1, 0);
    assert.strictEqual((await db.collection('role').findOne({name: 'mocha-role'})).isCool, false);
    assert.deepStrictEqual(await schema(), {revision: 0});
  });
});
