import { getAuthToken } from './github-app-auth.js';
import { defaultCoreRepository } from '../automate/common/ecosystem-config.mjs';

process.env.GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || await getAuthToken();
process.env.TECHNICAL_LEAD_CORE_REPOSITORY = process.env.TECHNICAL_LEAD_CORE_REPOSITORY || defaultCoreRepository();

await import('../automate/scripts/technical-lead-pr-finalizer.mjs');
