const mongoose = require('mongoose');

const passSchema = new mongoose.Schema(
  {
    passNumber: {
      type: String,
      required: [true, 'Pass number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      default: null,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true,
      maxlength: [100, 'Visitor name cannot exceed 100 characters']
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    company: {
      type: String,
      trim: true,
      default: 'Port Visiting Contractor'
    },
    passType: {
      type: String,
      enum: {
        values: [
          'visitor',
          'contractor',
          'cargo_crew',
          'official_inspector',
          'port_agent',
          'day_visitor'
        ],
        message: '{VALUE} is not a valid pass type'
      },
      default: 'visitor'
    },
    purpose: {
      type: String,
      required: [true, 'Purpose of visit is required'],
      trim: true
    },
    destination: {
      type: String,
      trim: true,
      default: 'Berth 1 - Main Container Terminal'
    },
    duration: {
      type: String,
      trim: true,
      default: '1 Day'
    },
    vehicleNumber: {
      type: String,
      trim: true,
      default: 'None (Walk-in)'
    },
    status: {
      type: String,
      enum: {
        values: [
          'pending',
          'approved',
          'rejected',
          'active',
          'used',
          'expired',
          'cancelled'
        ],
        message: '{VALUE} is not a valid pass status'
      },
      default: 'pending',
      index: true
    },
    visitDate: {
      type: Date,
      default: Date.now,
      index: true
    },
    validFrom: {
      type: Date,
      default: null
    },
    validUntil: {
      type: Date,
      default: null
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
    visitCount: {
      type: Number,
      default: 1,
      min: 1
    },
    checkInTime: {
      type: Date,
      default: null
    },
    checkOutTime: {
      type: Date,
      default: null
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    authorizedByNote: {
      type: String,
      trim: true,
      default: ''
    },
    rejectReason: {
      type: String,
      trim: true,
      default: ''
    },
    qrCodeData: {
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

// Auto-generate unique passNumber (e.g. PP-8021) if not provided
passSchema.pre('validate', async function (next) {
  if (!this.passNumber) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    this.passNumber = `PP-${randomNum}`;
  }
  if (!this.qrCodeData) {
    this.qrCodeData = this.passNumber;
  }
  next();
});

const Pass = mongoose.model('Pass', passSchema);

module.exports = Pass;
