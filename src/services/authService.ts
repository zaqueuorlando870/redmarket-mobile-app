import { api } from '../utils/apiClient';
import { ApiResponse } from '../types/common';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  first_name?: string;
  last_name?: string;
  name?: string;
  email: string;
  password: string;
  phone: string;
  password_confirmation: string;
}

export interface SocialLoginPayload {
  provider: string;
  access_token: string;
  device_name?: string;
}

export interface UserProfile {
  id: number;
  name?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  avatar_url?: string;
}

class AuthService {
  private static instance: AuthService;

  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public async login(payload: LoginPayload): Promise<ApiResponse<{ token: string; user: UserProfile }>> {
    return api.post('/auth/login', payload);
  }

  public async register(payload: RegisterPayload): Promise<ApiResponse<{ token: string; user: UserProfile }>> {
    return api.post('/auth/register', payload);
  }

  public async logout(token: string): Promise<ApiResponse<null>> {
    return api.post('/auth/logout', {}, token);
  }

  public async getMe(token: string): Promise<ApiResponse<UserProfile>> {
    return api.get('/me', token);
  }

  public async forgotPassword(email: string): Promise<ApiResponse<{ message: string }>> {
    return api.post('/auth/forgot-password', { email });
  }

  public async resetPassword(token: string, password: string, passwordConfirmation: string): Promise<ApiResponse<{ message: string }>> {
    return api.post('/auth/reset-password', {
      token,
      password,
      password_confirmation: passwordConfirmation,
    });
  }

  public async loginWithGoogle(accessToken: string, deviceName?: string): Promise<ApiResponse<{ token: string; user: UserProfile }>> {
    return this.socialLogin('google', accessToken, deviceName);
  }

  public async loginWithFacebook(accessToken: string, deviceName?: string): Promise<ApiResponse<{ token: string; user: UserProfile }>> {
    return this.socialLogin('facebook', accessToken, deviceName);
  }

  private async socialLogin(
    provider: 'google' | 'facebook',
    accessToken: string,
    deviceName: string = 'mobile-app'
  ): Promise<ApiResponse<{ token: string; user: UserProfile }>> {
    const payload: SocialLoginPayload = {
      provider,
      access_token: accessToken,
      device_name: deviceName,
    };
    
    return api.post(`/auth/social/${provider}`, payload);
  }
}

export default AuthService.getInstance();
