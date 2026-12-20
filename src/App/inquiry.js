const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export const inquiryLimits = { name: 100, email: 254, phone: 40, lotOrPhase: 100, message: 2000 };

function httpsEndpoint(value) {
  const endpoint = value?.trim();
  return endpoint && URL.canParse(endpoint) && new URL(endpoint).protocol === 'https:' ? endpoint : '';
}

const inquiryEndpoint = httpsEndpoint(import.meta.env.VITE_INQUIRY_ENDPOINT);
const brokerEndpoint = httpsEndpoint(import.meta.env.VITE_BROKER_INQUIRY_ENDPOINT);

const configuredEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();
export const contactEmail = configuredEmail && emailPattern.test(configuredEmail) ? configuredEmail : '';
export const contactPhone = import.meta.env.VITE_CONTACT_PHONE?.trim() ?? '';

export function validateInquiry(values, { requireMessage = true } = {}) {
  const errors = {};
  if (!values.name) errors.name = 'Enter your name.';
  if (!values.email) errors.email = 'Enter your email address.';
  else if (!emailPattern.test(values.email)) errors.email = 'Enter a valid email address.';
  if (values.phone && !isPhoneNumber(values.phone)) errors.phone = 'Enter a valid phone number.';
  if (requireMessage && !values.message) errors.message = 'Enter a message.';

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
  return sendToEndpoint(inquiryEndpoint, data);
}

export async function sendBrokerInquiry(data) {
  if (!brokerEndpoint) return 'Broker introduction requests are not available online yet. Please contact The Shores using the lot inquiry form.';
  return sendToEndpoint(brokerEndpoint, data);
}

async function sendToEndpoint(endpoint, data) {
  if (!endpoint) return 'Online inquiries are unavailable right now. Please try again later.';
  const isFormspark = new URL(endpoint).hostname === 'submit-form.com';

  const response = await fetch(endpoint, {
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
