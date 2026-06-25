const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  message?: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  userId?: string;
}

export interface ShortenPayload {
  url: string;
  customCode?: string;
  expiresInHours?: number;
  latitude?: number;
  longitude?: number;
  platform?: string;
}

export interface ShortenResponse {
  success: boolean;
  shortCode?: string;
  shortUrl?: string;
  message: string;
}

export interface UrlItem {
  shortCode: string;
  shortUrl: string;
  longUrl: string;
  clickCount: number;
  qrClickCount: number;
  latitude?: number;
  longitude?: number;
  platform?: string;
  createdAt: string;
  expiresAt?: string;
}

export interface GetUrlsResponse {
  urls: UrlItem[];
  totalCount: number;
  page: number;
  size: number;
}

export interface DeleteResponse {
  success: boolean;
  message: string;
}

class ApiClient {
  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("accessToken");
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      // Token expired — clear auth and redirect
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      throw new Error("Unauthorized");
    }

    if (response.status === 429) {
      throw new Error("Too many requests. Please try again later.");
    }

    const data = await response.json();
    return data as T;
  }

  // Auth endpoints
  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    return this.request<RegisterResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async login(payload: LoginPayload): Promise<LoginResponse> {
    return this.request<LoginResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // URL endpoints
  async shortenUrl(payload: ShortenPayload): Promise<ShortenResponse> {
    return this.request<ShortenResponse>("/api/v1/urls", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getMyUrls(page = 0, size = 20): Promise<GetUrlsResponse> {
    return this.request<GetUrlsResponse>(
      `/api/v1/urls/mine?page=${page}&size=${size}`
    );
  }

  async deleteUrl(shortCode: string): Promise<DeleteResponse> {
    return this.request<DeleteResponse>(`/api/v1/urls/${shortCode}`, {
      method: "DELETE",
    });
  }
}

export const api = new ApiClient();
