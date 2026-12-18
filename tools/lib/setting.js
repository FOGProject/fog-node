// mongodb 5+ takes no callbacks, so each call here runs the promise and keeps
// the callback interface its callers use.
module.exports = {
  create: (db, name, value, next) => {
    db.collection('setting').insertOne({name,value}).then(() => next(), next);
  },
  get: (db, name, next) => {
    db.collection('setting').findOne({name}).then((setting) => {
      // No such setting: undefined, which the caller reports, not a TypeError.
      next(null, setting ? setting.value : undefined);
    }, next);
  },
  set: (db, name, value, next) => {
    // mongodb 6+ resolves to the document itself (before the update), where
    // the 3.x callback got {value: document}. No such setting: null.
    db.collection('setting').findOneAndUpdate({name}, {$set: {value}}).then((setting) => {
      next(null, setting);
    }, next);
  },
  destroy: (db, name, next) => {
    db.collection('setting').findOneAndDelete({name}).then(() => next(), next);
  }
};
