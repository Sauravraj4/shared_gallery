const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, default: '' },
    image: { type: String, required: true },
    key: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Photo || mongoose.model('Photo', photoSchema);
