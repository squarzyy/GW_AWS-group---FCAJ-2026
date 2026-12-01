const API_URL = "http://localhost:3000/api";
const TOKEN_KEY = "pmb-token";

export const auth = {
  token: localStorage.getItem(TOKEN_KEY),
  user: null,

  async request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...options.headers
      }
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "REQUEST_FAILED");
    }
    return data;
  },

  async restore() {
    if (!this.token) return null;
    try {
      const data = await this.request("/auth/me");
      this.user = data.user;
    } catch {
      this.logout();
    }
    return this.user;
  },

  async login(payload, register = false) {
    const endpoint = register ? "register" : "login";
    const data = await this.request(`/auth/${endpoint}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    this.token = data.token;
    this.user = data.user;
    localStorage.setItem(TOKEN_KEY, data.token);
    return data.user;
  },

  async updateProfile(payload) {
    const data = await this.request("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    this.user = data.user;
    return data.user;
  },

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(TOKEN_KEY);
  }
};
