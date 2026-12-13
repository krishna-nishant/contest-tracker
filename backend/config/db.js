const mongoose = require("mongoose");

// Fail fast instead of buffering queries while disconnected
mongoose.set("bufferCommands", false);

let retryDelay = 15000;
const MAX_RETRY_DELAY = 5 * 60 * 1000;

/**
 * Connect to MongoDB without killing the process on failure.
 * Keeps retrying in the background so the API stays up (serving contests
 * from memory) until the database is reachable again.
 */
const connectDB = async (onConnected) => {
    if (!process.env.MONGO_URI) {
        console.error("❌ MONGO_URI is not set, running without a database");
        return;
    }
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        retryDelay = 15000;
        if (onConnected) onConnected();
    } catch (error) {
        console.error(`❌ MongoDB connection failed: ${error.message}. Retrying in ${retryDelay / 1000}s`);
        setTimeout(() => connectDB(onConnected), retryDelay);
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY);
    }
};

module.exports = connectDB;
