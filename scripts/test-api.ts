import axios, { AxiosError } from 'axios';

const API_URL = 'https://redmarket-on.com/api/v1';
const API_KEY = '0DHW69AvO1kQkjzbPFdeDDt42qyCBPX6';

async function testApi() {
  try {
    console.log('Testing API endpoint...');
    const url = `${API_URL}/ecommerce/products`;
    console.log('API URL:', url);
    
    const response = await axios.get(url, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-API-KEY': API_KEY,
      },
      // Enable request/response logging
      transformRequest: [(data, headers) => {
        console.log('Request Headers:', headers);
        return data;
      }],
      transformResponse: [(data) => {
        try {
          return JSON.parse(data);
        } catch (e) {
          console.log('Raw response (not JSON):', data);
          return data;
        }
      }]
    });

    console.log('✅ Success! Response status:', response.status, response.statusText);
    console.log('Response headers:', response.headers);
    console.log('Response data:', JSON.stringify(response.data, null, 2));
    
    if (response.data && response.data.data) {
      const data = response.data.data;
      console.log(`✅ Received ${Array.isArray(data) ? data.length : '1'} items`);
    }
    
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      console.error('❌ Axios Error:', {
        message: axiosError.message,
        status: axiosError.response?.status,
        statusText: axiosError.response?.statusText,
        responseData: axiosError.response?.data,
        config: {
          url: axiosError.config?.url,
          method: axiosError.config?.method,
          headers: axiosError.config?.headers,
        },
      });
    } else {
      console.error('❌ Unexpected Error:', error);
    }
  }
}

// Run the test
testApi();
