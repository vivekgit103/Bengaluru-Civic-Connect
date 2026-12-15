process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-civic-connect';

// Keep auth tests deterministic even if the shell has real OAuth or email credentials.
for (const key of ['GOOGLE_CLIENT_ID', 'BREVO_API_KEY', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS']) {
  delete process.env[key];
}

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const { runSlaEscalationCheck } = require('../jobs/slaEscalationJob');

let mongoServer;
let citizenToken;
let citizen2Token;
let roadsOfficialToken;
let wasteOfficialToken;
let adminToken;
let roadsOfficialId;
let createdComplaintId;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Complaint.init(); // Ensure 2dsphere index is built before geo queries
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

test('1. Auth: register citizens, seed admin/officials, login & role guards', async () => {
  // Register Citizen 1 (even if client sends role: 'admin', server must force 'citizen')
  const reg1 = await request(app).post('/api/auth/register').send({
    name: 'Test Citizen One',
    email: 'citizen1@test.in',
    password: 'Password@123',
    phone: '9876543210',
    role: 'admin',
    department: 'Roads & Infrastructure',
  });
  assert.equal(reg1.status, 201);
  assert.equal(reg1.body.user.role, 'citizen');
  assert.equal(reg1.body.user.department, null);
  citizenToken = reg1.body.token;

  // Register Citizen 2
  const reg2 = await request(app).post('/api/auth/register').send({
    name: 'Test Citizen Two',
    email: 'citizen2@test.in',
    password: 'Password@123',
  });
  assert.equal(reg2.status, 201);
  citizen2Token = reg2.body.token;

  // Create Admin and Officials directly for test
  await User.create({
    name: 'Test Admin',
    email: 'admin@test.in',
    password: 'Password@123',
    role: 'admin',
  });

  const roadsOfficial = await User.create({
    name: 'Roads Official',
    email: 'roads@test.in',
    password: 'Password@123',
    role: 'official',
    department: 'Roads & Infrastructure',
  });
  roadsOfficialId = String(roadsOfficial._id);

  await User.create({
    name: 'Waste Official',
    email: 'waste@test.in',
    password: 'Password@123',
    role: 'official',
    department: 'Solid Waste Management',
  });

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.in',
    password: 'Password@123',
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.body.token;

  const roadsLogin = await request(app).post('/api/auth/login').send({
    email: 'roads@test.in',
    password: 'Password@123',
  });
  assert.equal(roadsLogin.status, 200);
  roadsOfficialToken = roadsLogin.body.token;

  const wasteLogin = await request(app).post('/api/auth/login').send({
    email: 'waste@test.in',
    password: 'Password@123',
  });
  assert.equal(wasteLogin.status, 200);
  wasteOfficialToken = wasteLogin.body.token;

  // Login error must be generic whether email does not exist or password is wrong
  const unknownEmailLogin = await request(app).post('/api/auth/login').send({
    email: 'nobody@test.in',
    password: 'Password@123',
  });
  assert.equal(unknownEmailLogin.status, 401);
  assert.equal(unknownEmailLogin.body.message, 'Invalid email or password');

  const wrongPasswordLogin = await request(app).post('/api/auth/login').send({
    email: 'citizen1@test.in',
    password: 'WrongPassword!',
  });
  assert.equal(wrongPasswordLogin.status, 401);
  assert.equal(wrongPasswordLogin.body.message, 'Invalid email or password');

  // Protected route without token -> 401
  const noAuth = await request(app).get('/api/complaints');
  assert.equal(noAuth.status, 401);

  // Admin routes accessed by citizen or official -> 403
  for (const token of [citizenToken, roadsOfficialToken]) {
    const statsDeny = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(statsDeny.status, 403);

    const overdueDeny = await request(app)
      .get('/api/admin/overdue')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(overdueDeny.status, 403);

    const usersDeny = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(usersDeny.status, 403);

    const createUserDeny = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Rogue Admin',
        email: 'rogue@test.in',
        password: 'Password@123',
        role: 'admin',
      });
    assert.equal(createUserDeny.status, 403);
  }
});

