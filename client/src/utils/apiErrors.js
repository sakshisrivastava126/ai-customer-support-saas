const REQUIRED_MESSAGE = 'This field is required';

function describeIssue(issue) {
  if (issue.code === 'invalid_type') return REQUIRED_MESSAGE;
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return issue.minimum <= 1 ? REQUIRED_MESSAGE : `Must be at least ${issue.minimum} characters`;
  }
  if (issue.code === 'too_big' && issue.origin === 'string') return `Must be at most ${issue.maximum} characters`;
  if (issue.code === 'invalid_format' && issue.format === 'email') return 'Enter a valid email address';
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
