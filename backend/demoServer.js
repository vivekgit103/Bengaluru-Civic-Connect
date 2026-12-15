require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./app');
const connectDB = require('./config/db');
const Complaint = require('./models/Complaint');
const { seedDatabase } = require('./seed/seedData');
const { startSlaCronJob } = require('./jobs/slaEscalationJob');

const PORT = process.env.PORT || 5000;

/**
 * Starts an in-memory MongoDB instance, seeds demo data, and launches the API server.
 * Useful for instant local demos when MongoDB is not installed locally.
 */
const startDemoServer = async () => {
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'bengaluru-civic-connect-local-demo-secret-key';

  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);
  await Complaint.init();
  await seedDatabase({
    closeConnection: false,
    includeSamples: process.env.SEED_SAMPLE_COMPLAINTS === 'true',
  });

  startSlaCronJob();

  const server = app.listen(PORT, () => {
    console.log(
      `Bengaluru Civic Connect Demo API running on http://localhost:${PORT}`
    );
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startDemoServer().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});

