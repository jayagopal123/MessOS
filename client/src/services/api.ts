import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

// Auth Service
export const authService = {
  register: async (data: {
    full_name: string;
    email: string;
    password: string;
    roll_number?: string;
  }) => {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post("/auth/login", data);
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get("/auth/profile");
    return response.data;
  },

  checkUser: async (email: string) => {
    const response = await api.post("/auth/check-user", { email });
    return response.data;
  },
};

// Menu Service (PDF-based)
export const menuService = {
  uploadMenuPDF: async (file: File, startDate?: string) => {
    const formData = new FormData();
    formData.append("menu_pdf", file);
    if (startDate) {
      formData.append("start_date", startDate);
    }
    // Don't set Content-Type header - let axios set it automatically with boundary
    const response = await api.post("/meals/upload-menu", formData);
    return response.data;
  },

  getWeeklyMenu: async () => {
    const response = await api.get("/meals/weekly");
    return response.data;
  },

  getTodayMenu: async () => {
    const response = await api.get("/meals/today");
    return response.data;
  },

  getMealById: async (id: string) => {
    const response = await api.get(`/meals/${id}`);
    return response.data;
  },

  updateMealStatus: async (id: string, isAvailable: boolean) => {
    const response = await api.patch(`/meals/${id}/status`, {
      is_available: isAvailable,
    });
    return response.data;
  },

  // Get menu PDF info (check if PDF exists)
  getMenuPdfInfo: async () => {
    const response = await api.get("/meals/pdf/info");
    return response.data;
  },

  // Get menu PDF URL for viewing
  getMenuPdfUrl: () => {
    const token = localStorage.getItem("token");
    return `http://localhost:3000/api/meals/pdf?token=${token}`;
  },
};

// Expense Service (PDF-only)
export const expenseService = {
  uploadBillPDF: async (
    file: File,
    data: { category: string; description?: string },
  ) => {
    const formData = new FormData();
    formData.append("bill_pdf", file);
    formData.append("category", data.category);
    if (data.description) {
      formData.append("description", data.description);
    }
    // Don't set Content-Type header - let axios set it automatically with boundary
    const response = await api.post("/expenses/upload-bill", formData);
    return response.data;
  },

  getAllExpenses: async (params?: {
    category?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const response = await api.get("/expenses", { params });
    return response.data;
  },

  getExpenseById: async (id: string) => {
    const response = await api.get(`/expenses/${id}`);
    return response.data;
  },

  getChartData: async (days?: number) => {
    const response = await api.get("/expenses/chart", { params: { days } });
    return response.data;
  },

  deleteExpense: async (id: string) => {
    const response = await api.delete(`/expenses/${id}`);
    return response.data;
  },
};

// Coupon Service
export const couponService = {
  // Student coupons
  generateStudentCoupon: async (data: { meal_type: string; date: string }) => {
    const response = await api.post("/coupons/student", data);
    return response.data;
  },

  // Visitor coupons (admin only)
  generateVisitorCoupon: async (data: {
    visitor_name: string;
    visitor_phone: string;
    meal_type: string;
    date: string;
    items: string[];
  }) => {
    const response = await api.post("/coupons/visitor", data);
    return response.data;
  },

  // Special occasion coupons (admin only)
  generateSpecialOccasionCoupons: async (data: {
    occasion_name: string;
    date: string;
    meal_type: string;
    items: string[];
    quantity: number;
  }) => {
    const response = await api.post("/coupons/special-occasion", data);
    return response.data;
  },

  // Validate coupon
  validateCoupon: async (code: string) => {
    const response = await api.get(`/coupons/validate/${code}`);
    return response.data;
  },

  // Claim item from coupon
  claimItem: async (data: { code: string; item: string }) => {
    const response = await api.post("/coupons/claim", data);
    return response.data;
  },

  // Get my coupons
  getMyCoupons: async () => {
    const response = await api.get("/coupons/my-coupons");
    return response.data;
  },

  // Admin: Get all coupons
  getAllCoupons: async (params?: {
    startDate?: string;
    endDate?: string;
    type?: string;
    status?: string;
    limit?: number;
  }) => {
    const response = await api.get("/coupons/all", { params });
    return response.data;
  },

  // Get coupon by code
  getCouponByCode: async (code: string) => {
    const response = await api.get(`/coupons/${code}`);
    return response.data;
  },
};

// Feedback Service
export const feedbackService = {
  submitFeedback: async (data: {
    meal_id: string;
    rating: number;
    comment?: string;
    categories?: { taste?: number; hygiene?: number; service?: number };
  }) => {
    const response = await api.post("/feedback", data);
    return response.data;
  },

  getAllFeedback: async (params?: {
    startDate?: string;
    endDate?: string;
    limit?: number;
  }) => {
    const response = await api.get("/feedback/all", { params });
    return response.data;
  },

  getFeedbackSummary: async (params?: {
    startDate?: string;
    endDate?: string;
  }) => {
    const response = await api.get("/feedback/summary", { params });
    return response.data;
  },

  getFeedbackTrends: async (params?: { days?: number }) => {
    const response = await api.get("/feedback/trends", { params });
    return response.data;
  },

  getMyFeedback: async () => {
    const response = await api.get("/feedback/my-feedback");
    return response.data;
  },
};

// Analytics Service
export const analyticsService = {
  getDashboardStats: async () => {
    const response = await api.get("/analytics/dashboard");
    return response.data;
  },

  getDailyStats: async (date?: string) => {
    const response = await api.get("/analytics/daily", { params: { date } });
    return response.data;
  },

  getMonthlyStats: async (month?: number, year?: number) => {
    const response = await api.get("/analytics/monthly", {
      params: { month, year },
    });
    return response.data;
  },
};

// Legacy export for backward compatibility
export const checkUser = authService.checkUser;

export default api;
