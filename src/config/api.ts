// API Configuration
const API_CONFIG = {
  BASE_URL: 'https://redmarket-on.com/api/v1',
  API_KEY: '0DHW69AvO1kQkjzbPFdeDDt42qyCBPX6',
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  TIMEOUT: 30000, // 30 seconds
} as const;

export default API_CONFIG;
