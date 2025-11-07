import { ApiResponse } from '../interfaces/api-response.interface';

/**
 * Helper function to create a standardized success response
 * @param data - The data to include in the response
 * @param message - Optional success message
 * @returns Standardized API response
 */
export function successResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    ...(message && { message }),
  };
}

/**
 * Helper function to create a standardized error response
 * @param error - The error message
 * @returns Standardized API error response
 */
export function errorResponse(error: string): ApiResponse {
  return {
    success: false,
    error,
  };
}
