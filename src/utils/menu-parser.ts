// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf = require("pdf-parse");

interface ParsedMenuItem {
  name: string;
  description?: string;
  is_veg: boolean;
}

interface ParsedMealSlot {
  type: "BREAKFAST" | "LUNCH" | "DINNER";
  items: ParsedMenuItem[];
}

interface ParsedDayMenu {
  day: string;
  meals: ParsedMealSlot[];
}

interface ParsedWeeklyMenu {
  days: ParsedDayMenu[];
  raw_text: string;
}

/**
 * Parse menu PDF and extract structured menu data
 * Expected format in PDF:
 * MONDAY
 * Breakfast: Item1, Item2, Item3
 * Lunch: Item1, Item2, Item3
 * Dinner: Item1, Item2, Item3
 *
 * TUESDAY
 * ...
 */
export async function parseMenuPDF(
  pdfBuffer: Buffer,
): Promise<ParsedWeeklyMenu> {
  const data = await pdf(pdfBuffer);
  const text: string = data.text;

  const days: ParsedDayMenu[] = [];
  const dayNames = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  // Split text by day names
  const lines: string[] = text
    .split("\n")
    .map((line: string) => line.trim())
    .filter((line: string) => line);

  let currentDay: ParsedDayMenu | null = null;

  for (const line of lines) {
    const upperLine = line.toUpperCase();

    // Check if line is a day name
    const dayMatch = dayNames.find((day) => upperLine.includes(day));
    if (dayMatch) {
      if (currentDay) {
        days.push(currentDay);
      }
      currentDay = {
        day: dayMatch,
        meals: [],
      };
      continue;
    }

    if (!currentDay) continue;

    // Parse meal type and items
    const mealTypes = ["BREAKFAST", "LUNCH", "DINNER"];
    for (const mealType of mealTypes) {
      if (upperLine.includes(mealType)) {
        // Extract items after the meal type
        const colonIndex = line.indexOf(":");
        const itemsStr =
          colonIndex !== -1
            ? line.substring(colonIndex + 1)
            : line.replace(new RegExp(mealType, "i"), "");

        const items = itemsStr
          .split(/[,;]/)
          .map((item: string) => item.trim())
          .filter((item: string) => item.length > 0)
          .map((item: string) => ({
            name: item,
            is_veg: !isNonVeg(item),
          }));

        if (items.length > 0) {
          currentDay.meals.push({
            type: mealType as "BREAKFAST" | "LUNCH" | "DINNER",
            items,
          });
        }
        break;
      }
    }
  }

  // Push the last day
  if (currentDay) {
    days.push(currentDay);
  }

  return {
    days,
    raw_text: text,
  };
}

/**
 * Simple heuristic to detect non-veg items
 */
function isNonVeg(itemName: string): boolean {
  const nonVegKeywords = [
    "chicken",
    "mutton",
    "fish",
    "egg",
    "meat",
    "prawn",
    "shrimp",
    "beef",
    "pork",
    "lamb",
    "crab",
    "lobster",
    "bacon",
    "ham",
    "keema",
    "seekh",
    "tandoori chicken",
    "butter chicken",
  ];

  const lowerName = itemName.toLowerCase();
  return nonVegKeywords.some((keyword) => lowerName.includes(keyword));
}

export { ParsedWeeklyMenu, ParsedDayMenu, ParsedMealSlot, ParsedMenuItem };
