const mongoose = require('mongoose');

const passVerificationSchema = new mongoose.Schema(
  {
    pass: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pass',
      required: [true, 'Pass reference is required'],
      index: true
    },
    passNumber: {
      type: String,
      required: [true, 'Pass number is required'],
      trim: true,
      uppercase: true,
      index: true
    },
    guard: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guard',
      default: null,
      index: true
    },
    guardUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    guardName: {
      type: String,
      trim: true,
      default: 'Duty Guard Officer'
    },
    gate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
      index: true
    },
    gateName: {
      type: String,
      trim: true,
      default: 'Gate A - North Terminal'
    },
    action: {
      type: String,
      enum: {
        values: ['check_in', 'check_out', 'verified', 'approved', 'rejected'],
        message: '{VALUE} is not a valid verification action'
      },
      required: [true, 'Verification action type is required'],
      index: true
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    },
    vehicleNumber: {
      type: String,
      trim: true,
      default: ''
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

const PassVerification = mongoose.model('PassVerification', passVerificationSchema);

module.exports = PassVerification;