test('2. Auto-routing, 50m duplicate detection, support & forceCreate', async () => {
  // Create a Pothole complaint in Koramangala
  const createRes = await request(app)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({
      title: 'Huge pothole on 80 Feet Road',
      description: 'Deep pothole causing traffic slowdown near junction.',
      category: 'Pothole',
      lat: 12.9352,
      lng: 77.6245,
      address: '80 Feet Road, Koramangala',
      area: 'Koramangala',
    });

  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.complaint.department, 'Roads & Infrastructure');
  assert.equal(createRes.body.complaint.status, 'Pending');
  createdComplaintId = createRes.body.complaint._id;

  // Duplicate check within ~20 meters (same category)
  const dupCheck = await request(app)
    .post('/api/complaints/check-duplicate')
    .set('Authorization', `Bearer ${citizen2Token}`)
    .send({
      category: 'Pothole',
      lat: 12.9353,
      lng: 77.6246,
    });
  assert.equal(dupCheck.status, 200);
  assert.equal(dupCheck.body.duplicateFound, true);
  assert.equal(dupCheck.body.existingComplaints.length, 1);

  // Submitting without forceCreate triggers 409 duplicate warning
  const dupSubmit = await request(app)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${citizen2Token}`)
    .send({
      title: 'Another pothole report same spot',
      description: 'Same deep pothole near Sony World signal.',
      category: 'Pothole',
      lat: 12.9353,
      lng: 77.6246,
      address: '80 Feet Road, Koramangala',
      area: 'Koramangala',
    });
  assert.equal(dupSubmit.status, 409);
  assert.equal(dupSubmit.body.duplicateFound, true);

  // Citizen 2 supports the existing complaint instead
  const supportRes = await request(app)
    .post(`/api/complaints/${createdComplaintId}/support`)
    .set('Authorization', `Bearer ${citizen2Token}`);
  assert.equal(supportRes.status, 200);
  assert.equal(supportRes.body.supportCount, 1);

  // Duplicate support blocked
  const doubleSupport = await request(app)
    .post(`/api/complaints/${createdComplaintId}/support`)
    .set('Authorization', `Bearer ${citizen2Token}`);
  assert.equal(doubleSupport.status, 400);

  // Submit anyway with forceCreate=true succeeds
  const forcedRes = await request(app)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${citizen2Token}`)
    .send({
      title: 'Second distinct pothole nearby',
      description: 'Separate crater 15m away on opposite lane.',
      category: 'Pothole',
      lat: 12.9353,
      lng: 77.6246,
      address: '80 Feet Road, Koramangala',
      area: 'Koramangala',
      forceCreate: true,
    });
  assert.equal(forcedRes.status, 201);
});

