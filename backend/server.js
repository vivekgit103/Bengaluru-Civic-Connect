require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startSlaCronJob } = require('./jobs/slaEscalationJob');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is required in environment variables');
    }

    await connectDB();
    startSlaCronJob();

    app.listen(PORT, () => {
      console.log(`Bengaluru Civic Connect API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();

