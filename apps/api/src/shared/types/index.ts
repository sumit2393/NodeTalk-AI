export interface JwtPayload {
  userId: string;
  orgId: string;
  role: string;
  email: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}