export interface PasswordRecoveryMessageResponse {
  message: string;
}

export interface RequestPasswordRecoveryPayload {
  email: string;
}

export interface VerifyPasswordRecoveryPayload {
  email: string;
  code: string;
}

export interface VerifyPasswordRecoveryResponse {
  resetToken: string;
  expiresInSeconds: number;
}

export interface ResetPasswordWithRecoveryPayload {
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}
