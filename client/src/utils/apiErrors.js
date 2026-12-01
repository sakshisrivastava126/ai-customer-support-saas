const REQUIRED_MESSAGE = 'This field is required';

function capitalize(text) {
  return text ? `${text[0].toUpperCase()}${text.slice(1)}` : text;
}

function describeIssue(issue) {
  if (issue.code === 'invalid_type') return REQUIRED_MESSAGE;
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return issue.minimum <= 1 ? REQUIRED_MESSAGE : `Must be at least ${issue.minimum} characters`;
  }
  if (issue.code === 'too_big' && issue.origin === 'string') return `Must be at most ${issue.maximum} characters`;
  if (issue.code === 'invalid_format' && issue.format === 'email') return 'Enter a valid email address';
  if (issue.code === 'too_big' && issue.origin === 'array') return `Must have at most ${issue.maximum} items`;
  return issue.message;
}

export function getFieldErrors(error) {
  const fieldErrors = {};
  if (error?.code === 'EMAIL_TAKEN') fieldErrors.email = error.message;
  if (error?.code !== 'VALIDATION_ERROR') return fieldErrors;
  for (const issue of error.details ?? []) {
    const field = issue.path?.[0];
    if (typeof field === 'string' && !fieldErrors[field]) fieldErrors[field] = describeIssue(issue);
  }
  return fieldErrors;
}

export function isNotFoundError(error) {
  return error?.status === 404 || error?.code === 'VALIDATION_ERROR';
}

export function getListFieldErrors(error, field) {
  const itemErrors = new Map();
  let listError = null;
  if (error?.code !== 'VALIDATION_ERROR') return { itemErrors, listError: error?.message ?? null };
  for (const issue of error.details ?? []) {
    if (issue.path?.[0] !== field) continue;
    const index = issue.path[1];
    if (Number.isInteger(index)) {
      if (!itemErrors.has(index)) itemErrors.set(index, capitalize(describeIssue(issue)));
    } else {
      listError ??= capitalize(describeIssue(issue));
    }
  }
  if (itemErrors.size === 0 && !listError) listError = error.message;
  return { itemErrors, listError };
}
