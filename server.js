const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Built-in sample dataset (used if no custom CSV rows are sent)
const sampleRows = [
  { Category: 'Electronics', Price: 420, Units: 120, Discount: 10, Season: 'Festive' },
  { Category: 'Electronics', Price: 380, Units: 150, Discount: 15, Season: 'Winter' },
  { Category: 'Electronics', Price: 450, Units: 95, Discount: 5, Season: 'Summer' },
  { Category: 'Fashion', Price: 65, Units: 410, Discount: 20, Season: 'Festive' },
  { Category: 'Fashion', Price: 55, Units: 320, Discount: 12, Season: 'Monsoon' },
  { Category: 'Fashion', Price: 70, Units: 280, Discount: 10, Season: 'Summer' },
  { Category: 'Home & Kitchen', Price: 110, Units: 210, Discount: 8, Season: 'Festive' },
  { Category: 'Home & Kitchen', Price: 95, Units: 185, Discount: 10, Season: 'Winter' },
  { Category: 'Home & Kitchen', Price: 105, Units: 160, Discount: 6, Season: 'Monsoon' },
  { Category: 'Beauty & Care', Price: 38, Units: 520, Discount: 15, Season: 'Summer' },
  { Category: 'Beauty & Care', Price: 42, Units: 480, Discount: 12, Season: 'Festive' },
  { Category: 'Beauty & Care', Price: 35, Units: 430, Discount: 8, Season: 'Winter' }
];

function computeAnalytics(rows, promoFactor = 1.0) {
  const map = {};
  const seasonMap = {};

  rows.forEach((row) => {
    const category = row.Category || row.category || 'Other';
    const price = Number(row.Price ?? row.price ?? 50);
    const units = Number(row.Units ?? row.units ?? row.Sales_Units ?? 100);
    const discount = Number(row.Discount ?? row.discount ?? 0);
    const season = row.Season || row.season || 'Regular';

    if (!map[category]) {
      map[category] = { category, actualSales: 0, totalUnits: 0, discountSum: 0, count: 0 };
    }

    const revenue = price * units * (1 - discount / 100);
    map[category].actualSales += revenue;
    map[category].totalUnits += units;
    map[category].discountSum += discount;
    map[category].count += 1;

    seasonMap[season] = (seasonMap[season] || 0) + (price * units);
  });

  const insights = Object.values(map)
    .map((item) => {
      const avgDiscount = item.discountSum / Math.max(1, item.count);
      const growthRate = (0.10 + (avgDiscount / 100) * 0.45) * promoFactor;
      const predictedSales = item.actualSales * (1 + growthRate);

      const recDiscount = Math.min(35, Math.max(5, Math.round((avgDiscount + 4) * promoFactor)));
      const priority = recDiscount >= 18 ? 'High' : recDiscount >= 12 ? 'Medium' : 'Low';
      const strategy =
        recDiscount >= 18
          ? 'Run flash bundle promo to accelerate unit velocity'
          : recDiscount >= 12
          ? 'Targeted weekend coupon to boost conversion'
          : 'Maintain light discount to preserve healthy margin';
      const estLift = Math.round(recDiscount * 1.35);

      return {
        category: item.category,
        actualSales: Math.round(item.actualSales),
        predictedSales: Math.round(predictedSales),
        growthPct: (growthRate * 100).toFixed(1),
        avgDiscount: avgDiscount.toFixed(1),
        recDiscount,
        estLift,
        priority,
        strategy
      };
    })
    .sort((a, b) => b.predictedSales - a.predictedSales);

  const totalPredictedSales = insights.reduce((sum, c) => sum + c.predictedSales, 0);

  return {
    totalPredictedSales,
    insights,
    seasonShare: seasonMap
  };
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'EcomPredict Backend API' });
});

// Get built-in sample dataset
app.get('/api/sample-data', (req, res) => {
  res.json({ rows: sampleRows });
});

// Analyze rows & return predicted sales + discount recommendations + EDA aggregations
app.post('/api/predict', (req, res) => {
  const { rows, promoFactor = 1.0 } = req.body;
  const dataset = Array.isArray(rows) && rows.length > 0 ? rows : sampleRows;
  const factor = Number(promoFactor) || 1.0;

  const result = computeAnalytics(dataset, factor);
  res.json({
    ...result,
    rowCount: dataset.length,
    rows: dataset
  });
});

// Simple demo login endpoint
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  res.json({
    success: true,
    user: { email }
  });
});

app.listen(PORT, () => {
  console.log(`EcomPredict backend running at http://localhost:${PORT}`);
});
