
import api from './api';

export const askAiAssistant = async (message) => {
  const response = await api.post('/ai-assistant', { message });
  return response.data;
};