test('3. Department scoping, status updates, resolution & single feedback', async () => {
  // Waste official cannot see Roads complaints in department queue
  const wasteQueue = await request(app)
    .get('/api/complaints')
    .set('Authorization', `Bearer ${wasteOfficialToken}`);
  assert.equal(wasteQueue.status, 200);
  assert.equal(wasteQueue.body.complaints.length, 0);

  // Waste official cannot update Roads complaint status -> 403
  const forbiddenUpdate = await request(app)
    .patch(`/api/complaints/${createdComplaintId}/status`)
    .set('Authorization', `Bearer ${wasteOfficialToken}`)
    .send({ status: 'In Progress', remark: 'Trying wrong dept' });
  assert.equal(forbiddenUpdate.status, 403);

  // Roads official sees complaint in queue and updates to In Progress
  const roadsQueue = await request(app)
    .get('/api/complaints')
    .set('Authorization', `Bearer ${roadsOfficialToken}`);
  assert.equal(roadsQueue.status, 200);
  assert.equal(roadsQueue.body.complaints.length, 2);

  const inProgressRes = await request(app)
    .patch(`/api/complaints/${createdComplaintId}/status`)
    .set('Authorization', `Bearer ${roadsOfficialToken}`)
    .send({ status: 'In Progress', remark: 'Crew dispatched with cold mix' });
  assert.equal(inProgressRes.status, 200);
  assert.equal(inProgressRes.body.complaint.status, 'In Progress');

  // Feedback before Resolved -> 400
  const earlyFeedback = await request(app)
    .post(`/api/complaints/${createdComplaintId}/feedback`)
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ rating: 5, comment: 'Too early' });
  assert.equal(earlyFeedback.status, 400);

  // Resolve complaint
  const resolveRes = await request(app)
    .patch(`/api/complaints/${createdComplaintId}/status`)
    .set('Authorization', `Bearer ${roadsOfficialToken}`)
    .send({ status: 'Resolved', remark: 'Road patched and leveled' });
  assert.equal(resolveRes.status, 200);
  assert.equal(resolveRes.body.complaint.status, 'Resolved');
  assert.equal(resolveRes.body.complaint.statusHistory.length, 3);

  // Non-creator cannot submit feedback -> 403
  const wrongUserFeedback = await request(app)
    .post(`/api/complaints/${createdComplaintId}/feedback`)
    .set('Authorization', `Bearer ${citizen2Token}`)
    .send({ rating: 4, comment: 'Not creator' });
  assert.equal(wrongUserFeedback.status, 403);

  // Creator submits feedback -> 201
  const feedbackRes = await request(app)
    .post(`/api/complaints/${createdComplaintId}/feedback`)
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ rating: 5, comment: 'Fixed quickly!' });
  assert.equal(feedbackRes.status, 201);
  assert.equal(feedbackRes.body.feedback.rating, 5);

  // Second feedback attempt -> 400
  const secondFeedback = await request(app)
    .post(`/api/complaints/${createdComplaintId}/feedback`)
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ rating: 3, comment: 'Duplicate feedback' });
  assert.equal(secondFeedback.status, 400);
});

