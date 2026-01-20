import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { menuService, couponService, feedbackService } from "@/services/api";
import {
  Utensils,
  LogOut,
  Calendar,
  Star,
  Ticket,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
} from "lucide-react";

interface MealItem {
  name: string;
  description?: string;
  is_veg: boolean;
  is_available: boolean;
}

interface Meal {
  _id: string;
  meal_date: string;
  day_of_week: string;
  type: "BREAKFAST" | "LUNCH" | "DINNER";
  status: "PLANNED" | "SERVING" | "CLOSED";
  items: MealItem[];
  source: string;
}

interface Coupon {
  _id: string;
  code: string;
  coupon_type: string;
  meal_type: string;
  valid_date: string;
  items: string[];
  items_claimed: string[];
  is_used: boolean;
  status: string;
}

interface User {
  _id: string;
  full_name: string;
  email: string;
  role: string;
}

export default function StudentDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [todayMenu, setTodayMenu] = useState<Meal[]>([]);
  const [weeklyMenu, setWeeklyMenu] = useState<Meal[]>([]);
  const [myCoupons, setMyCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [generatingCoupon, setGeneratingCoupon] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState("lunch");
  const [couponMessage, setCouponMessage] = useState("");

  // Menu PDF state
  const [menuPdfInfo, setMenuPdfInfo] = useState<{
    exists: boolean;
    filename?: string;
    expires_at?: string;
  } | null>(null);
  const [showPdfViewer, setShowPdfViewer] = useState(true); // Show PDF by default

  // Feedback state
  const [selectedMealForFeedback, setSelectedMealForFeedback] =
    useState<string>("");
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const navigate = useNavigate();
  const cardsRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      navigate("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    setUser(parsedUser);

    // Redirect admin to admin dashboard
    if (parsedUser.role === "admin") {
      navigate("/admin/dashboard");
      return;
    }

    fetchData();
    animateElements();
  }, [navigate]);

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
    setTimeout(() => {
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
          },
        );
      }
    }, 200);
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [menuResponse, weeklyResponse, couponsResponse, pdfInfoResponse] =
        await Promise.all([
          menuService.getTodayMenu().catch(() => ({ data: [] })),
          menuService.getWeeklyMenu().catch(() => ({ data: [] })),
          couponService.getMyCoupons().catch(() => ({ data: [] })),
          menuService.getMenuPdfInfo().catch(() => ({ exists: false })),
        ]);

      setTodayMenu(menuResponse.data || menuResponse || []);
      setWeeklyMenu(weeklyResponse.data || weeklyResponse || []);
      setMyCoupons(couponsResponse.data || couponsResponse || []);
      setMenuPdfInfo(pdfInfoResponse);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateCoupon = async () => {
    setGeneratingCoupon(true);
    setCouponMessage("");
    try {
      const response = await couponService.generateStudentCoupon({
        meal_type: selectedMealType,
        date: new Date().toISOString().split("T")[0],
      });
      setCouponMessage(
        `Coupon generated! Code: ${response.data?.code || response.code}`,
      );
      fetchData(); // Refresh coupons
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      setCouponMessage(
        err.response?.data?.error || "Failed to generate coupon",
      );
    } finally {
      setGeneratingCoupon(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedMealForFeedback || feedbackRating === 0) {
      setFeedbackMessage("Please select a meal and rating");
      return;
    }

    setSubmittingFeedback(true);
    setFeedbackMessage("");
    try {
      await feedbackService.submitFeedback({
        meal_id: selectedMealForFeedback,
        rating: feedbackRating,
        comment: feedbackComment || undefined,
      });
      setFeedbackMessage("Thank you for your feedback!");
      setSelectedMealForFeedback("");
      setFeedbackRating(0);
      setFeedbackComment("");
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } };
      setFeedbackMessage(
        err.response?.data?.error || "Failed to submit feedback",
      );
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const getMealTypeIcon = (type: string) => {
    switch (type) {
      case "breakfast":
        return "🌅";
      case "lunch":
        return "☀️";
      case "dinner":
        return "🌙";
      default:
        return "🍽️";
    }
  };

  // Determine meal availability based on current time
  const getMealAvailability = (
    mealType: string,
  ): { isAvailable: boolean; statusText: string; timeRange: string } => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinutes; // Convert to minutes for easier comparison

    // Define meal time ranges (in minutes from midnight)
    const mealSchedule = {
      BREAKFAST: { start: 7 * 60, end: 10 * 60, range: "7:00 AM - 10:00 AM" }, // 7:00 AM - 10:00 AM
      LUNCH: { start: 12 * 60, end: 14 * 60 + 30, range: "12:00 PM - 2:30 PM" }, // 12:00 PM - 2:30 PM
      DINNER: { start: 19 * 60, end: 21 * 60 + 30, range: "7:00 PM - 9:30 PM" }, // 7:00 PM - 9:30 PM
    };

    const type = mealType.toUpperCase() as keyof typeof mealSchedule;
    const schedule = mealSchedule[type];

    if (!schedule) {
      return { isAvailable: false, statusText: "Unknown", timeRange: "" };
    }

    if (currentTime >= schedule.start && currentTime <= schedule.end) {
      return {
        isAvailable: true,
        statusText: "Serving Now",
        timeRange: schedule.range,
      };
    } else if (currentTime < schedule.start) {
      return {
        isAvailable: false,
        statusText: "Upcoming",
        timeRange: schedule.range,
      };
    } else {
      return {
        isAvailable: false,
        statusText: "Closed",
        timeRange: schedule.range,
      };
    }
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
            <span className="text-xl font-bold">MessOS</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, {user?.full_name}
            </span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div ref={cardsRef} className="space-y-8">
          {/* Today's Menu */}
          <Card className="dashboard-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Today's Menu
              </CardTitle>
              <CardDescription>
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                // Get today's meals from either todayMenu or weeklyMenu
                const today = new Date().toISOString().split("T")[0];
                const todaysMeals =
                  todayMenu.length > 0
                    ? todayMenu
                    : weeklyMenu.filter(
                        (meal) =>
                          new Date(meal.meal_date)
                            .toISOString()
                            .split("T")[0] === today,
                      );

                return todaysMeals.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {todaysMeals.map((meal) => {
                      const availability = getMealAvailability(meal.type);
                      return (
                        <div
                          key={meal._id}
                          className={`p-4 rounded-lg border ${
                            availability.isAvailable
                              ? "bg-card border-green-200"
                              : availability.statusText === "Upcoming"
                                ? "bg-card border-yellow-200"
                                : "bg-muted/50 opacity-60"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold capitalize flex items-center gap-2">
                              <span>
                                {getMealTypeIcon(meal.type.toLowerCase())}
                              </span>
                              {meal.type.toLowerCase()}
                            </h4>
                            {availability.isAvailable ? (
                              <span className="text-xs text-green-600 flex items-center gap-1 bg-green-50 px-2 py-1 rounded-full">
                                <CheckCircle2 className="h-3 w-3" />
                                {availability.statusText}
                              </span>
                            ) : availability.statusText === "Upcoming" ? (
                              <span className="text-xs text-yellow-600 flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded-full">
                                <Clock className="h-3 w-3" />
                                {availability.statusText}
                              </span>
                            ) : (
                              <span className="text-xs text-red-600 flex items-center gap-1 bg-red-50 px-2 py-1 rounded-full">
                                <XCircle className="h-3 w-3" />
                                {availability.statusText}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">
                            <Clock className="h-3 w-3 inline mr-1" />
                            {availability.timeRange}
                          </p>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {meal.items.map((item, idx) => (
                              <li
                                key={idx}
                                className={`flex items-center gap-1 ${!item.is_available ? "line-through opacity-50" : ""}`}
                              >
                                <span
                                  className={
                                    item.is_veg
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }
                                >
                                  {item.is_veg ? "●" : "●"}
                                </span>
                                {item.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No menu available for today. Check the Weekly Menu PDF
                    below.
                  </p>
                );
              })()}
            </CardContent>
          </Card>

          {/* Menu PDF Viewer - Displayed prominently for all students */}
          {menuPdfInfo?.exists && (
            <Card className="dashboard-card border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  📋 Weekly Menu PDF
                </CardTitle>
                <CardDescription>
                  {menuPdfInfo.filename && `File: ${menuPdfInfo.filename}`}
                  {menuPdfInfo.expires_at && (
                    <span className="ml-2">
                      • Valid until:{" "}
                      {new Date(menuPdfInfo.expires_at).toLocaleDateString(
                        "en-IN",
                        {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      variant={showPdfViewer ? "default" : "outline"}
                      onClick={() => setShowPdfViewer(!showPdfViewer)}
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      {showPdfViewer ? "Hide PDF" : "View PDF"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        window.open(menuService.getMenuPdfUrl(), "_blank")
                      }
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open in New Tab
                    </Button>
                  </div>
                  {showPdfViewer && (
                    <div className="border rounded-lg overflow-hidden bg-white">
                      <iframe
                        src={menuService.getMenuPdfUrl()}
                        className="w-full h-[600px]"
                        title="Weekly Menu PDF"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Coupon Generation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="dashboard-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-5 w-5" />
                  Generate Meal Coupon
                </CardTitle>
                <CardDescription>
                  Get your digital coupon for today's meal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Meal</Label>
                  <Select
                    value={selectedMealType}
                    onValueChange={setSelectedMealType}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">🌅 Breakfast</SelectItem>
                      <SelectItem value="lunch">☀️ Lunch</SelectItem>
                      <SelectItem value="dinner">🌙 Dinner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="w-full"
                  onClick={handleGenerateCoupon}
                  disabled={generatingCoupon}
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
                {couponMessage && (
                  <div
                    className={`p-3 rounded-md text-sm ${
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

            {/* My Coupons */}
            <Card className="dashboard-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  My Active Coupons
                </CardTitle>
                <CardDescription>
                  Your generated coupons for today
                </CardDescription>
              </CardHeader>
              <CardContent>
                {myCoupons.length > 0 ? (
                  <div className="space-y-3">
                    {myCoupons.slice(0, 5).map((coupon) => (
                      <div
                        key={coupon._id}
                        className={`p-3 rounded-lg border ${
                          coupon.is_used || coupon.status === "fully_claimed"
                            ? "bg-muted/50 opacity-60"
                            : "bg-primary/5 border-primary/20"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-mono font-semibold">
                              {coupon.code}
                            </p>
                            <p className="text-xs text-muted-foreground capitalize">
                              {coupon.meal_type} •{" "}
                              {new Date(coupon.valid_date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            {coupon.is_used ||
                            coupon.status === "fully_claimed" ? (
                              <span className="text-xs text-muted-foreground">
                                Used
                              </span>
                            ) : (
                              <span className="text-xs text-green-600">
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                        {coupon.items && coupon.items.length > 0 && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            Items: {coupon.items.join(", ")}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    No active coupons
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Feedback Section */}
          <Card className="dashboard-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Submit Feedback
              </CardTitle>
              <CardDescription>
                Help us improve by sharing your experience
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Select Meal</Label>
                    <Select
                      value={selectedMealForFeedback}
                      onValueChange={setSelectedMealForFeedback}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a meal to rate" />
                      </SelectTrigger>
                      <SelectContent>
                        {todayMenu.map((meal) => (
                          <SelectItem key={meal._id} value={meal._id}>
                            {getMealTypeIcon(meal.type.toLowerCase())}{" "}
                            {meal.type.toLowerCase()} -{" "}
                            {meal.items
                              .slice(0, 2)
                              .map((item) => item.name)
                              .join(", ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Rating</Label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackRating(star)}
                          className={`text-2xl transition-transform hover:scale-110 ${
                            star <= feedbackRating
                              ? "text-yellow-500"
                              : "text-gray-300"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="feedback-comment">
                      Comments (Optional)
                    </Label>
                    <Textarea
                      id="feedback-comment"
                      placeholder="Share your thoughts about the meal..."
                      value={feedbackComment}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFeedbackComment(e.target.value)
                      }
                      rows={4}
                    />
                  </div>

                  <Button
                    className="w-full"
                    onClick={handleSubmitFeedback}
                    disabled={
                      submittingFeedback ||
                      !selectedMealForFeedback ||
                      feedbackRating === 0
                    }
                  >
                    {submittingFeedback ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Star className="h-4 w-4 mr-2" />
                        Submit Feedback
                      </>
                    )}
                  </Button>

                  {feedbackMessage && (
                    <div
                      className={`p-3 rounded-md text-sm ${
                        feedbackMessage.includes("Thank")
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {feedbackMessage}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
