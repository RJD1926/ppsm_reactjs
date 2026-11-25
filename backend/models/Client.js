const mongoose = require('mongoose');
const { generateNextClientId } = require('../utils/clientValidation');

const clientSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    clientId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    company: {
      type: String,
      trim: true,
      default: 'Port Logistics Partner'
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    designation: {
      type: String,
      trim: true,
      default: 'Visitor / Contractor'
    },
    gender: {
      type: String,
      enum: {
        values: ['male', 'female', 'other', 'prefer_not_to_say'],
        message: '{VALUE} is not a valid gender option'
      },
      default: 'male'
    },
    dateOfBirth: {
      type: Date,
      default: null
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
    address: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: '{VALUE} is not a valid client status'
      },
      default: 'active',
      index: true
    },
    joinedDate: {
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

// Auto-generate unique sequential clientId (e.g. C-101, C-106) if not provided
clientSchema.pre('validate', async function (next) {
  if (!this.clientId) {
    this.clientId = await generateNextClientId(this.constructor);
  }
  next();
});

const Client = mongoose.model('Client', clientSchema);

module.exports = Client;
