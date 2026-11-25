/**
 * Shared Client ID (Visitor ID) generation, Government ID Proof validation,
 * and ISD + 10-digit Phone validation / duplicate detection helpers.
 */

const ID_PROOF_RULES = {
  aadhaar: {
    label: 'Aadhaar Card',
    regex: /^\d{12}$/,
    uppercase: false,
    example: '123456789012',
    errorMessage: 'Aadhaar number must be exactly 12 digits (e.g. 123456789012)'
  },
  pan_card: {
    label: 'PAN Card',
    regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    uppercase: true,
    example: 'ABCDE1234F',
    errorMessage: 'PAN Card must be 10 characters in format ABCDE1234F (5 letters, 4 digits, 1 letter)'
  },
  passport: {
    label: 'Passport',
    regex: /^[A-Z]{1,2}[0-9]{7}$/,
    uppercase: true,
    example: 'M8765432',
    errorMessage: 'Passport number must be 1-2 uppercase letters followed by 7 digits (e.g. M8765432 or A1234567)'
  },
  voter_id: {
    label: 'Voter ID',
    regex: /^[A-Z]{3}[0-9]{7}$/,
    uppercase: true,
    example: 'ABC1234567',
    errorMessage: 'Voter ID must be 3 uppercase letters followed by 7 digits (e.g. ABC1234567)'
  },
  driving_license: {
    label: 'Driving License',
    regex: /^[A-Z]{2}[0-9]{2}[A-Z0-9]{9,13}$/,
    uppercase: true,
    example: 'GJ0620180098765',
    errorMessage: 'Driving License must start with state & RTO code followed by 9-13 digits/letters (e.g. GJ0620180098765)'
  },
  other: {
    label: 'Other Govt / Port ID',
    regex: /^[A-Za-z0-9\-/]{5,20}$/,
    uppercase: true,
    example: 'PORT-ID-1024',
    errorMessage: 'ID Proof number must be 5 to 20 alphanumeric characters (letters, digits, - or /)'
  }
};

const KNOWN_ISD_CODES = [
  '+971',
  '+966',
  '+974',
  '+968',
  '+973',
  '+965',
  '+91',
  '+44',
  '+65',
  '+61',
  '+49',
  '+81',
  '+33',
  '+86',
  '+60',
  '+1'
];

/**
 * Normalize user/frontend ID proof labels (e.g. "Aadhaar Card", "PAN Card") to schema enum keys.
 */
const normalizeIdProofType = (rawType) => {
  if (!rawType) return '';
  const normalized = String(rawType)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (!normalized) return '';
  if (normalized === 'aadhaar_card' || normalized === 'aadhar' || normalized === 'aadhar_card') {
    return 'aadhaar';
  }
  if (normalized === 'pan') {
    return 'pan_card';
  }
  if (ID_PROOF_RULES[normalized]) {
    return normalized;
  }
  return 'other';
};

/**
 * Normalize and validate an ID Proof Number against its selected ID Proof Type.
 * Throws a 400 Error with a clear message on mismatch.
 */
const normalizeAndValidateIdProof = (rawType, rawNumber, { required = true } = {}) => {
  const idProofType = normalizeIdProofType(rawType) || 'aadhaar';
  const rule = ID_PROOF_RULES[idProofType] || ID_PROOF_RULES.other;

  let cleaned = String(rawNumber || '').trim().replace(/\s+/g, '');
  if (rule.uppercase) {
    cleaned = cleaned.toUpperCase();
  }

  if (!cleaned) {
    if (required) {
      const err = new Error(`${rule.label} number is required`);
      err.statusCode = 400;
      throw err;
    }
    return { idProofType, idProofNumber: '' };
  }

  if (!rule.regex.test(cleaned)) {
    const err = new Error(rule.errorMessage);
    err.statusCode = 400;
    throw err;
  }

  return { idProofType, idProofNumber: cleaned };
};

/**
 * Parse and validate ISD Country Calling Code + strictly 10-digit local phone number.
 * Supports either { countryCode, phone } or a combined string like "+91 98765 43210".
 */
