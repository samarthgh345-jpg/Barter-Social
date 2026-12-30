process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-automated-tests-only';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const createApp = require('../app');
const User = require('../models/User');

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Barter Social — Full-Stack API Integration Tests', () => {
  let aliceToken;
  let aliceId;
  let bobToken;
  let bobId;
  let charlieToken;
  let adminToken;

  let laptopListingId;
  let phoneListingId;
  let barterRequestId;
  let tradeId;
  let conversationId;

  test('1. Health check endpoint reports database connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  test('2. Users can register and login; public signup cannot escalate to admin', async () => {
    const aliceRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Trader',
      email: 'alice@example.com',
      password: 'Password123!',
      location: 'Austin',
      role: 'admin', // Attempt privilege escalation — must be ignored
    });
    expect(aliceRes.status).toBe(201);
    expect(aliceRes.body.user.role).toBe('user');
    aliceToken = aliceRes.body.token;
    aliceId = aliceRes.body.user._id;

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    expect(dupRes.status).toBe(409);

    const bobRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Builder',
      email: 'bob@example.com',
      password: 'Password123!',
      location: 'Denver',
    });
    expect(bobRes.status).toBe(201);
    bobToken = bobRes.body.token;
    bobId = bobRes.body.user._id;

    const charlieRes = await request(app).post('/api/auth/register').send({
      name: 'Charlie Outsider',
      email: 'charlie@example.com',
      password: 'Password123!',
    });
    expect(charlieRes.status).toBe(201);
    charlieToken = charlieRes.body.token;

    // Wrong password rejected
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds
    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    // Protected route rejects unauthenticated access
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);
  });

  test('3. Create listings, discover/search them, and enforce ownership', async () => {
    const laptopRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'MacBook Air M1 Laptop',
        description: 'Clean 2020 MacBook Air with 8GB RAM and charger included.',
        type: 'product',
        category: 'Electronics',
        condition: 'good',
        offering: 'MacBook Air M1 laptop with charger',
        wantedExchange: 'Unlocked smartphone in good condition',
        location: 'Austin',
      });
    expect(laptopRes.status).toBe(201);
    laptopListingId = laptopRes.body.listing._id;

    const phoneRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        title: 'Pixel 8 Pro Smartphone',
        description: 'Unlocked Pixel 8 Pro, barely used with original box.',
        type: 'product',
        category: 'Electronics',
        condition: 'like_new',
        offering: 'Pixel 8 Pro 256GB unlocked',
        wantedExchange: 'Lightweight laptop for programming',
        location: 'Denver',
      });
    expect(phoneRes.status).toBe(201);
    phoneListingId = phoneRes.body.listing._id;

    // Public search discovery
    const searchRes = await request(app).get('/api/listings?q=Pixel&category=Electronics');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.listings.length).toBe(1);
    expect(searchRes.body.listings[0]._id).toBe(phoneListingId);

    // Ownership enforcement: Bob cannot edit or delete Alice's listing
    const unauthorizedEdit = await request(app)
      .put(`/api/listings/${laptopListingId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Hacked Title' });
    expect(unauthorizedEdit.status).toBe(403);

    const unauthorizedDelete = await request(app)
      .delete(`/api/listings/${laptopListingId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(unauthorizedDelete.status).toBe(403);

    // Favourites toggle
    const favAdd = await request(app)
      .post(`/api/favourites/${phoneListingId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(favAdd.status).toBe(201);
    expect(favAdd.body.isFavourited).toBe(true);

    const favList = await request(app)
      .get('/api/favourites')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(favList.status).toBe(200);
    expect(favList.body.favourites.length).toBe(1);
  });

  test('4. Barter request lifecycle & duplicate/authorization guards', async () => {
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        requestedListingId: phoneListingId,
        offeredListingId: laptopListingId,
        message: 'Would you trade your Pixel 8 Pro for my MacBook Air?',
      });
    expect(reqRes.status).toBe(201);
    expect(reqRes.body.request.status).toBe('pending');
    barterRequestId = reqRes.body.request._id;

    // Duplicate active request blocked
    const dupReq = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        requestedListingId: phoneListingId,
        offeredListingId: laptopListingId,
      });
    expect(dupReq.status).toBe(409);

    // Sender cannot accept their own outgoing request
    const senderAccept = await request(app)
      .patch(`/api/requests/${barterRequestId}/status`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'accepted' });
    expect(senderAccept.status).toBe(403);

    // Outsider cannot read request
    const outsiderRead = await request(app)
      .get(`/api/requests/${barterRequestId}`)
      .set('Authorization', `Bearer ${charlieToken}`);
    expect(outsiderRead.status).toBe(403);

    // Bob accepts the request -> Trade and Conversation created automatically
    const acceptRes = await request(app)
      .patch(`/api/requests/${barterRequestId}/status`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ status: 'accepted' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.request.status).toBe('accepted');
    expect(acceptRes.body.trade).toBeTruthy();
    expect(acceptRes.body.conversationId).toBeTruthy();

    tradeId = acceptRes.body.trade._id;
    conversationId = acceptRes.body.conversationId;

    // Both listings should now be reserved
    const checkLaptop = await request(app).get(`/api/listings/${laptopListingId}`);
    expect(checkLaptop.body.listing.status).toBe('reserved');
  });

  test('5. Participants can chat and receive notifications; outsiders are blocked', async () => {
    const sendAlice = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ text: 'Hi Bob! When can we coordinate the swap?' });
    expect(sendAlice.status).toBe(201);

    const sendBob = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ text: 'Saturday afternoon works great for me!' });
    expect(sendBob.status).toBe(201);

    const outsiderRead = await request(app)
      .get(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${charlieToken}`);
    expect(outsiderRead.status).toBe(403);

    const outsiderSend = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({ text: 'Intruder message' });
    expect(outsiderSend.status).toBe(403);

    const history = await request(app)
      .get(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(history.status).toBe(200);
    expect(history.body.messages.length).toBe(2);

    const bobNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobNotifs.status).toBe(200);
    expect(bobNotifs.body.notifications.length).toBeGreaterThanOrEqual(2);
  });

  test('6. Trade requires dual confirmation before completing; reviews work only after', async () => {
    // Review before completion must fail
    const earlyReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tradeId, rating: 5, comment: 'Too early' });
    expect(earlyReview.status).toBe(400);

    // Alice confirms first — trade MUST remain in_progress
    const confirmAlice = await request(app)
      .post(`/api/trades/${tradeId}/confirm-complete`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(confirmAlice.status).toBe(200);
    expect(confirmAlice.body.trade.status).toBe('in_progress');
    expect(confirmAlice.body.trade.confirmations.initiatorConfirmed).toBe(true);
    expect(confirmAlice.body.trade.confirmations.responderConfirmed).toBe(false);

    // Bob confirms second — trade NOW becomes completed
    const confirmBob = await request(app)
      .post(`/api/trades/${tradeId}/confirm-complete`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(confirmBob.status).toBe(200);
    expect(confirmBob.body.trade.status).toBe('completed');
    expect(confirmBob.body.trade.completedAt).toBeTruthy();

    // Listings marked traded
    const laptopAfter = await request(app).get(`/api/listings/${laptopListingId}`);
    expect(laptopAfter.body.listing.status).toBe('traded');

    // Both users can review each other after completion
    const revAlice = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tradeId, rating: 5, comment: 'Smooth swap, great communication!' });
    expect(revAlice.status).toBe(201);

    const dupRev = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tradeId, rating: 4, comment: 'Duplicate' });
    expect(dupRev.status).toBe(409);

    const revBob = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tradeId, rating: 4, comment: 'Laptop matched description perfectly.' });
    expect(revBob.status).toBe(201);

    const bobProfile = await request(app).get(`/api/users/${bobId}`);
    expect(bobProfile.body.user.ratingAverage).toBe(5);
    expect(bobProfile.body.user.ratingCount).toBe(1);
    expect(bobProfile.body.user.completedTradesCount).toBe(1);

    const aliceProfile = await request(app).get(`/api/users/${aliceId}`);
    expect(aliceProfile.body.user.ratingAverage).toBe(4);
    expect(aliceProfile.body.user.completedTradesCount).toBe(1);
  });

  test('7. Admin authorization, real stats, and moderation actions', async () => {
    // Normal user denied access to admin dashboard
    const userAttempt = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(userAttempt.status).toBe(403);

    // Bootstrap an admin account directly in DB (mirrors scripts/createAdmin.js)
    await User.create({
      name: 'Site Admin',
      email: 'admin@bartersocial.test',
      password: 'StrongAdminPassword123!',
      role: 'admin',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@bartersocial.test',
      password: 'StrongAdminPassword123!',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.token;

    // Admin fetches real DB-backed stats
    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.stats.totalUsers).toBe(4);
    expect(statsRes.body.stats.completedTrades).toBe(1);
    expect(statsRes.body.stats.totalReviews).toBe(2);

    // Admin suspends Charlie -> Charlie can no longer access protected routes or log in
    const usersList = await request(app)
      .get('/api/admin/users?q=charlie')
      .set('Authorization', `Bearer ${adminToken}`);
    const charlieId = usersList.body.users[0]._id;

    const suspendRes = await request(app)
      .patch(`/api/admin/users/${charlieId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isSuspended: true, suspensionReason: 'Test suspension' });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.user.isSuspended).toBe(true);

    const charlieBlocked = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${charlieToken}`);
    expect(charlieBlocked.status).toBe(403);

    const charlieLogin = await request(app).post('/api/auth/login').send({
      email: 'charlie@example.com',
      password: 'Password123!',
    });
    expect(charlieLogin.status).toBe(403);

    // Admin reactivates Charlie
    const reactivateRes = await request(app)
      .patch(`/api/admin/users/${charlieId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isSuspended: false });
    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.user.isSuspended).toBe(false);
  });
});
