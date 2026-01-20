const mongoose = require("mongoose");
require("dotenv").config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const Meal = mongoose.model(
    "Meal",
    new mongoose.Schema({
      meal_date: Date,
      day_of_week: String,
      type: String,
      items: Array,
    }),
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  console.log("Today's date:", today.toDateString());
  console.log(
    "Looking for meals between:",
    today.toISOString(),
    "and",
    tomorrow.toISOString(),
  );

  const meals = await Meal.find({
    meal_date: { $gte: today, $lt: tomorrow },
  });

  console.log("\nToday's meals found:", meals.length);
  meals.forEach((m) => {
    console.log(
      " -",
      m.day_of_week,
      m.type,
      ":",
      m.items.map((i) => i.name).join(", "),
    );
  });

  // Also show all meals in DB
  const allMeals = await Meal.find({});
  console.log("\n\nAll meals in DB:", allMeals.length);
  allMeals.forEach((m) => {
    console.log(" -", m.meal_date.toDateString(), m.day_of_week, m.type);
  });

  await mongoose.disconnect();
});
