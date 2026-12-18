const assert = require('assert');

// image/aquire-read-lock and image/aquire-write-lock call the mongodb driver
// directly. On driver 3.x the callback got a write result, which is always
// set, so a missing or locked image read as a lock taken. On 4+ the old
// update() is gone. These pin the updateOne port: a lock is taken only when
// its filter matches.
describe('image locks::', () => {
  const Image = () => sails.models.image;
  const made = [];
  const mk = async (values) => {
    const image = await Image().create({name: `mocha-lock-${Date.now()}-${made.length}`, ...values}).fetch();
    made.push(image.id);
    return image;
  };
  after(() => Image().destroy({id: made}));

  // A helper's named exit rejects with err.exit set to the exit name.
  const exitOf = (promise) => promise.then(() => 'success', (err) => err.exit || err.message);

  it('a read lock on a free image takes the lock and counts the reader', async () => {
    const image = await mk({});
    assert.strictEqual(await exitOf(sails.helpers.image.aquireReadLock(image.id)), 'success');
    assert.strictEqual((await Image().findOne({id: image.id})).readers, 1);
  });

  it('a read lock on a write-locked image is refused and counts no reader', async () => {
    const image = await mk({writeLock: true});
    assert.strictEqual(await exitOf(sails.helpers.image.aquireReadLock(image.id)), 'invalid');
    assert.strictEqual((await Image().findOne({id: image.id})).readers || 0, 0);
  });

  it('a read lock on a missing image is refused', async () => {
    assert.strictEqual(await exitOf(sails.helpers.image.aquireReadLock('0123456789abcdef01234567')), 'invalid');
  });

  it('a write lock on a free image takes the lock', async () => {
    const image = await mk({});
    assert.strictEqual(await exitOf(sails.helpers.image.aquireWriteLock(image.id)), 'success');
    assert.strictEqual((await Image().findOne({id: image.id})).writeLock, true);
  });

  it('a write lock on an image with a reader is refused', async () => {
    const image = await mk({readers: 1});
    assert.strictEqual(await exitOf(sails.helpers.image.aquireWriteLock(image.id)), 'invalid');
    assert.strictEqual((await Image().findOne({id: image.id})).writeLock, false);
  });
});
