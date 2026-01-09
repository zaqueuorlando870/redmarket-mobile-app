import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'auth_token';
const TOKEN_TIMESTAMP_KEY = 'auth_token_timestamp';
const TOKEN_EXPIRATION_MS = 60 * 60 * 1000; // 60 minutes

interface LoginResponse {
  token: string;
  // Add other fields from your login response if needed
}

export const isTokenValid = async (): Promise<boolean> => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const timestamp = await SecureStore.getItemAsync(TOKEN_TIMESTAMP_KEY);
  
  if (!token || !timestamp) return false;
  
  const tokenAge = Date.now() - parseInt(timestamp, 10);
  return tokenAge < TOKEN_EXPIRATION_MS;
};

export const saveAuthToken = async (token: string, credentials?: { email: string; password: string }): Promise<void> => {
  try {
    console.log('💾 Starting to save auth token and credentials...');
    
    // Save token and timestamp
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(TOKEN_TIMESTAMP_KEY, Date.now().toString())
    ]);
    
    console.log('✅ Token and timestamp saved successfully');
    
    // If credentials are provided, save them as well
    if (credentials) {
      console.log('🔑 Saving user credentials...');
      try {
        await Promise.all([
          SecureStore.setItemAsync('user_email', credentials.email),
          SecureStore.setItemAsync('user_password', credentials.password)
        ]);
        console.log('✅ Credentials saved successfully');
      } catch (credError) {
        console.error('❌ Failed to save credentials:', credError);
        // Don't rethrow here, as we still want to continue even if credentials fail
      }
    }
    
    console.log('🔐 Auth data saved successfully');
  } catch (error) {
    console.error('❌ Failed to save auth token:', error);
    // Clear any partial data that might have been saved
    await clearAuthToken().catch(console.error);
    throw error;
  }
};

export const getAuthToken = async (): Promise<string | null> => {
  return await SecureStore.getItemAsync(TOKEN_KEY);
};

export const clearAuthToken = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(TOKEN_TIMESTAMP_KEY);
};

const API_BASE_URL = 'https://redmarket-on.com/api/v1';

export const refreshAuthToken = async (): Promise<string | null> => {
  try {
    console.log('🔄 Checking for stored credentials...');
    // First check if we have stored credentials
    const [email, password] = await Promise.all([
      SecureStore.getItemAsync('user_email'),
      SecureStore.getItemAsync('user_password')
    ]);
    
    // If no credentials are stored, return null instead of throwing
    if (!email || !password) {
      console.log('ℹ️ No stored credentials available for token refresh');
      return null;
    }
    console.log('🔑 Found stored credentials, attempting to refresh token...');

    const url = `${API_BASE_URL}/login`;
    console.log('🌐 Making request to:', url);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-API-KEY': '0DHW69AvO1kQkjzbPFdeDDt42qyCBPX6',
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    console.log('📥 Received response status:', response.status);
    
    let data;
    try {
      data = await response.json();
      console.log('📦 Response data:', JSON.stringify(data, null, 2));
    } catch (parseError) {
      console.error('❌ Failed to parse response as JSON');
      const text = await response.text();
      console.error('📄 Response text:', text);
      throw new Error(`Invalid JSON response: ${text.substring(0, 100)}`);
    }
    
    if (!response.ok) {
      console.error('❌ Token refresh failed with status:', response.status);
      console.error('📝 Error message:', data?.message || 'No error message');
      console.error('🔍 Response data:', data);
      throw new Error(data?.message || `Failed to refresh token: ${response.statusText}`);
    }

    // Handle both response formats: 
    // 1. { data: { token: '...', user: {...} }, message: '...' }
    // 2. { token: '...', user: {...} }
    const token = data?.data?.token || data?.token;
    
    if (!token) {
      console.error('❌ No token in refresh response. Response data:', data);
      throw new Error('No token received in refresh response');
    }

    console.log('✅ Token refreshed successfully');
    return data.token;
  } catch (error) {
    console.error('Error in refreshAuthToken:', error);
    await clearAuthToken();
    throw error;
  }
};

export const getValidToken = async (): Promise<string | null> => {
  try {
    // First check if we have a valid token
    const currentToken = await getAuthToken();
    if (currentToken && await isTokenValid()) {
      console.log('✅ Using existing valid token');
      return currentToken;
    }

    console.log('🔑 Token expired or not found, attempting to refresh...');
    
    // Try to refresh the token
    try {
      const newToken = await refreshAuthToken();
      
      // If refresh was successful, save and return the new token
      if (newToken) {
        console.log('🔄 Successfully refreshed auth token');
        await saveAuthToken(newToken);
        return newToken;
      }
      
      // If we get here, no refresh was possible
      console.log('ℹ️ No valid token and no credentials to refresh');
      return null;
    } catch (refreshError) {
      console.error('❌ Failed to refresh token:', refreshError);
      // Clear invalid token if refresh fails
      await clearAuthToken();
      return null;
    }
  } catch (error) {
    console.error('❌ Error in getValidToken:', error);
    await clearAuthToken();
    return null;
  }
};
