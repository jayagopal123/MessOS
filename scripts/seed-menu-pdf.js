/**
 * Script to seed menu PDF data and create meal entries from the PDF
 * Run with: node scripts/seed-menu-pdf.js
 */

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// We'll use pdf-parse to extract text (newer version uses PDFParse class)
let PDFParse = null;
try {
  const pdfModule = require("pdf-parse");
  PDFParse = pdfModule.PDFParse;
  if (!PDFParse) {
    console.log("pdf-parse PDFParse class not found");
  }
} catch (e) {
  console.log("Note: pdf-parse not available in script:", e.message);
}

// MenuPdf Schema
const MenuPdfSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  original_name: { type: String, required: true },
  data: { type: Buffer, required: true },
  content_type: { type: String, default: "application/pdf" },
  uploaded_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  start_date: { type: Date, required: true },
  expires_at: { type: Date, required: true },
  created_at: { type: Date, default: Date.now },
});

// Meal Schema
const MealItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  is_veg: { type: Boolean, default: true },
  is_available: { type: Boolean, default: true },
});

const MealSchema = new mongoose.Schema({
  meal_date: { type: Date, required: true },
  day_of_week: {
    type: String,
    enum: [
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ],
    required: true,
  },
  type: {
    type: String,
    enum: ["BREAKFAST", "LUNCH", "DINNER"],
    required: true,
  },
  status: {
    type: String,
    enum: ["PLANNED", "SERVING", "CLOSED"],
    default: "PLANNED",
  },
  items: [MealItemSchema],
  source: { type: String, enum: ["manual", "pdf_upload"], default: "manual" },
  uploaded_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_at: { type: Date, default: Date.now },
});

MealSchema.index({ meal_date: 1, type: 1 }, { unique: true });

// User Schema
const UserSchema = new mongoose.Schema({
  full_name: String,
  email: String,
  role: String,
});

const MenuPdf = mongoose.model("MenuPdf", MenuPdfSchema);
const Meal = mongoose.model("Meal", MealSchema);
const User = mongoose.model("User", UserSchema);

// Parse menu from PDF text - handles table format
function parseMenuText(text) {
  const days = [];
  const dayNames = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line);
  let currentDay = null;
  let currentSection = null;

  // First, let's identify where each day's content starts
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const upperLine = line.toUpperCase();

    // Check if line starts with a day name
    const dayMatch = dayNames.find((day) => upperLine.startsWith(day));
    if (dayMatch) {
      if (currentDay) {
        days.push(currentDay);
      }
      currentDay = {
        day: dayMatch,
        meals: [],
        rawContent: line.substring(dayMatch.length).trim(),
      };
      continue;
    }

    // If we have a current day, accumulate content
    if (currentDay) {
      currentDay.rawContent += " " + line;
    }
  }

  if (currentDay) {
    days.push(currentDay);
  }

  // Now parse each day's content
  for (const dayData of days) {
    const content = dayData.rawContent || "";

    // Extract sections by common meal keywords
    // Try to find breakfast items (between start and Lunch/Rice/Roti keywords)
    const breakfastMatch = content.match(/^(.+?)(?=Rice|Roti|LUNCH|Kerala)/i);
    if (breakfastMatch) {
      const items = parseItemList(breakfastMatch[1]);
      if (items.length > 0) {
        dayData.meals.push({ type: "BREAKFAST", items });
      }
    }

    // Try to find lunch items (look for Rice, Roti pattern followed by dishes)
    const lunchMatch = content.match(
      /(?:Rice|Roti|Kerala rice)[^]*?(?=Chivda|Bread, Jam|Masala Puri|Sweetcorn|Dil Pasand|Kozhukkatta|Tea, Milk)/i,
    );
    if (lunchMatch) {
      const items = parseItemList(lunchMatch[0]);
      if (items.length > 0) {
        dayData.meals.push({ type: "LUNCH", items });
      }
    }

    // Try to find dinner items (last Rice/Roti section often with Sweet:)
    const dinnerMatch = content.match(
      /(?:Rice, Roti|Rice, Rasam|Vegetable Fried|Tawa Pulao)[^]*?(?:Sweet:|Banana|$)/i,
    );
    if (dinnerMatch) {
      const items = parseItemList(dinnerMatch[0]);
      if (items.length > 0) {
        dayData.meals.push({ type: "DINNER", items });
      }
    }

    // Fallback: if no meals parsed, split content into 3 roughly equal parts
    if (dayData.meals.length === 0 && content.length > 50) {
      const allItems = parseItemList(content);
      if (allItems.length >= 3) {
        const third = Math.ceil(allItems.length / 3);
        dayData.meals.push({
          type: "BREAKFAST",
          items: allItems.slice(0, third),
        });
        dayData.meals.push({
          type: "LUNCH",
          items: allItems.slice(third, third * 2),
        });
        dayData.meals.push({
          type: "DINNER",
          items: allItems.slice(third * 2),
        });
      }
    }
  }

  return days;
}

// Parse comma-separated items from text
function parseItemList(text) {
  if (!text) return [];

  // Clean up the text
  text = text.replace(/\([^)]*\)/g, ""); // Remove timing info like (7:00 - 9:45 am)
  text = text.replace(/Drink:/gi, "");
  text = text.replace(/Sweet:/gi, "");

  // Split by comma, newline, or common separators
  const rawItems = text
    .split(/[,\n]+/)
    .map((item) => item.trim())
    .filter((item) => {
      // Filter out non-food items
      if (!item || item.length < 2 || item.length > 50) return false;
      if (/^(and|with|or|the|a|an)$/i.test(item)) return false;
      if (/^\d/.test(item)) return false; // Starts with number
      if (/pm|am|:|00/i.test(item)) return false; // Time patterns
      return true;
    });

  return rawItems.map((name) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    is_veg: !isNonVeg(name),
  }));
}

