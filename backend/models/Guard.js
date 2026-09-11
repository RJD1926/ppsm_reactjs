const mongoose = require('mongoose');

const guardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    badgeNumber: {
      type: String,
      required: [true, 'Badge number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Guard name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    address: {
      type: String,
      trim: true,
      default: ''
    },
    assignedGate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
      index: true
    },
    assignedGateName: {
      type: String,
      trim: true,
      default: 'Gate A - North Terminal'
    },
    shift: {
      type: String,
      enum: {
        values: ['day', 'evening', 'night', 'rotating_24_7'],
        message: '{VALUE} is not a valid shift option'
      },
      default: 'day'
    },
    shiftDisplay: {
      type: String,
      trim: true,
      default: 'Day Shift (06:00 - 18:00)'
    },
    status: {
      type: String,
      enum: {
        values: ['on_duty', 'off_duty', 'standby', 'active', 'inactive'],
        message: '{VALUE} is not a valid guard status'
      },
      default: 'on_duty',
      index: true
    },
    clearanceLevel: {
      type: String,
      trim: true,
      default: 'Level 4 - High Security Maritime Access'
    },
    idProofType: {
      type: String,
      enum: {
        values: ['aadhaar', 'passport', 'voter_id', 'driving_license', 'pan_card', 'other'],
        message: '{VALUE} is not a valid ID proof type'
      },
      default: 'aadhaar'
    },
    idProofNumber: {
      type: String,
      trim: true,
      default: ''
    },
    joinedAt: {
      type: Date,
      default: Date.now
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

const Guard = mongoose.model('Guard', guardSchema);

module.exports = Guard;
