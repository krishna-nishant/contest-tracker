require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cron = require('node-cron');
const axios = require('axios');
const path = require('path');
const contestRoutes = require("./routes/contestRoutes");
const fetchSolutions = require("./utils/youtubeScraper");
const fetchContests = require("./utils/fetchContests");
const fs = require("fs");
const connectDB = require("./config/db");
const contestCache = require("./utils/contestCache");
const app = express();
app.use(cors());

const dbReady = () => mongoose.connection.readyState === 1;

app.use(express.static(path.join(__dirname, 'public')));

// Function to fetch contests and store them in the database
const fetchAndStoreContests = async () => {
  try {
    console.log("🔄 Auto-fetching contests...");
    const Contest = require("./models/Contest");
    const contests = await fetchContests();
    contestCache.set(contests);
    if (!dbReady()) {
      console.log(`⚠️ Database unavailable, kept ${contests.length} contests in memory only`);
      return;
    }
    for (let contest of contests) {
      await Contest.findOneAndUpdate(
        { title: contest.title, platform: contest.platform },
        { $set: contest },
        { upsert: true, new: true }
      );
    }
    console.log(`✅ Successfully stored ${contests.length} contests in database`);
  } catch (error) {
    console.error("❌ Error auto-fetching contests:", error.message);
  }
};

// YouTube solution matching needs the database
const runFetchSolutions = async () => {
  if (!dbReady()) return console.log("⚠️ Skipping solution fetch, database unavailable");
  try {
    await fetchSolutions();
  } catch (error) {
    console.error("❌ Error fetching solutions:", error.message);
  }
};

/**
 * Daily job to fetch contests and solutions
 */
const setupCronJobs = () => {
  // Schedule a job to run at 10 PM (22:00) every day
  // Cron format: minute hour day-of-month month day-of-week
  console.log('📅 Setting up daily cron job to run at 10 PM');

  cron.schedule('0 22 * * *', () => {
    console.log("⏰ Running scheduled 10 PM data fetch via cron");
    fetchAndStoreContests();
    runFetchSolutions();
  });

  // Add another job to run every 6 hours to ensure data is fresh
  cron.schedule('0 */6 * * *', () => {
    console.log("🔄 Running 6-hourly data refresh via cron");
    fetchAndStoreContests();
  });

  // Anti-sleep job: ping the server every 14 minutes to prevent Render from putting it to sleep
  cron.schedule('*/14 * * * *', async () => {
    try {
      const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
      console.log(`🔔 Pinging health endpoint to prevent sleep: ${serverUrl}/api/health`);
      const response = await axios.get(`${serverUrl}/api/health`);
      console.log(`✅ Health check response: ${response.status}`);
    } catch (error) {
      console.error('❌ Failed to ping health endpoint:', error.message);
    }
  });
};

/**
 * Check if we need to fetch data on startup
 */
const initialDataFetch = async () => {
  try {
    const Contest = require("./models/Contest");
    const count = await Contest.countDocuments();

    if (count === 0) {
      console.log("🆕 No contests in database, fetching initial data...");
      await fetchAndStoreContests();
      await runFetchSolutions();
    } else {
      console.log(`📊 Database already contains ${count} contests, skipping initial fetch`);
    }
  } catch (error) {
    console.error("❌ Error checking database:", error.message);
  }
};

/**
 * Configure and start the server
 */
const startServer = () => {
  // Set up middleware
  app.use(express.json());

  // Add a health check endpoint for monitoring services like UptimeRobot
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Server is running', database: dbReady() ? 'connected' : 'disconnected' });
  });

  // Routes
  app.use("/api/contests", contestRoutes);

  // Catch-all route to handle SPA routing
  const indexHtml = path.join(__dirname, 'public', 'index.html');
  app.get('*', (req, res) => {
    if (fs.existsSync(indexHtml)) return res.sendFile(indexHtml);
    res.status(404).json({ error: 'Not found' });
  });

  // Start listening
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);

    // Set up cron jobs after server starts to ensure the health endpoint is available
    setupCronJobs();

    // Warm the in-memory cache so contests are served even if MongoDB is down
    contestCache.refresh().catch((error) => console.error("❌ Error warming contest cache:", error.message));

    // Connect to MongoDB (retries in the background), then check for initial data
    connectDB(initialDataFetch);
  });
};

// Start the server
startServer();
