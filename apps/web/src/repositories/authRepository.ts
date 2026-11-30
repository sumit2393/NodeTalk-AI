import { api, type AuthSession } from '../api';

export interface AuthInput {
  email: string;
  password: string;
  full_name?: string;
  org_name?: string;
}

// Authentication repository: adapts auth operations to the HTTP API layer.
export const authRepository = {
  login: (input: Pick<AuthInput, 'email' | 'password'>): Promise<AuthSession> =>
    api.login(input.email, input.password),

  register: (input: AuthInput & { full_name: string; org_name: string }): Promise<AuthSession> =>
    api.register({
      full_name: input.full_name,
      email: input.email,
      password: input.password,
      org_name: input.org_name,
    }),

  logout: (refreshToken: string): Promise<void> => api.logout(refreshToken),
};
