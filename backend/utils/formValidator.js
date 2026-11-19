"use strict";

/**
 * Evaluates whether a single condition matches the submitted values
 */
function evaluateSingleCondition(cond, values) {
  if (!cond || !cond.field) return true;
  const fieldValue = values[cond.field];
  const targetValue = cond.value;

  switch (cond.operator) {
    case "equals":
      return String(fieldValue ?? "").trim().toLowerCase() === String(targetValue ?? "").trim().toLowerCase();
    case "not_equals":
      return String(fieldValue ?? "").trim().toLowerCase() !== String(targetValue ?? "").trim().toLowerCase();
    case "contains":
      if (Array.isArray(fieldValue)) {
        return fieldValue.some((v) => String(v).toLowerCase().includes(String(targetValue).toLowerCase()));
      }
      return String(fieldValue ?? "").toLowerCase().includes(String(targetValue ?? "").toLowerCase());
    case "is_empty":
      return fieldValue === undefined || fieldValue === null || fieldValue === "" || (Array.isArray(fieldValue) && fieldValue.length === 0);
    case "is_not_empty":
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== "" && (!Array.isArray(fieldValue) || fieldValue.length > 0);
    case "in":
      if (Array.isArray(targetValue)) {
        return targetValue.map(String).includes(String(fieldValue));
      }
      return false;
    default:
      return true;
  }
}

/**
 * Evaluates field visibility based on its conditional rules and section conditions
 */
function isFieldVisible(field, values) {
  // Check section conditions first
  if (field.section_conditions && !isFieldVisible({ conditions: field.section_conditions }, values)) {
    return false;
  }

  if (!field.conditions || !Array.isArray(field.conditions.rules) || field.conditions.rules.length === 0) {
    return true; // No conditions => visible
  }

  const { rules, logic = "AND", action = "SHOW" } = field.conditions;
  const matchResults = rules.map((r) => evaluateSingleCondition(r, values));

  let conditionMatched;
  if (logic === "OR") {
    conditionMatched = matchResults.some(Boolean);
  } else {
    // Default AND
    conditionMatched = matchResults.every(Boolean);
  }

  if (action === "HIDE") {
    return !conditionMatched;
  }
  return conditionMatched;
}

/**
 * Flatten all fields from sections or flat fields array
 */
function extractAllFields(schemaDefinition) {
  if (!schemaDefinition) return [];
  const fields = [];

  if (Array.isArray(schemaDefinition.sections)) {
    for (const section of schemaDefinition.sections) {
      if (Array.isArray(section.fields)) {
        for (const field of section.fields) {
          fields.push({
            ...field,
            section_id: section.id || section.key,
            section_conditions: section.conditions || null,
          });
        }
      }
    }
  }

  if (Array.isArray(schemaDefinition.fields)) {
    for (const field of schemaDefinition.fields) {
      if (!fields.some((f) => f.key === field.key)) {
        fields.push(field);
      }
    }
  }

  return fields;
}

/**
 * Validate submitted form data against the schema definition
 * @param {Object} schemaDefinition 
 * @param {Object} submittedValues - raw field key-value pairs
 * @param {Array} uploadedFiles - files uploaded in this request or previously uploaded file references
 * @returns {{ isValid: boolean, errors: Object, cleanValues: Object }}
 */
