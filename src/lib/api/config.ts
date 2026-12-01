/**
 * API Configuration for FastAPI Backend Integration
 * 
 * This file centralizes all API endpoint configurations to migrate from
 * Next.js API routes to the new FastAPI backend running on port 9000.
 * 
 * Migration Progress:
 * - ✅ Backend: FastAPI server running on http://localhost:9000
 * - 🔄 Frontend: Updating API calls to use new endpoints
 * - 📋 Next: Authentication flow integration
 */

// Environment-based API base URL configuration
const getApiBaseUrl = (): string => {
  // In production, use Next.js API routes as fallback when FastAPI backend is not deployed
  if (process.env.NODE_ENV === 'production') {
    // Only use FastAPI URL if explicitly configured, otherwise use Next.js API routes
    return process.env.NEXT_PUBLIC_FASTAPI_URL || '';
  }
  
  // Development: FastAPI server running locally on port 9000
  return process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:9000';
};

export const API_BASE_URL = getApiBaseUrl();

type RequestConfig = {
  headers?: Record<string, string>;
  fallback?: string;
};

/**
 * FastAPI Endpoint Mappings
 * Maps old Next.js API routes to new FastAPI endpoints
 */
export const API_ENDPOINTS = {
  AI: {
    CHAT_QUERY: '/api/ai/chat/query',
  },
  SYSTEM: {
    HEALTH: '/api/system/health',
  },
} as const;

/**
 * API Request Helper Functions
 */
export class ApiClient {
  private static baseUrl = API_BASE_URL;

/**
 * Make a request to the FastAPI backend
 */
static async request<T>(
  endpoint: string,
  options: RequestInit & RequestConfig = {}
): Promise<T> {
  const { fallback, ...fetchOptions } = options;
  
  // If no base URL is configured (production without deployed backend), try fallback immediately
  if (!this.baseUrl && fallback) {
    console.log(`No backend URL configured, using fallback: ${fallback}`);
    return this.requestFallback<T>(fallback, fetchOptions);
  }
  
  // If no base URL and no fallback, throw a helpful error
  if (!this.baseUrl) {
    throw new Error(`Backend not available and no fallback provided for ${endpoint}`);
  }

  const url = `${this.baseUrl}${endpoint}`;

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = this.getAuthToken();
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    ...fetchOptions,
    headers: {
      ...defaultHeaders,
      ...(fetchOptions.headers ?? {}),
    },
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      if (fallback) {
        console.log(`Backend request failed (${response.status}), trying fallback: ${fallback}`);
        return await this.requestFallback<T>(fallback, config);
      }
      const text = await response.text();
      throw new Error(`API request failed: ${response.status} ${response.statusText} - ${text}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    return text ? (JSON.parse(text) as T) : (undefined as T);
  } catch (error) {
    if (fallback) {
      console.log(`Backend request error, trying fallback: ${fallback}`, error);
      return await this.requestFallback<T>(fallback, config);
    }
    console.error(`API request failed for ${endpoint}:`, error);
    throw error;
  }
}  /**
   * GET request helper
   */
  static async get<T>(endpoint: string, config: RequestConfig = {}): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', ...config });
  }

  /**
   * POST request helper
   */
  static async post<T>(
    endpoint: string, 
    data?: unknown, 
    config: RequestConfig = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...config,
    });
  }

  /**
   * PUT request helper
   */
  static async put<T>(
    endpoint: string,
    data?: unknown,
    config: RequestConfig = {}
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...config,
    });
  }

  /**
   * DELETE request helper
   */
  static async delete<T>(endpoint: string, config: RequestConfig = {}): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', ...config });
  }

  private static async requestFallback<T>(fallback: string, options: RequestInit): Promise<T> {
    const url = this.resolveFallbackUrl(fallback);
    const response = await fetch(url, options);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Fallback request failed: ${response.status} ${response.statusText} - ${text}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    return text ? (JSON.parse(text) as T) : (undefined as T);
  }

  private static resolveFallbackUrl(fallback: string): string {
    if (fallback.startsWith('http')) {
      return fallback;
    }

    if (typeof window !== 'undefined') {
      return fallback;
    }

    const origin = process.env.NEXTAUTH_URL || process.env.VERCEL_URL || 'http://localhost:3000';
    if (origin.startsWith('http')) {
      return `${origin}${fallback}`;
    }
    return `https://${origin}${fallback}`;
  }

  /**
   * Get authentication token from storage or session
   * TODO: Implement proper token management
   */
  private static getAuthToken(): string | null {
    // For now, return null - will be implemented with authentication
    // In production, this would get the JWT token from:
    // - localStorage/sessionStorage
    // - NextAuth session
    // - HTTP-only cookies
    return null;
  }
}

/**
 * Specific API service functions for common operations
 */
export const aiService = {
  /**
   * Send a question to the backend analytics engine. The backend answers only the owner key;
   * the site assistant is a separate thing and is never used as a fallback here.
   */
  async query(query: string, includeContext = true, contextDays = 30) {
    return ApiClient.post(API_ENDPOINTS.AI.CHAT_QUERY, {
      query,
      include_context: includeContext,
      context_days: contextDays,
    });
  },

};

/**
 * System service functions
 */
interface SystemHealthResponse {
  status: string;
  source?: string;
  [key: string]: unknown;
}

export const systemService = {
  /**
   * Basic health check
   */
  async healthCheck(): Promise<SystemHealthResponse> {
    // If no backend URL is configured, use Next.js API route fallback
    if (!API_BASE_URL) {
      return ApiClient.get<SystemHealthResponse>('/health').catch(() => {
        // If fallback also fails, return a default response
        return { status: 'ok', source: 'frontend-only' };
      });
    }
    
    return ApiClient.get<SystemHealthResponse>(API_ENDPOINTS.SYSTEM.HEALTH, {
      fallback: '/health',
    }).catch(() => {
      // If both FastAPI and fallback fail, return frontend-only status
      return { status: 'ok', source: 'frontend-only' };
    });
  },

};

// Export for backward compatibility and gradual migration
export default {
  API_BASE_URL,
  API_ENDPOINTS,
  ApiClient,
  aiService,
  systemService,
};
