/**
 * Short links on our own domain, e.g. dhirennarola.com/hello.
 * Each one opens the home page and tells Google Analytics where the visitor came from.
 * To add one: add a line here (keep the code short, letters only) and release the site.
 * This file is public: no client or company names.
 */
export const shortLinks: Record<string, { source: string; medium: string; campaign: string }> = {
  hello: { source: 'email', medium: 'email', campaign: 'signature-hello' },
  sales: { source: 'email', medium: 'email', campaign: 'signature-sales' },
  reach: { source: 'email', medium: 'email', campaign: 'signature-outreach' },
  visit: { source: 'email', medium: 'email', campaign: 'outreach' },
  gmail: { source: 'email', medium: 'email', campaign: 'signature-gmail' },
  mycv: { source: 'resume', medium: 'pdf', campaign: 'general' },
  docs: { source: 'document', medium: 'pdf', campaign: 'general' },
  linkedin: { source: 'linkedin', medium: 'social', campaign: 'profile' },
};
