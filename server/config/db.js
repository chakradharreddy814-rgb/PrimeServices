const mongoose = require('mongoose');

// Do not queue queries for 10 seconds when the database is down.
// Queries fail at once and the API can return a clear message.
mongoose.set('bufferCommands', false);

const RETRY_MS = 15000;

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 8000
        });
        console.log('MongoDB connected');
    } catch (err) {
        console.error('MongoDB connection failed:', err.message);
        console.error('The API stays online and retries every 15 seconds.');
        console.error('Fix: add this computer\'s public IP in MongoDB Atlas > Network Access.');
        setTimeout(connectDB, RETRY_MS);
    }
};

module.exports = connectDB;
