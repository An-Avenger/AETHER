import { apiFetch } from './apiClient';

export async function fetchAIScientistRecommendation(context) {
  return apiFetch('/api/ai/scientist/recommendation', {
    method: 'POST',
    body: JSON.stringify({ context }),
  });
}
