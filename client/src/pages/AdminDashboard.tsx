import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import gsap from "gsap";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import ExpenseChart from "@/components/charts/ExpenseChart";
import {
  menuService,
  expenseService,
  couponService,
  analyticsService,
  feedbackService,
} from "@/services/api";
import {
  Upload,
  FileText,
  Users,
  TrendingUp,
  Calendar,
  Utensils,
  LogOut,
  BarChart3,
  MessageSquare,
  Ticket,
  Star,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";

interface DashboardStats {
  totalUsers: number;
  totalExpenses: number;
  totalFeedback: number;
  averageRating: number;
  todayMeals: number;
  activeCoupons: number;
}

interface FeedbackItem {
  _id: string;
  meal: {
    _id: string;
    meal_date: string;
    type: string;
    day_of_week: string;
    items?: { name: string }[];
  } | null;
  rating: number;
  comment?: string;
  submitted_at: string;
}

interface CouponItem {
  _id: string;
  code: string;
  type: "student" | "visitor" | "special_occasion";
  status: "ACTIVE" | "REDEEMED" | "EXPIRED";
  meal_type: "BREAKFAST" | "LUNCH" | "DINNER";
  meal_date: string;
  created_at: string;
  student_id?: {
    _id: string;
    full_name?: string;
    email?: string;
  } | null;
  visitor_name?: string;
  occasion_name?: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [menuFile, setMenuFile] = useState<File | null>(null);
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billCategory, setBillCategory] = useState("");
  const [billDescription, setBillDescription] = useState("");
  const [uploadingMenu, setUploadingMenu] = useState(false);
  const [uploadingBill, setUploadingBill] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  // Feedback view state
  const [showFeedbackView, setShowFeedbackView] = useState(false);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  // Coupons view state
  const [couponList, setCouponList] = useState<CouponItem[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);

  // Visitor coupon state
  const [visitorForm, setVisitorForm] = useState({
    visitor_name: "",
    visitor_phone: "",
    meal_type: "lunch",
    date: new Date().toISOString().split("T")[0],
    items: "",
  });
  const [generatingCoupon, setGeneratingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const cardsRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check if user is admin
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user || user.role !== "admin") {
      navigate("/login");
      return;
    }

    // Check if we should show feedback view based on route
    if (location.pathname === "/admin/feedback") {
      setShowFeedbackView(true);
    }

    fetchDashboardStats();
    fetchAllFeedback(); // Always fetch feedback for the overview counts
    fetchAllCoupons();
    animateElements();
  }, [navigate, location.pathname]);

  const fetchAllFeedback = async () => {
    setLoadingFeedback(true);
    try {
      const response = await feedbackService.getAllFeedback({ limit: 100 });
      setFeedbackList(response || []);
    } catch (error) {
      console.error("Failed to fetch feedback:", error);
    } finally {
      setLoadingFeedback(false);
    }
  };

  const fetchAllCoupons = async () => {
    setLoadingCoupons(true);
    try {
      const response = await couponService.getAllCoupons({ limit: 100 });
      setCouponList(response || []);
    } catch (error) {
      console.error("Failed to fetch coupons:", error);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const animateElements = () => {
    // Animate header
    if (headerRef.current) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" },
      );
    }

    // Animate cards with stagger
    if (cardsRef.current) {
      const cards = cardsRef.current.querySelectorAll(".dashboard-card");
      gsap.fromTo(
        cards,
        { opacity: 0, y: 30, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: "power2.out",
          delay: 0.2,
        },
      );
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const response = await analyticsService.getDashboardStats();
      const raw = (response as any)?.data ?? response;

      setStats({
        totalUsers: raw?.total_users ?? raw?.totalUsers ?? 0,
        totalExpenses: raw?.monthly_expense ?? raw?.totalExpenses ?? 0,
        totalFeedback: raw?.total_feedback ?? raw?.totalFeedback ?? 0,
        averageRating: raw?.monthly_avg_rating ?? raw?.averageRating ?? 0,
        todayMeals: raw?.today_meals ?? raw?.todayMeals ?? 0,
        activeCoupons: raw?.active_coupons_today ?? raw?.activeCoupons ?? 0,
      });
    } catch (error) {
      console.error("Failed to fetch dashboard stats:", error);
      setStats(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMenuUpload = async () => {
    if (!menuFile) {
      setUploadMessage("Please select a PDF file");
      return;
    }

    setUploadingMenu(true);
    setUploadMessage("");
    try {
      await menuService.uploadMenuPDF(menuFile);
      setUploadMessage("Menu uploaded successfully!");
      setMenuFile(null);
      // Clear file input
      const input = document.getElementById("menu-upload") as HTMLInputElement;
      if (input) input.value = "";
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      setUploadMessage(err.response?.data?.error || "Failed to upload menu");
    } finally {
      setUploadingMenu(false);
    }
  };

  const handleBillUpload = async () => {
    if (!billFile) {
      setUploadMessage("Please select a PDF file");
      return;
    }
    if (!billCategory) {
      setUploadMessage("Please select an expense category");
      return;
    }

    setUploadingBill(true);
    setUploadMessage("");
    try {
      await expenseService.uploadBillPDF(billFile, {
        category: billCategory,
        description: billDescription,
      });
      setUploadMessage("Bill uploaded successfully!");
      setBillFile(null);
      setBillCategory("");
      setBillDescription("");
      // Clear file input
      const input = document.getElementById("bill-upload") as HTMLInputElement;
      if (input) input.value = "";
      // Refresh stats
      fetchDashboardStats();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      setUploadMessage(err.response?.data?.error || "Failed to upload bill");
    } finally {
      setUploadingBill(false);
    }
  };

  const handleGenerateVisitorCoupon = async () => {
    if (
      !visitorForm.visitor_name ||
      !visitorForm.visitor_phone ||
      !visitorForm.items
    ) {
      setCouponMessage("Please fill all required fields");
      return;
    }

    setGeneratingCoupon(true);
    setCouponMessage("");
    try {
      const response = await couponService.generateVisitorCoupon({
        ...visitorForm,
        items: visitorForm.items.split(",").map((i) => i.trim()),
      });
      setCouponMessage(
        `Coupon generated! Code: ${response.data?.code || response.code}`,
      );
      setVisitorForm({
        visitor_name: "",
        visitor_phone: "",
        meal_type: "lunch",
        date: new Date().toISOString().split("T")[0],
        items: "",
      });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      setCouponMessage(
        err.response?.data?.error || "Failed to generate coupon",
      );
    } finally {
      setGeneratingCoupon(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header
        ref={headerRef}
        className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">MessOS Admin</span>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div ref={cardsRef} className="space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="dashboard-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Users
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.totalUsers || 0}
                </div>
              </CardContent>
            </Card>

            <Card className="dashboard-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Expenses
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₹{(stats?.totalExpenses || 0).toLocaleString("en-IN")}
                </div>
              </CardContent>
            </Card>

            <Card className="dashboard-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Avg. Rating
                </CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(stats?.averageRating || 0).toFixed(1)} / 5
                </div>
              </CardContent>
            </Card>

            <Card className="dashboard-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Active Coupons
                </CardTitle>
                <Ticket className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.activeCoupons || 0}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="dashboard-card">
              <ExpenseChart />
            </div>

            {/* Feedback Summary Card */}
            <Card className="dashboard-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Feedback Overview
                </CardTitle>
                <CardDescription>Recent feedback and ratings</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Total Feedback
                    </span>
                    <span className="font-semibold text-lg">
                      {feedbackList.length > 0
                        ? feedbackList.length
                        : stats?.totalFeedback || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Average Rating
                    </span>
                    <span className="font-semibold text-lg flex items-center gap-1">
                      {feedbackList.length > 0
                        ? (
                            feedbackList.reduce((sum, f) => sum + f.rating, 0) /
                            feedbackList.length
                          ).toFixed(1)
                        : (stats?.averageRating || 0).toFixed(1)}
                      <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                    </span>
                  </div>
                  <div className="pt-4">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setShowFeedbackView(true);
                        fetchAllFeedback();
                        navigate("/admin/feedback");
                      }}
                    >
                      View All Feedback
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Feedback View Section */}
          {showFeedbackView && (
            <Card className="dashboard-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      All Student Feedback
                    </CardTitle>
                    <CardDescription>
                      View all feedback submitted by students
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={fetchAllFeedback}
                      disabled={loadingFeedback}
                    >
                      <RefreshCw
                        className={`h-4 w-4 mr-2 ${loadingFeedback ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowFeedbackView(false);
                        navigate("/admin/dashboard");
                      }}
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loadingFeedback ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : feedbackList.length > 0 ? (
                  <div className="space-y-4">
                    {feedbackList.map((feedback) => (
                      <div
                        key={feedback._id}
                        className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold capitalize">
                                {feedback.meal?.type?.toLowerCase() ||
                                  "Unknown"}{" "}
                                - {feedback.meal?.day_of_week || ""}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {feedback.meal?.meal_date
                                  ? new Date(
                                      feedback.meal.meal_date,
                                    ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })
                                  : "Unknown date"}
                              </span>
                            </div>
                            {feedback.comment && (
                              <p className="text-sm text-muted-foreground mt-2">
                                "{feedback.comment}"
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              Submitted:{" "}
                              {new Date(feedback.submitted_at).toLocaleString(
                                "en-IN",
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-4 w-4 ${
                                  star <= feedback.rating
                                    ? "text-yellow-500 fill-yellow-500"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No feedback has been submitted yet.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Upload Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Menu Upload */}
            <Card className="dashboard-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Upload Weekly Menu
                </CardTitle>
                <CardDescription>
                  Upload a PDF file containing the weekly mess menu
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="menu-upload">Menu PDF</Label>
                  <Input
                    id="menu-upload"
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setMenuFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleMenuUpload}
                  disabled={uploadingMenu || !menuFile}
                >
                  {uploadingMenu ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Menu
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Bill Upload */}
            <Card className="dashboard-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Upload Expense Bill
                </CardTitle>
                <CardDescription>
                  Upload a PDF bill to record expenses (auto-parsed)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bill-upload">Bill PDF</Label>
                  <Input
                    id="bill-upload"
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bill-category">Category</Label>
                  <Select value={billCategory} onValueChange={setBillCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="groceries">Groceries</SelectItem>
                      <SelectItem value="vegetables">Vegetables</SelectItem>
                      <SelectItem value="dairy">Dairy</SelectItem>
                      <SelectItem value="meat">Meat</SelectItem>
                      <SelectItem value="utilities">Utilities</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bill-description">
                    Description (Optional)
                  </Label>
                  <Textarea
                    id="bill-description"
                    placeholder="Add any notes about this expense"
                    value={billDescription}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setBillDescription(e.target.value)
                    }
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleBillUpload}
                  disabled={uploadingBill || !billFile || !billCategory}
                >
                  {uploadingBill ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Bill
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Visitor Coupon Generation */}
          <Card className="dashboard-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="h-5 w-5" />
                Generate Visitor Coupon
              </CardTitle>
              <CardDescription>
                Create a coupon for visitors with specific meal items
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="visitor-name">Visitor Name *</Label>
                  <Input
                    id="visitor-name"
                    placeholder="Enter visitor name"
                    value={visitorForm.visitor_name}
                    onChange={(e) =>
                      setVisitorForm({
                        ...visitorForm,
                        visitor_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="visitor-phone">Phone Number *</Label>
                  <Input
                    id="visitor-phone"
                    placeholder="Enter phone number"
                    value={visitorForm.visitor_phone}
                    onChange={(e) =>
                      setVisitorForm({
                        ...visitorForm,
                        visitor_phone: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="visitor-meal">Meal Type</Label>
                  <Select
                    value={visitorForm.meal_type}
                    onValueChange={(value) =>
                      setVisitorForm({ ...visitorForm, meal_type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="visitor-date">Date</Label>
                  <Input
                    id="visitor-date"
                    type="date"
                    value={visitorForm.date}
                    onChange={(e) =>
                      setVisitorForm({ ...visitorForm, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="visitor-items">
                    Items (comma-separated) *
                  </Label>
                  <Input
                    id="visitor-items"
                    placeholder="Rice, Dal, Sabzi, Roti"
                    value={visitorForm.items}
                    onChange={(e) =>
                      setVisitorForm({ ...visitorForm, items: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="mt-4">
                <Button
                  onClick={handleGenerateVisitorCoupon}
                  disabled={generatingCoupon}
                  className="w-full md:w-auto"
                >
                  {generatingCoupon ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Ticket className="h-4 w-4 mr-2" />
                      Generate Coupon
                    </>
                  )}
                </Button>
              </div>
              {couponMessage && (
                <div
                  className={`mt-4 p-3 rounded-md text-sm ${
                    couponMessage.includes("Code:")
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {couponMessage}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Generated Coupons */}
          <Card className="dashboard-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Ticket className="h-5 w-5" />
                    Generated Coupons
                  </CardTitle>
                  <CardDescription>
                    Recent coupons generated by students and admin
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchAllCoupons}
                  disabled={loadingCoupons}
                >
                  <RefreshCw
                    className={`h-4 w-4 mr-2 ${loadingCoupons ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loadingCoupons ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : couponList.length > 0 ? (
                <div className="space-y-3">
                  {couponList.map((coupon) => (
                    <div
                      key={coupon._id}
                      className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold">
                              {coupon.code}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                              {coupon.type.replace("_", " ")}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                coupon.status === "ACTIVE"
                                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                  : coupon.status === "REDEEMED"
                                    ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                    : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {coupon.status}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {coupon.meal_type} •{" "}
                            {new Date(coupon.meal_date).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {coupon.type === "visitor"
                              ? `Visitor: ${coupon.visitor_name || "-"}`
                              : coupon.type === "special_occasion"
                                ? `Occasion: ${coupon.occasion_name || "-"}`
                                : `Student: ${coupon.student_id?.full_name || coupon.student_id?.email || "-"}`}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Created:{" "}
                          {new Date(coupon.created_at).toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No coupons found.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Upload Message */}
          {uploadMessage && (
            <div
              className={`p-4 rounded-md text-sm ${
                uploadMessage.includes("success")
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-destructive/10 text-destructive"
              }`}
            >
              {uploadMessage}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
