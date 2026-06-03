const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface FetchOptions extends RequestInit {
  token?: string;
}

async function request<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers || {});
  
  // Set JSON headers by default if sending body
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  
  // Get token from localStorage if client side
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("wealthguard_token");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong");
  }

  return data as T;
}

export const api = {
  // Auth
  login: async (email: string, password: string) => {
    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);
    
    const data = await request<{ access_token: string; token_type: string }>("/auth/login", {
      method: "POST",
      body: formData,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    
    if (typeof window !== "undefined") {
      localStorage.setItem("wealthguard_token", data.access_token);
    }
    return data;
  },

  register: async (email: string, password: string, fullName?: string) => {
    return request<any>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("wealthguard_token");
    }
  },

  isAuthenticated: (): boolean => {
    if (typeof window !== "undefined") {
      return !!localStorage.getItem("wealthguard_token");
    }
    return false;
  },

  // Portfolio
  getPortfolio: () => request<any>("/portfolio"),
  
  addHolding: (ticker: string, quantity: number, buyPrice: number, purchaseDate?: string) => {
    return request<any>("/portfolio/holdings", {
      method: "POST",
      body: JSON.stringify({ ticker, quantity, buy_price: buyPrice, purchase_date: purchaseDate }),
    });
  },

  deleteHolding: (holdingId: number) => {
    return request<any>(`/portfolio/holdings/${holdingId}`, {
      method: "DELETE",
    });
  },

  // Market
  getLivePrices: () => request<Record<string, any>>("/market/live"),
  getHistory: (ticker: string, days = 365) => request<any[]>(`/market/history?ticker=${ticker}&days=${days}`),

  // Risk
  getRiskMetrics: () => request<any>("/risk/metrics"),

  // Anomaly & SHAP
  scanAnomalies: (ticker: string, days = 90) => request<any[]>(`/anomaly/detect?ticker=${ticker}&days=${days}`),
  getShapExplanation: (features: Record<string, number>) => {
    return request<Record<string, number>>("/explain/shap", {
      method: "POST",
      body: JSON.stringify(features),
    });
  },

  // Alerts
  getAlerts: () => request<any[]>("/alerts"),
  updateAlertStatus: (alertId: number, isRead: boolean) => {
    return request<any>(`/alerts/${alertId}`, {
      method: "PUT",
      body: JSON.stringify({ is_read: isRead }),
    });
  },
  deleteAlert: (alertId: number) => {
    return request<any>(`/alerts/${alertId}`, {
      method: "DELETE",
    });
  },

  // Compiled Dashboard
  getDashboardSummary: () => request<any>("/dashboard/summary"),
};
export default api;
