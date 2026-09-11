const mongoose = require('mongoose');

const gateSchema = new mongoose.Schema(
  {
    gateCode: {
      type: String,
      required: [true, 'Gate code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    gateLetter: {
      type: String,
      required: [true, 'Gate letter is required (e.g. A, B, C, D)'],
      trim: true,
      uppercase: true
    },
    name: {
      type: String,
      required: [true, 'Gate name is required'],
      trim: true,
      maxlength: [100, 'Gate name cannot exceed 100 characters']
    },
    sector: {
      type: String,
      trim: true,
      default: 'Main Terminal'
    },
    assignedGuard: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guard',
      default: null
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'closed', 'maintenance', 'restricted'],
        message: '{VALUE} is not a valid gate status'
      },
      default: 'open',
      index: true
    },
    clearanceLevel: {
      type: String,
      trim: true,
      default: 'Level 4 - High Security'
    },
    trafficCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        ret.id = ret._id;
        return ret;
      }
    }
  }
);

const Gate = mongoose.model('Gate', gateSchema);

module.exports = Gate;