function isNonVeg(itemName) {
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
  ];
  const lowerName = itemName.toLowerCase();
  return nonVegKeywords.some((keyword) => lowerName.includes(keyword));
}

async function seedMenuPdf() {
  try {
    const mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/mess_system";
    console.log("Connecting to MongoDB...");
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");

    // Find admin user
    let adminUser = await User.findOne({ role: "admin" });
    if (!adminUser) {
      console.log("No admin user found. Creating a placeholder admin...");
      adminUser = await User.create({
        full_name: "System Admin",
        email: "admin@messos.com",
        role: "admin",
      });
    }
    console.log(`Using admin user: ${adminUser.full_name} (${adminUser._id})`);

    // Read PDF file
    const possiblePaths = [
      "C:\\Users\\jayag\\OneDrive\\Desktop\\menu_pdf.pdf",
      path.join(__dirname, "..", "..", "menu_pdf.pdf"),
      path.join(process.cwd(), "menu_pdf.pdf"),
    ];

    let pdfBuffer;
    let pdfPath;
    for (const tryPath of possiblePaths) {
      if (fs.existsSync(tryPath)) {
        console.log(`Reading PDF from: ${tryPath}`);
        pdfBuffer = fs.readFileSync(tryPath);
        pdfPath = tryPath;
        break;
      }
    }

    if (!pdfBuffer) {
      console.error("Could not find menu_pdf.pdf. Tried paths:", possiblePaths);
      process.exit(1);
    }

    console.log(`PDF file size: ${pdfBuffer.length} bytes`);

    // Calculate dates - use Monday of current week
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const startDate = new Date(today);
    startDate.setDate(today.getDate() - daysToSubtract);
    startDate.setHours(0, 0, 0, 0);

    const expiresAt = new Date(startDate);
    expiresAt.setDate(expiresAt.getDate() + 7);

    console.log(`\nDate calculation:`);
    console.log(`   Today: ${today.toDateString()}`);
    console.log(`   Week Start (Monday): ${startDate.toDateString()}`);
    console.log(`   Expires: ${expiresAt.toDateString()}`);

    // Delete existing PDFs and meals
    const deletedPdfs = await MenuPdf.deleteMany({});
    console.log(`\nDeleted ${deletedPdfs.deletedCount} existing PDFs`);

    const deletedMeals = await Meal.deleteMany({});
    console.log(`Deleted ${deletedMeals.deletedCount} existing meals`);

    // Create new PDF entry
    const menuPdf = await MenuPdf.create({
      filename: `menu-${Date.now()}.pdf`,
      original_name: "menu_pdf.pdf",
      data: pdfBuffer,
      content_type: "application/pdf",
      uploaded_by: adminUser._id,
      start_date: startDate,
      expires_at: expiresAt,
    });

    console.log(`\n✅ Menu PDF saved to database!`);

    // Parse PDF and create meals
    if (PDFParse) {
      console.log(`\nParsing PDF to create meal entries...`);
      const parser = new PDFParse({ data: pdfBuffer });
      const pdfData = await parser.getText();
      const parsedDays = parseMenuText(pdfData.text);

      console.log(`Found ${parsedDays.length} days in PDF`);

      const dayOrder = [
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY",
      ];
      let created = 0;
      let skipped = 0;

      for (const dayMenu of parsedDays) {
        const dayIndex = dayOrder.indexOf(dayMenu.day);
        if (dayIndex === -1) continue;

        // Calculate date for this day
        const mealDate = new Date(startDate);
        mealDate.setDate(startDate.getDate() + dayIndex);

        console.log(`\n   ${dayMenu.day} (${mealDate.toDateString()}):`);

        for (const meal of dayMenu.meals) {
          try {
            await Meal.create({
              meal_date: mealDate,
              day_of_week: dayMenu.day,
              type: meal.type,
              status: "PLANNED",
              items: meal.items.map((item) => ({
                name: item.name,
                is_veg: item.is_veg,
                is_available: true,
              })),
              source: "pdf_upload",
              uploaded_by: adminUser._id,
            });
            console.log(
              `      ✓ ${meal.type}: ${meal.items.map((i) => i.name).join(", ")}`,
            );
            created++;
          } catch (error) {
            if (error.code === 11000) {
              skipped++;
            } else {
              console.error(
                `      ✗ Error creating ${meal.type}:`,
                error.message,
              );
            }
          }
        }
      }

      console.log(
        `\n✅ Created ${created} meals, skipped ${skipped} duplicates`,
      );
      await parser.destroy();
    } else {
      console.log(
        "\n⚠️  pdf-parse PDFParse not available. Only PDF file was saved.",
      );
      console.log(
        "   To create meal entries, upload the PDF through the admin portal.",
      );
    }

    console.log(`\n📋 Summary:`);
    console.log(`   - PDF ID: ${menuPdf._id}`);
    console.log(`   - Start Date: ${startDate.toDateString()}`);
    console.log(`   - Valid Until: ${expiresAt.toDateString()}`);

    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

seedMenuPdf();
