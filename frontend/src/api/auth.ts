import { apiClient } from "./client";

export interface LoginPayload {
  email: string;
  password: string;
}
export interface SignupPayload {
  email: string;
  password: string;
  confirmPassword: string;
  username: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<{ message: string; data: { access_token: string; refresh_token: string } }>(
      "/auth/login",
      payload
    ),

  signup: (payload: SignupPayload) => apiClient.post("/auth/signup", payload),

  confirmEmail: (payload: { email: string; otp: string }) =>
    apiClient.patch("/auth/confirm-email", payload),

  resendConfirmEmail: (payload: { email: string }) =>
    apiClient.patch("/auth/resend-confirm-email", payload),

  requestForgotPasswordCode: (payload: { email: string }) =>
    apiClient.post("/auth/request-forget-password-code", payload),

  verifyForgotPasswordCode: (payload: { email: string; otp: string }) =>
    apiClient.patch("/auth/verify-forget-password-code", payload),

  resetForgotPasswordCode: (payload: { email: string; otp: string; password: string }) =>
    apiClient.patch("/auth/reset-forget-password-code", payload),
};

export const userApi = {
  createCashier: (payload: SignupPayload) => apiClient.post("/user/", payload),
  profile: () => apiClient.get("/user/"),
  logout: (flag: 0 | 1 = 1) => apiClient.post("/user/logout", { flag }),
};
