module.exports = {
  up: (db, logger, next) => {
    // mongodb 3.x update() with no options changed the first match only;
    // updateOne keeps that. 5+ takes no callback.
    db.collection('role').updateOne({}, {$set: {isCool: true}}).then(() => next(), next);
  },
  down: (db, logger, next) => {
    db.collection('role').updateOne({}, {$set: {isCool: false}}).then(() => next(), next);
  },
  _meta: {
    description: 'Add an isCool flag to the Role model'
  }
};
