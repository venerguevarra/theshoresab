const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export const inquiryLimits = { name: 100, email: 254, phone: 40, lotOrPhase: 100, message: 2000 };

const configuredEndpoint = import.meta.env.VITE_INQUIRY_ENDPOINT?.trim();
const inquiryEndpoint = configuredEndpoint && URL.canParse(configuredEndpoint)
  && new URL(configuredEndpoint).protocol === 'https:' ? configuredEndpoint : '';
const isFormspark = inquiryEndpoint && new URL(inquiryEndpoint).hostname === 'submit-form.com';

const configuredEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();
export const contactEmail = configuredEmail && emailPattern.test(configuredEmail) ? configuredEmail : '';
export const contactPhone = import.meta.env.VITE_CONTACT_PHONE?.trim() ?? '';

export function validateInquiry(values) {
  const errors = {};
  if (!values.name) errors.name = 'Enter your name.';
  if (!values.email) errors.email = 'Enter your email address.';
  else if (!emailPattern.test(values.email)) errors.email = 'Enter a valid email address.';
  if (values.phone && !isPhoneNumber(values.phone)) errors.phone = 'Enter a valid phone number.';
  if (!values.message) errors.message = 'Enter a message.';

  for (const [field, limit] of Object.entries(inquiryLimits)) {
    if (values[field].length > limit) errors[field] = `Use ${limit} characters or fewer.`;
  }

  return errors;
}

function isPhoneNumber(value) {
  const number = value.replace(/\s*(?:ext\.?|x|#)\s*\d{1,6}$/iu, '');
  return /^\+?[\d\s().-]+$/u.test(number)
    && /^\d{7,15}$/u.test(number.replace(/\D/gu, ''));
}

export async function sendInquiry(data) {
  if (!inquiryEndpoint) return 'Online inquiries are unavailable right now. Please try again later.';

  const response = await fetch(inquiryEndpoint, {
    method: 'POST',
    headers: isFormspark
      ? { Accept: 'application/json', 'Content-Type': 'application/json' }
      : { Accept: 'application/json' },
    body: isFormspark ? JSON.stringify(Object.fromEntries(data)) : data,
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });

  if (isFormspark && response.status === 402) return 'Online inquiries are unavailable right now. Please try again later.';
  if (response.status === 429) return 'Too many attempts. Wait a moment before trying again.';
  if (response.status === 204) return '';
  if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
    const result = await response.json();
    if (result?.ok !== false && !result?.error && !result?.errors?.length) return '';
  }
  return 'We couldn’t send your inquiry. Please try again.';
}
