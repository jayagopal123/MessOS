import { useEffect, useRef, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import type { ChartOptions } from "chart.js";
import { Bar } from "react-chartjs-2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { expenseService } from "@/services/api";
import gsap from "gsap";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

interface ExpenseChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor: string;
    borderColor: string;
    borderWidth: number;
  }[];
}

type GroupByOption = "day" | "week" | "month";

export default function ExpenseChart() {
  const [chartData, setChartData] = useState<ExpenseChartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [groupBy, setGroupBy] = useState<GroupByOption>("day");
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchChartData();
  }, [groupBy]);

  useEffect(() => {
    // GSAP animation for chart reveal
    if (chartRef.current && chartData) {
      gsap.fromTo(
        chartRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" },
      );
    }
  }, [chartData]);

  const fetchChartData = async () => {
    setIsLoading(true);
    try {
      // Calculate days based on groupBy
      let days = 7;
      switch (groupBy) {
        case "day":
          days = 7;
          break;
        case "week":
          days = 28;
          break;
        case "month":
          days = 180;
          break;
      }

      const response = await expenseService.getChartData(days);

      const data = response.data || response;

      setChartData({
        labels: data.labels || [],
        datasets: [
          {
            label: "Expenses (₹)",
            data: data.values || [],
            backgroundColor: "rgba(99, 102, 241, 0.7)",
            borderColor: "rgba(99, 102, 241, 1)",
            borderWidth: 1,
          },
        ],
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to load expense data");
      // Set demo data for development
      setChartData({
        labels: getDemoLabels(),
        datasets: [
          {
            label: "Expenses (₹)",
            data: getDemoData(),
            backgroundColor: "rgba(99, 102, 241, 0.7)",
            borderColor: "rgba(99, 102, 241, 1)",
            borderWidth: 1,
          },
        ],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getDemoLabels = () => {
    const labels: string[] = [];
    const today = new Date();

    if (groupBy === "day") {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(
          date.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
          }),
        );
      }
    } else if (groupBy === "week") {
      for (let i = 3; i >= 0; i--) {
        labels.push(`Week ${4 - i}`);
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const date = new Date(today);
        date.setMonth(date.getMonth() - i);
        labels.push(date.toLocaleDateString("en-IN", { month: "short" }));
      }
    }

    return labels;
  };

  const getDemoData = () => {
    const length = groupBy === "day" ? 7 : groupBy === "week" ? 4 : 6;
    return Array.from(
      { length },
      () => Math.floor(Math.random() * 50000) + 10000,
    );
  };

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
        labels: {
          font: {
            family: "'Inter', sans-serif",
            size: 12,
          },
        },
      },
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        titleFont: {
          family: "'Inter', sans-serif",
          size: 13,
        },
        bodyFont: {
          family: "'Inter', sans-serif",
          size: 12,
        },
        padding: 12,
        callbacks: {
          label: (context) => {
            return `₹${context.parsed.y.toLocaleString("en-IN")}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            family: "'Inter', sans-serif",
            size: 11,
          },
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
        ticks: {
          font: {
            family: "'Inter', sans-serif",
            size: 11,
          },
          callback: (value) => `₹${Number(value).toLocaleString("en-IN")}`,
        },
      },
    },
    animation: {
      duration: 800,
      easing: "easeOutQuart",
    },
  };

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">
          Expense Overview
        </CardTitle>
        <div className="flex gap-1">
          {(["day", "week", "month"] as GroupByOption[]).map((option) => (
            <Button
              key={option}
              variant={groupBy === option ? "default" : "outline"}
              size="sm"
              onClick={() => setGroupBy(option)}
              className="text-xs capitalize"
            >
              {option === "day"
                ? "Daily"
                : option === "week"
                  ? "Weekly"
                  : "Monthly"}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={chartRef} className="h-[300px] w-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : error && !chartData ? (
            <div className="flex items-center justify-center h-full text-destructive">
              {error}
            </div>
          ) : chartData ? (
            <Bar data={chartData as ChartData<"bar">} options={options} />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