function validateRegistrationSubmission(schemaDefinition, submittedValues = {}, uploadedFiles = []) {
  const fields = extractAllFields(schemaDefinition);
  const errors = {};
  const cleanValues = {};

  const allowedFieldKeys = new Set(fields.map((f) => f.key));
  // Static informational field types that don't hold submission data
  const informationalTypes = new Set(["section_heading", "description", "divider"]);

  // 1. Check for unknown or unauthorized field injection
  for (const submittedKey of Object.keys(submittedValues)) {
    if (!allowedFieldKeys.has(submittedKey)) {
      errors[submittedKey] = `Unauthorized or unknown field key: "${submittedKey}".`;
    }
  }

  // Map uploaded files by field_key
  const filesByField = {};
  for (const f of uploadedFiles) {
    if (f.field_key) {
      if (!filesByField[f.field_key]) {
        filesByField[f.field_key] = [];
      }
      filesByField[f.field_key].push(f);
    }
  }

  // 2. Validate configured fields
  for (const field of fields) {
    if (informationalTypes.has(field.type)) {
      continue;
    }

    const key = field.key;
    const label = field.label || key;
    let rawValue = submittedValues[key];

    // Check visibility
    const visible = isFieldVisible(field, submittedValues);
    if (!visible) {
      // If field is conditionally hidden, do not validate and do not store value
      continue;
    }

    const isFileUploadType = ["file", "files", "image", "pdf", "document"].includes(field.type);

    if (isFileUploadType) {
      const associatedFiles = filesByField[key] || [];
      const hasUploadedFiles = associatedFiles.length > 0;
      const hasExistingFileRef = Boolean(rawValue);

      if (field.required && !hasUploadedFiles && !hasExistingFileRef) {
        errors[key] = field.custom_error_message || `${label} is required. Please upload a file.`;
      } else {
        cleanValues[key] = hasUploadedFiles ? associatedFiles : rawValue;
      }
      continue;
    }

    // Check required status
    const isEmpty =
      rawValue === undefined ||
      rawValue === null ||
      (typeof rawValue === "string" && rawValue.trim() === "") ||
      (Array.isArray(rawValue) && rawValue.length === 0);

    if (field.required && isEmpty) {
      errors[key] = field.custom_error_message || `${label} is required.`;
      continue;
    }

    if (isEmpty) {
      cleanValues[key] = null;
      continue;
    }

    // Field-specific validation
    switch (field.type) {
      case "email": {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (typeof rawValue !== "string" || !emailRegex.test(rawValue.trim())) {
          errors[key] = field.custom_error_message || `Please provide a valid email address for ${label}.`;
        } else {
          cleanValues[key] = rawValue.trim();
        }
        break;
      }

      case "phone": {
        const phoneRegex = /^[\d\s+\-().]{6,25}$/;
        if (typeof rawValue !== "string" || !phoneRegex.test(rawValue.trim())) {
          errors[key] = field.custom_error_message || `Please provide a valid phone number for ${label}.`;
        } else {
          cleanValues[key] = rawValue.trim();
        }
        break;
      }

      case "number":
      case "currency":
      case "percentage": {
        const numVal = Number(rawValue);
        if (isNaN(numVal)) {
          errors[key] = field.custom_error_message || `${label} must be a valid number.`;
        } else {
          if (field.min !== undefined && field.min !== null && numVal < field.min) {
            errors[key] = field.custom_error_message || `${label} must be at least ${field.min}.`;
          } else if (field.max !== undefined && field.max !== null && numVal > field.max) {
            errors[key] = field.custom_error_message || `${label} must be no more than ${field.max}.`;
          } else {
            cleanValues[key] = numVal;
          }
        }
        break;
      }

      case "select":
      case "radio": {
        const validOptions = Array.isArray(field.options) ? field.options.map((o) => String(o.value ?? o)) : [];
        if (validOptions.length > 0 && !validOptions.includes(String(rawValue))) {
          errors[key] = field.custom_error_message || `Selected option for ${label} is invalid.`;
        } else {
          cleanValues[key] = rawValue;
        }
        break;
      }

      case "multi_select":
      case "checkboxes": {
        const selectedArr = Array.isArray(rawValue) ? rawValue : [rawValue];
        const validOptions = Array.isArray(field.options) ? field.options.map((o) => String(o.value ?? o)) : [];
        if (validOptions.length > 0) {
          const hasInvalid = selectedArr.some((opt) => !validOptions.includes(String(opt)));
          if (hasInvalid) {
            errors[key] = field.custom_error_message || `One or more selected options for ${label} are invalid.`;
          } else {
            cleanValues[key] = selectedArr;
          }
        } else {
          cleanValues[key] = selectedArr;
        }
        break;
      }

      case "boolean":
      case "consent": {
        const isTrue = rawValue === true || rawValue === "true" || rawValue === 1 || rawValue === "1";
        if (field.required && !isTrue) {
          errors[key] = field.custom_error_message || `You must agree to ${label} to continue.`;
        } else {
          cleanValues[key] = Boolean(isTrue);
        }
        break;
      }

      case "text":
      case "textarea":
      case "searchable_text":
      case "url":
      case "address":
      case "full_name":
      case "password":
      default: {
        const strVal = String(rawValue);
        if (field.min_length && strVal.length < field.min_length) {
          errors[key] = field.custom_error_message || `${label} must be at least ${field.min_length} characters.`;
        } else if (field.max_length && strVal.length > field.max_length) {
          errors[key] = field.custom_error_message || `${label} must not exceed ${field.max_length} characters.`;
        } else if (field.pattern) {
          try {
            const regex = new RegExp(field.pattern);
            if (!regex.test(strVal)) {
              errors[key] = field.custom_error_message || `${label} format is invalid.`;
            } else {
              cleanValues[key] = strVal;
            }
          } catch (e) {
            cleanValues[key] = strVal;
          }
        } else {
          cleanValues[key] = strVal;
        }
        break;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleanValues,
    fields,
  };
}

module.exports = {
  evaluateSingleCondition,
  isFieldVisible,
  extractAllFields,
  validateRegistrationSubmission,
};
