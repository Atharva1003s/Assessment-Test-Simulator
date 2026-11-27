const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, ''),
  dbPath: process.env.DB_PATH
    ? path.resolve(__dirname, '../..', process.env.DB_PATH)
    : path.resolve(__dirname, '../../data/talentassess.sqlite'),
  jwtSecret: process.env.JWT_SECRET || '',
  recruiterAccessCode: process.env.RECRUITER_ACCESS_CODE || '',
  allowDemoSession:
    process.env.ALLOW_DEMO_SESSION !== undefined
      ? process.env.ALLOW_DEMO_SESSION === 'true'
      : (process.env.NODE_ENV || 'development') !== 'production',
  automationEdgeApiKey: process.env.AUTOMATIONEDGE_API_KEY || '',
  automationEdgeWebhookUrl: process.env.AUTOMATIONEDGE_WEBHOOK_URL || '',
  automationEdgeWebhookSecret: process.env.AUTOMATIONEDGE_WEBHOOK_SECRET || '',
};

module.exports = env;
