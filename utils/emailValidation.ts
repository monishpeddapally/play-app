export interface EmailValidationResult {
  isValid: boolean;
  error: string | null;
  suggestion: string | null;
}

const VALID_TLDS = [
  'com', 'org', 'net', 'edu', 'gov', 'mil', 'int', 'io', 'co', 'us', 'uk', 'ca', 
  'au', 'de', 'fr', 'jp', 'cn', 'in', 'br', 'ru', 'it', 'es', 'nl', 'se', 'no',
  'fi', 'dk', 'pl', 'be', 'at', 'ch', 'mx', 'ar', 'cl', 'nz', 'sg', 'hk', 'kr',
  'tw', 'th', 'my', 'ph', 'id', 'vn', 'za', 'ae', 'sa', 'il', 'eg', 'ng', 'ke',
  'info', 'biz', 'xyz', 'online', 'site', 'tech', 'app', 'dev', 'ai', 'me', 'tv',
  'cc', 'ws', 'live', 'email', 'cloud', 'store', 'shop', 'blog', 'news', 'pro',
];

const DISPOSABLE_DOMAINS = [
  'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'mailinator.com',
  'temp-mail.org', '10minutemail.com', 'fakeinbox.com', 'trashmail.com',
  'getnada.com', 'maildrop.cc', 'dispostable.com', 'yopmail.com',
  'sharklasers.com', 'spam4.me', 'mailnesia.com', 'tmpmail.org',
  'tmpmail.net', 'emailondeck.com', 'mohmal.com', 'tempail.com',
];

const DOMAIN_TYPO_MAP: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'g]mail.com': 'gmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.cm': 'hotmail.com',
  'hotamil.com': 'hotmail.com',
  'hitmail.com': 'hotmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'yhaoo.com': 'yahoo.com',
  'yaoo.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlook.cm': 'outlook.com',
  'outllook.com': 'outlook.com',
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'icloud.co': 'icloud.com',
  'icloud.cm': 'icloud.com',
  'iclooud.com': 'icloud.com',
  'protonmal.com': 'protonmail.com',
  'protonmai.com': 'protonmail.com',
  'portonmail.com': 'protonmail.com',
};

export function validateEmail(email: string): EmailValidationResult {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail) {
    return { isValid: false, error: 'Email address is required', suggestion: null };
  }

  if (trimmedEmail.length < 5) {
    return { isValid: false, error: 'Email address is too short', suggestion: null };
  }

  if (trimmedEmail.length > 254) {
    return { isValid: false, error: 'Email address is too long', suggestion: null };
  }

  const atCount = (trimmedEmail.match(/@/g) || []).length;
  if (atCount === 0) {
    return { isValid: false, error: 'Email must contain @ symbol', suggestion: null };
  }
  if (atCount > 1) {
    return { isValid: false, error: 'Email cannot contain multiple @ symbols', suggestion: null };
  }

  const [localPart, domain] = trimmedEmail.split('@');

  if (!localPart || localPart.length === 0) {
    return { isValid: false, error: 'Email username is missing', suggestion: null };
  }

  if (localPart.length > 64) {
    return { isValid: false, error: 'Email username is too long', suggestion: null };
  }

  if (!domain || domain.length === 0) {
    return { isValid: false, error: 'Email domain is missing', suggestion: null };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return { isValid: false, error: 'Email username cannot start or end with a dot', suggestion: null };
  }

  if (localPart.includes('..')) {
    return { isValid: false, error: 'Email username cannot contain consecutive dots', suggestion: null };
  }

  const validLocalPartRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
  if (!validLocalPartRegex.test(localPart)) {
    return { isValid: false, error: 'Email username contains invalid characters', suggestion: null };
  }

  if (domain.startsWith('.') || domain.endsWith('.')) {
    return { isValid: false, error: 'Email domain cannot start or end with a dot', suggestion: null };
  }

  if (domain.startsWith('-') || domain.endsWith('-')) {
    return { isValid: false, error: 'Email domain cannot start or end with a hyphen', suggestion: null };
  }

  if (domain.includes('..')) {
    return { isValid: false, error: 'Email domain cannot contain consecutive dots', suggestion: null };
  }

  if (!domain.includes('.')) {
    return { isValid: false, error: 'Email domain must have a valid extension', suggestion: null };
  }

  const domainParts = domain.split('.');
  const tld = domainParts[domainParts.length - 1];

  if (!tld || tld.length < 2) {
    return { isValid: false, error: 'Email domain extension is too short', suggestion: null };
  }

  if (tld.length > 10) {
    return { isValid: false, error: 'Email domain extension is invalid', suggestion: null };
  }

  const validDomainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/;
  if (!validDomainRegex.test(domain)) {
    return { isValid: false, error: 'Email domain format is invalid', suggestion: null };
  }

  if (!/^[a-zA-Z]+$/.test(tld)) {
    return { isValid: false, error: 'Email domain extension must contain only letters', suggestion: null };
  }

  if (!VALID_TLDS.includes(tld.toLowerCase())) {
    return { isValid: false, error: `".${tld}" is not a recognized email domain extension`, suggestion: null };
  }

  if (DOMAIN_TYPO_MAP[domain]) {
    const correctDomain = DOMAIN_TYPO_MAP[domain];
    const suggestedEmail = `${localPart}@${correctDomain}`;
    return {
      isValid: false,
      error: `Did you mean ${suggestedEmail}?`,
      suggestion: suggestedEmail,
    };
  }

  if (DISPOSABLE_DOMAINS.includes(domain)) {
    return { isValid: false, error: 'Disposable email addresses are not allowed', suggestion: null };
  }

  const domainName = domainParts.slice(0, -1).join('.');
  if (domainName.length < 1) {
    return { isValid: false, error: 'Email domain name is invalid', suggestion: null };
  }

  return { isValid: true, error: null, suggestion: null };
}

export function getEmailErrorMessage(email: string): string | null {
  const result = validateEmail(email);
  return result.error;
}

export function isValidEmail(email: string): boolean {
  return validateEmail(email).isValid;
}
