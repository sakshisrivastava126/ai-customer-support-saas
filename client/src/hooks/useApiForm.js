import { useRef, useState } from 'react';
import { getFieldErrors } from '../utils/apiErrors.js';

const FIELD_ERROR_SUMMARY = 'Please fix the highlighted fields.';

export function useApiForm(initialValues, onSubmit) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const { [name]: removed, ...rest } = current;
      return rest;
    });
  }

  function focusFirstInvalidField() {
    requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      const errors = getFieldErrors(err);
      const hasFieldErrors = Object.keys(errors).length > 0;
      setFieldErrors(errors);
      setFormError(hasFieldErrors ? FIELD_ERROR_SUMMARY : err.message);
      if (hasFieldErrors) focusFirstInvalidField();
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setValues(initialValues);
    setFieldErrors({});
    setFormError(null);
  }

  return { values, fieldErrors, formError, submitting, formRef, handleChange, handleSubmit, reset };
}
