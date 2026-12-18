const {ObjectId} = require('mongodb');
module.exports = {
  friendlyName: 'Aquire read lock',
  description: 'Sets and gets the read lock on an image',
  inputs: {
    id: {
      friendlyName: 'Image ID',
      description: 'The Image objects ID',
      type: 'string',
      required: true
    }
  },
  exits: {
    error: {
      description: 'An error occurred'
    },
    invalid: {
      description: 'Invalid'
    },
    success: {
      description: 'All done.',
    },
  },
  fn: async function (inputs, exits) {
    let id = inputs.id;
    let db = Image.getDatastore().manager;
    // mongodb 4+ has no update() and 5+ takes no callback. The 3.x callback
    // got a write result, which is always set, so a missing or write-locked
    // image read as a lock taken. matchedCount is 0 for both.
    let result;
    try {
      result = await db.collection(Image.tableName).updateOne({_id: new ObjectId(id), writeLock: false}, {$inc: {readers: 1}});
    } catch (err) {
      return exits.error(err);
    }
    if (result.matchedCount !== 1) return exits.invalid('Image not found or write-locked');
    return exits.success(result);
  }
};