test('4. SLA Escalation cron job, Admin assignment, Stats & Notifications', async () => {
  // Backdate a complaint SLA deadline to trigger escalation
  const overdueDoc = await Complaint.findOne({ status: 'Pending' });
  assert.ok(overdueDoc);
  overdueDoc.slaDeadline = new Date(Date.now() - 2 * 60 * 60 * 1000);
  await overdueDoc.save();

  const slaResult = await runSlaEscalationCheck();
  assert.equal(slaResult.escalatedCount, 1);

  // Admin overdue list includes it
  const overdueRes = await request(app)
    .get('/api/admin/overdue')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(overdueRes.status, 200);
  assert.equal(overdueRes.body.count, 1);

  // Admin assigns overdue complaint to Roads Official
  const assignRes = await request(app)
    .patch(`/api/admin/complaints/${overdueDoc._id}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      assignedTo: roadsOfficialId,
      remark: 'Prioritize escalated pothole',
    });
  assert.equal(assignRes.status, 200);
  assert.equal(String(assignRes.body.complaint.assignedTo._id), roadsOfficialId);

  // Admin stats & heatmap points
  const statsRes = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(statsRes.status, 200);
  assert.equal(statsRes.body.stats.total, 2);
  assert.equal(statsRes.body.stats.resolved, 1);
  assert.equal(statsRes.body.stats.overdue, 1);
  assert.equal(statsRes.body.heatmapPoints.length, 2);

  // Notifications for citizen and admin
  const citizenNotifs = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(citizenNotifs.status, 200);
  assert.ok(citizenNotifs.body.notifications.length >= 2);
  assert.ok(citizenNotifs.body.unreadCount >= 2);

  const markAll = await request(app)
    .patch('/api/notifications/read-all')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(markAll.status, 200);

  const afterRead = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(afterRead.body.unreadCount, 0);
});

test('5. Google citizen auth and email-code password reset', async () => {
  // Google config advertises the non-production demo fallback
  const configRes = await request(app).get('/api/auth/google/config');
  assert.equal(configRes.status, 200);
  assert.equal(configRes.body.success, true);
  assert.equal(configRes.body.enabled, false);
  assert.equal(configRes.body.demoMode, true);

  // First Google sign-in creates a citizen account
  const googleNew = await request(app).post('/api/auth/google/demo').send({
    name: 'Google Demo Citizen',
    email: 'google.demo@test.in',
  });
  assert.equal(googleNew.status, 200);
  assert.equal(googleNew.body.user.role, 'citizen');
  assert.equal(googleNew.body.user.email, 'google.demo@test.in');
  assert.ok(googleNew.body.token);
  assert.equal(googleNew.body.message, 'Account created with Google');

  // Signing in again reuses the linked account instead of duplicating it
  const googleAgain = await request(app).post('/api/auth/google/demo').send({
    name: 'Google Demo Citizen',
    email: 'google.demo@test.in',
  });
  assert.equal(googleAgain.status, 200);
  assert.equal(googleAgain.body.user._id, googleNew.body.user._id);
  assert.equal(googleAgain.body.message, 'Login successful');

  // Google sign-in must never elevate an existing admin/official account
  const googleAdmin = await request(app).post('/api/auth/google/demo').send({
    name: 'Admin Attempt',
    email: 'admin@test.in',
  });
  assert.equal(googleAdmin.status, 403);
  assert.equal(googleAdmin.body.success, false);

  // Forgot-password returns a 6-digit code when SMTP is not configured (test mode)
  const forgot = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'citizen1@test.in' });
  assert.equal(forgot.status, 200);
  assert.match(forgot.body.devCode, /^\d{6}$/);

  // Unknown emails use the same success shape and never expose a code
  const forgotUnknown = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'unknown@test.in' });
  assert.equal(forgotUnknown.status, 200);
  assert.equal(forgotUnknown.body.devCode, undefined);

  // A wrong code is rejected and counted against the attempt limit
  const wrongCode = forgot.body.devCode === '000000' ? '111111' : '000000';
  const wrongReset = await request(app).post('/api/auth/reset-password').send({
    email: 'citizen1@test.in',
    code: wrongCode,
    password: 'NewPassword@456',
  });
  assert.equal(wrongReset.status, 400);

  // The emailed code updates the password
  const reset = await request(app).post('/api/auth/reset-password').send({
    email: 'citizen1@test.in',
    code: forgot.body.devCode,
    password: 'NewPassword@456',
  });
  assert.equal(reset.status, 200);

  // Codes are single-use
  const reuse = await request(app).post('/api/auth/reset-password').send({
    email: 'citizen1@test.in',
    code: forgot.body.devCode,
    password: 'AnotherPassword@789',
  });
  assert.equal(reuse.status, 400);

  // Old password no longer works; the new one does
  const oldPassword = await request(app).post('/api/auth/login').send({
    email: 'citizen1@test.in',
    password: 'Password@123',
  });
  assert.equal(oldPassword.status, 401);

  const newPassword = await request(app).post('/api/auth/login').send({
    email: 'citizen1@test.in',
    password: 'NewPassword@456',
  });
  assert.equal(newPassword.status, 200);
  assert.ok(newPassword.body.token);
});

test('6. Password reset delivers through Brevo with SMTP unconfigured', async (t) => {
  const previousFrom = process.env.EMAIL_FROM;
  process.env.BREVO_API_KEY = 'test-brevo-key';
  process.env.EMAIL_FROM = 'Civic Connect <sender@example.test>';
  t.after(() => {
    delete process.env.BREVO_API_KEY;
    if (previousFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = previousFrom;
  });

  const send = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  const response = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'citizen1@test.in' });

  assert.equal(response.status, 200);
  assert.equal(response.body.devCode, undefined);
  assert.equal(send.mock.callCount(), 1);
  const [url, options] = send.mock.calls[0].arguments;
  assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
  const message = JSON.parse(options.body);
  assert.deepEqual(message.sender, { name: 'Civic Connect', email: 'sender@example.test' });
  assert.deepEqual(message.to, [{ email: 'citizen1@test.in' }]);
  assert.match(message.textContent, /reset code is: \d{6}/);
});