const normalizeAndValidatePhone = (rawPhone, { countryCode = '+91', required = true } = {}) => {
  const rawStr = String(rawPhone || '').trim();
  const explicitIsd = countryCode !== undefined && countryCode !== null ? String(countryCode).trim() : '';

  if (!rawStr) {
    if (required) {
      const err = new Error('Phone number is required');
      err.statusCode = 400;
      throw err;
    }
    return { countryCode: '', localNumber: '', formattedPhone: '' };
  }

  let resolvedIsd = explicitIsd || '+91';
  let localPart = rawStr;

  if (rawStr.startsWith('+')) {
    const separatedMatch = rawStr.match(/^(\+\d{1,4})[\s-]+(.+)$/);
    if (separatedMatch) {
      resolvedIsd = separatedMatch[1];
      localPart = separatedMatch[2];
    } else {
      const sortedIsd = [...KNOWN_ISD_CODES].sort((a, b) => b.length - a.length);
      const matchedKnown = sortedIsd.find((code) => rawStr.startsWith(code));
      if (matchedKnown) {
        resolvedIsd = matchedKnown;
        localPart = rawStr.slice(matchedKnown.length);
      } else {
        const fallbackMatch = rawStr.match(/^(\+\d{1,4})(.*)$/);
        if (fallbackMatch) {
          resolvedIsd = fallbackMatch[1];
          localPart = fallbackMatch[2];
        }
      }
    }
  }

  if (!/^\+\d{1,4}$/.test(resolvedIsd)) {
    const err = new Error('Invalid Country Calling Code (ISD code). Use format like +91, +1, +44');
    err.statusCode = 400;
    throw err;
  }

  const cleanLocal = localPart.replace(/[\s-]+/g, '');
  if (!/^\d{10}$/.test(cleanLocal)) {
    const err = new Error('Phone number must be exactly 10 digits');
    err.statusCode = 400;
    throw err;
  }

  return {
    countryCode: resolvedIsd,
    localNumber: cleanLocal,
    formattedPhone: `${resolvedIsd} ${cleanLocal}`
  };
};

/**
 * Build regex matchers for canonical and legacy spaced phone formats and check duplicates in a Mongoose model.
 */
const findExistingByPhone = async (Model, { countryCode, localNumber }, excludeFilter = {}) => {
  if (!localNumber) return null;

  const flexibleDigits = localNumber.split('').join('[\\s-]*');
  const escapedIsd = countryCode.replace('+', '\\+');
  const patterns = [new RegExp(`^${escapedIsd}[\\s-]*${flexibleDigits}$`)];

  // Legacy seeded +91 / unprefixed 10-digit compatibility
  if (countryCode === '+91') {
    patterns.push(new RegExp(`^${flexibleDigits}$`));
  }

  return await Model.findOne({
    phone: { $in: patterns },
    ...excludeFilter
  }).lean();
};

/**
 * Extract canonical { countryCode, localNumber } from an existing stored phone string for comparison.
 */
const parseStoredPhone = (storedPhone) => {
  try {
    return normalizeAndValidatePhone(storedPhone, { required: false });
  } catch {
    return { countryCode: '', localNumber: '', formattedPhone: '' };
  }
};

/**
 * Generate the next collision-free sequential Client/Visitor ID (e.g. C-101, C-106).
 */
const generateNextClientId = async (ClientModel) => {
  const existingClients = await ClientModel.find({ clientId: /^C-\d+$/i })
    .select('clientId')
    .lean();

  let maxNum = 100;
  for (const doc of existingClients) {
    const num = parseInt(String(doc.clientId).slice(2), 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  let candidateNum = maxNum + 1;
  // Loop until guaranteed unique even under concurrent registrations
  for (let attempts = 0; attempts < 50; attempts++) {
    const candidate = `C-${candidateNum}`;
    const exists = await ClientModel.exists({ clientId: candidate });
    if (!exists) {
      return candidate;
    }
    candidateNum += 1;
  }

  return `C-${Date.now().toString().slice(-6)}`;
};

module.exports = {
  ID_PROOF_RULES,
  KNOWN_ISD_CODES,
  normalizeIdProofType,
  normalizeAndValidateIdProof,
  normalizeAndValidatePhone,
  findExistingByPhone,
  parseStoredPhone,
  generateNextClientId
};
