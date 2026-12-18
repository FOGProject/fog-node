const {ObjectId} = require('mongodb');
module.exports = {
  friendlyName: 'Aquire write lock',
  description: 'Sets an image into write lock mode',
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
    // As aquire-read-lock: updateOne, and matchedCount 0 means the image is
    // missing, write-locked, or has readers.
    let result;
    try {
      result = await db.collection(Image.tableName).updateOne({_id: new ObjectId(id), writeLock: false, readers: 0}, {$set: {writeLock: true}});
    } catch (err) {
      return exits.error(err);
    }
    if (result.matchedCount !== 1) return exits.invalid('Image not found, or locked or in use');
    return exits.success(result);
  }
};
