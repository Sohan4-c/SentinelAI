export function scrubPII(text: string): string {
  if (!text) return text;
  let scrubbed = text;
  
  // High-performance Regex Patterns for PII
  const patterns = [
    // Names (e.g. "John Doe", "Dr. Jane Smith", "Patient: Bob")
    { regex: /(?<=Patient:\s|Dr\.\s|Mr\.\s|Mrs\.\s|Ms\.\s)[A-Z][a-z]+\s[A-Z][a-z]+/g, replacement: '[REDACTED_NAME]' },
    // SSN
    { regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '[REDACTED_SSN]' },
    // Phone numbers (various formats)
    { regex: /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, replacement: '[REDACTED_PHONE]' },
    // Emails
    { regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, replacement: '[REDACTED_EMAIL]' },
    // Addresses
    { regex: /\b\d{1,5}\s(?:[A-Za-z0-9\s]+(?:Avenue|Lane|Road|Boulevard|Drive|Street|Ave|Dr|Rd|Blvd|Ln|St|Way|Court|Ct|Circle|Cir))\b/g, replacement: '[REDACTED_ADDRESS]' },
    // MRNs (Medical Record Numbers)
    { regex: /\bMRN[-:\s]?\d+\b/gi, replacement: '[REDACTED_MRN]' },
  ];

  for (const { regex, replacement } of patterns) {
    scrubbed = scrubbed.replace(regex, replacement);
  }

  return scrubbed;
}
