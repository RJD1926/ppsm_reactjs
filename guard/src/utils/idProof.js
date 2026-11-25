export const ID_PROOF_OPTIONS = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan_card', label: 'PAN Card' },
  { value: 'passport', label: 'Passport' },
  { value: 'voter_id', label: 'Voter ID' },
  { value: 'driving_license', label: 'Driving License' },
  { value: 'other', label: 'Other' }
];

export const ID_PROOF_CONFIG = {
  aadhaar: {
    label: 'Aadhaar Card',
    maxLength: 12,
    numericOnly: true,
    uppercase: false,
    placeholder: '12-digit Aadhaar (e.g. 123456789012)',
    hint: 'Must be exactly 12 numeric digits',
    regex: /^\d{12}$/,
    error: 'Aadhaar number must be exactly 12 digits (e.g. 123456789012).'
  },
  pan_card: {
    label: 'PAN Card',
    maxLength: 10,
    numericOnly: false,
    uppercase: true,
    placeholder: '10-char PAN (e.g. ABCDE1234F)',
    hint: 'Format: 5 letters + 4 digits + 1 letter',
    regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    error: 'PAN Card must follow format ABCDE1234F (5 letters, 4 digits, 1 letter).'
  },
  passport: {
    label: 'Passport',
    maxLength: 9,
    numericOnly: false,
    uppercase: true,
    placeholder: 'e.g. M8765432 or A1234567',
    hint: '1-2 uppercase letters followed by 7 digits',
    regex: /^[A-Z]{1,2}[0-9]{7}$/,
    error: 'Passport number must be 1-2 letters followed by 7 digits (e.g. M8765432).'
  },
  voter_id: {
    label: 'Voter ID',
    maxLength: 10,
    numericOnly: false,
    uppercase: true,
    placeholder: 'e.g. ABC1234567',
    hint: '3 uppercase letters followed by 7 digits',
    regex: /^[A-Z]{3}[0-9]{7}$/,
    error: 'Voter ID must be 3 letters followed by 7 digits (e.g. ABC1234567).'
  },
  driving_license: {
    label: 'Driving License',
    maxLength: 17,
    numericOnly: false,
    uppercase: true,
    placeholder: 'e.g. GJ0620180098765',
    hint: 'State & RTO code followed by 9-13 digits/letters',
    regex: /^[A-Z]{2}[0-9]{2}[A-Z0-9]{9,13}$/,
    error: 'Driving License must start with state & RTO code (e.g. GJ0620180098765).'
  },
  other: {
    label: 'Other',
    maxLength: 20,
    numericOnly: false,
    uppercase: true,
    placeholder: 'Enter valid govt / company ID number',
    hint: '5 to 20 alphanumeric characters (letters, digits, - or /)',
    regex: /^[A-Za-z0-9\-/]{5,20}$/,
    error: 'ID Proof number must be 5 to 20 alphanumeric characters.'
  }
};

export const normalizeIdProofType = (rawType) => {
  if (!rawType) return '';
  const key = String(rawType).trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (key === 'aadhaar_card' || key === 'aadhar' || key === 'aadhar_card') return 'aadhaar';
  if (key === 'pan') return 'pan_card';
  if (ID_PROOF_CONFIG[key]) return key;
  return 'other';
};

export const getIdProofConfig = (rawType) => {
  const key = normalizeIdProofType(rawType);
  return ID_PROOF_CONFIG[key] || {
    label: 'ID Proof',
    maxLength: 20,
    numericOnly: false,
    uppercase: false,
    placeholder: 'Select ID Type first, then enter ID number',
    hint: 'Choose an ID Proof Type to see required format',
    regex: null,
    error: 'Please select an ID proof type.'
  };
};

export const formatIdProofInput = (rawType, rawValue) => {
  const cfg = getIdProofConfig(rawType);
  let val = String(rawValue || '').replace(/\s+/g, '');
  if (cfg.numericOnly) {
    val = val.replace(/\D/g, '');
  } else {
    val = val.replace(/[^a-zA-Z0-9\-/]/g, '');
    if (cfg.uppercase) {
      val = val.toUpperCase();
    }
  }
  return val.slice(0, cfg.maxLength);
};

export const validateIdProofNumber = (rawType, rawValue, required = true) => {
  const key = normalizeIdProofType(rawType);
  if (!key) {
    return 'Please select an ID proof type.';
  }
  const cfg = ID_PROOF_CONFIG[key] || ID_PROOF_CONFIG.other;
  const cleaned = formatIdProofInput(key, rawValue);
  if (!cleaned) {
    return required ? `${cfg.label} number is required.` : null;
  }
  if (cfg.regex && !cfg.regex.test(cleaned)) {
    return cfg.error;
  }
  return null;
};

export const formatIdProofLabel = (rawType) => {
  const key = normalizeIdProofType(rawType);
  return (ID_PROOF_CONFIG[key] && ID_PROOF_CONFIG[key].label) || rawType || 'ID Proof';
};

export const ISD_CODES = [
  { code: '+91', label: 'IN +91 (India)' },
  { code: '+1', label: 'US +1 (USA / Canada)' },
  { code: '+44', label: 'UK +44 (United Kingdom)' },
  { code: '+971', label: 'AE +971 (UAE)' },
  { code: '+65', label: 'SG +65 (Singapore)' },
  { code: '+61', label: 'AU +61 (Australia)' },
  { code: '+49', label: 'DE +49 (Germany)' },
  { code: '+81', label: 'JP +81 (Japan)' },
  { code: '+966', label: 'SA +966 (Saudi Arabia)' },
  { code: '+974', label: 'QA +974 (Qatar)' },
  { code: '+968', label: 'OM +968 (Oman)' },
  { code: '+973', label: 'BH +973 (Bahrain)' },
  { code: '+965', label: 'KW +965 (Kuwait)' },
  { code: '+33', label: 'FR +33 (France)' },
  { code: '+60', label: 'MY +60 (Malaysia)' },
  { code: '+86', label: 'CN +86 (China)' }
];

export const formatPhoneInput = (rawValue) =>
  String(rawValue || '').replace(/\D/g, '').slice(0, 10);

export const validatePhoneNumber = (rawValue, required = true) => {
  const digits = formatPhoneInput(rawValue);
  if (!digits) {
    return required ? 'Phone number is required.' : null;
  }
  if (!/^\d{10}$/.test(digits)) {
    return 'Phone number must be exactly 10 digits.';
  }
  return null;
};

export const splitPhoneWithIsd = (rawPhone) => {
  const str = String(rawPhone || '').trim();
  if (!str) return { countryCode: '+91', localNumber: '' };
  if (str.startsWith('+')) {
    const sortedCodes = [...ISD_CODES].sort((a, b) => b.code.length - a.code.length);
    const known = sortedCodes.find((item) => str.startsWith(item.code));
    if (known) {
      return {
        countryCode: known.code,
        localNumber: formatPhoneInput(str.slice(known.code.length))
      };
    }
    const match = str.match(/^(\+\d{1,4})[\s-]*(.+)$/);
    if (match) {
      return {
        countryCode: match[1],
        localNumber: formatPhoneInput(match[2])
      };
    }
  }
  return {
    countryCode: '+91',
    localNumber: formatPhoneInput(str)
  };
};
