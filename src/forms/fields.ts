export type Kind = 'contact' | 'book-a-demo';
export const topics = ['Product enquiry', 'Support', 'Partnership', 'Other'] as const;
export type Field = {
  name: string;
  label: string;
  type: 'text' | 'email' | 'url' | 'tel' | 'textarea' | 'select';
  required: boolean;
  limit: number;
  autocomplete?: string;
};

const name: Field = {
  name: 'name',
  type: 'text',
  label: 'Full name',
  required: true,
  limit: 120,
  autocomplete: 'name',
};
const email: Field = {
  name: 'email',
  label: 'Email address',
  type: 'email',
  required: true,
  limit: 254,
  autocomplete: 'email',
};
const company: Field = {
  name: 'company',
  label: 'Company name',
  type: 'text',
  required: false,
  limit: 150,
  autocomplete: 'organization',
};

export const fields: Record<Kind, readonly Field[]> = {
  contact: [
    name,
    email,
    company,
    { name: 'topic', label: 'Topic', type: 'select', required: false, limit: 32 },
    { name: 'message', label: 'Message', type: 'textarea', required: true, limit: 5000 },
  ],
  'book-a-demo': [
    name,
    { ...email, label: 'Work email' },
    { ...company, required: true },
    {
      name: 'website',
      label: 'Website',
      type: 'url',
      required: false,
      limit: 500,
      autocomplete: 'url',
    },
    {
      name: 'phone',
      label: 'Phone number',
      type: 'tel',
      required: false,
      limit: 40,
      autocomplete: 'tel',
    },
    {
      name: 'goal',
      label: 'What would you like to achieve?',
      type: 'textarea',
      required: false,
      limit: 5000,
    },
  ],
};

export const isRecord = (input: unknown): input is Record<string, unknown> =>
  typeof input === 'object' && input !== null && !Array.isArray(input);

const validate = (field: Field, value: string) => {
  if (!value) {
    if (!field.required) return '';
    return field.name === 'message'
      ? 'Enter a message.'
      : `Enter your ${field.label.toLowerCase()}.`;
  }
  if ([...value].length > field.limit) return `Use ${field.limit} characters or fewer.`;
  const control = [...value].some((char) => {
    const code = char.charCodeAt(0);
    return code === 127 || (code < 32 && code !== 9 && code !== 10);
  });
  if (control || (field.type !== 'textarea' && value.includes('\n'))) {
    return 'Remove line breaks or control characters.';
  }
  switch (field.type) {
    case 'email':
      if (
        !/^(?!\.)(?!.*\.\.)([a-zA-Z0-9_'+\-.]*[a-zA-Z0-9_+-])@([a-zA-Z0-9][a-zA-Z0-9-]*\.)+[a-zA-Z]{2,}$/u.test(
          value,
        )
      ) {
        return 'Enter a valid email address.';
      }
      break;
    case 'url': {
      const url = URL.canParse(value) ? new URL(value) : null;
      if (
        !url ||
        !/^https?:\/\//iu.test(value) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        !url.hostname.includes('.') ||
        /[\s\\]/u.test(value)
      ) {
        return 'Enter a website address such as https://example.com, without a query or fragment.';
      }
      break;
    }
    case 'tel':
      if (!/^\+?[0-9 ().-]+$/u.test(value) || !/^\d{5,15}$/u.test(value.replace(/\D/gu, ''))) {
        return 'Enter a phone number with 5 to 15 digits.';
      }
      break;
    case 'select':
      if (!topics.some((topic) => topic === value)) return 'Choose a topic from the list.';
  }
  return '';
};

export const checkFields = (kind: Kind, input: unknown) => {
  if (
    !isRecord(input) ||
    Object.keys(input).some((key) => !fields[kind].some((field) => field.name === key))
  )
    return null;
  const errors: Record<string, string> = {};
  const values: Record<string, string> = {};
  for (const field of fields[kind]) {
    const raw = Object.hasOwn(input, field.name) ? input[field.name] : '';
    if (typeof raw !== 'string') return null;
    const value = raw.replace(/\r\n?/gu, '\n').normalize('NFC').trim();
    const error = validate(field, value);
    if (error) errors[field.name] = error;
    if (value) values[field.name] = value;
  }
  return { errors, values };
};
