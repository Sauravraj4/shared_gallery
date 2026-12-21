const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();
const multer = require('multer');
const multerS3 = require('multer-s3');
const { S3Client, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const cors = require('cors');

const User = require('./models/User');
const Connection = require('./models/Connection');
const Photo = require('./models/Photo');

const BUCKET_NAME = 'my-project-gallary';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';

const s3 = new S3Client({
  region: 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const upload = multer({
  storage: multerS3({
    s3: s3,
    bucket: BUCKET_NAME,
    metadata: function (req, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req, file, cb) {
      cb(null, Date.now().toString() + '-' + file.originalname);
    },
  }),
});

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err.message));

// Legacy model kept for existing App.jsx compatibility
const DataSchema = new mongoose.Schema({ message: String }, { strict: false });
const DataModel = mongoose.models.Data || mongoose.model('Data', DataSchema);

// Password hashing & JWT helpers using built-in crypto
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
  return decoded;
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = verifyToken(token);
    if (!decoded) return res.status(401).json({ error: 'Invalid or expired token' });
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function toProxyUrl(req, keyOrUrl) {
  if (!keyOrUrl) return '';
  if (keyOrUrl.includes('.amazonaws.com/')) {
    const keyPart = keyOrUrl.split('.amazonaws.com/')[1];
    return `${req.protocol}://${req.get('host')}/image/${keyPart}`;
  }
  return `${req.protocol}://${req.get('host')}/image/${encodeURIComponent(keyOrUrl)}`;
}

// --- Auth Routes ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'username, email, and password are required' });
    }
    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existing) {
      return res.status(400).json({ error: 'User with this email or username already exists' });
    }
    const lastUser = await User.findOne({ userId: { $exists: true } }).sort({ userId: -1 });
    const nextUserId = lastUser ? lastUser.userId + 1 : 10000;
    const user = await User.create({
      userId: nextUserId,
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: hashPassword(password),
    });
    const payload = { id: user._id.toString(), userId: user.userId, username: user.username, email: user.email };
    const token = signToken(payload);
    res.status(201).json({ token, user: payload });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.userId) {
      const lastUser = await User.findOne({ userId: { $exists: true } }).sort({ userId: -1 });
      user.userId = lastUser ? lastUser.userId + 1 : 10000;
      await user.save();
    }
    const payload = { id: user._id.toString(), userId: user.userId, username: user.username, email: user.email };
    const token = signToken(payload);
    res.json({ token, user: payload });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// --- Connection Routes ---
app.get('/api/users/search', authMiddleware, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const filter = { _id: { $ne: req.user.id } };
    if (q) {
      const orConditions = [
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
      if (/^\d+$/.test(q)) {
        orConditions.push({ userId: Number(q) });
      }
      filter.$or = orConditions;
    }
    const users = await User.find(filter).select('userId username email').limit(20);
    const connections = await Connection.find({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
    });

    const enriched = users.map((u) => {
      const conn = connections.find(
        (c) =>
          (c.requester.toString() === req.user.id && c.recipient.toString() === u._id.toString()) ||
          (c.recipient.toString() === req.user.id && c.requester.toString() === u._id.toString())
      );
      return {
        _id: u._id,
        userId: u.userId,
        username: u.username,
        email: u.email,
        connectionStatus: conn ? conn.status : null,
        connectionId: conn ? conn._id : null,
      };
    });
    res.json({ users: enriched });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/connections/request', authMiddleware, async (req, res) => {
  try {
    const { recipientId } = req.body;
    if (!recipientId) return res.status(400).json({ error: 'recipientId is required' });
    if (recipientId === req.user.id) {
      return res.status(400).json({ error: 'Cannot send request to yourself' });
    }
    const existing = await Connection.findOne({
      $or: [
        { requester: req.user.id, recipient: recipientId },
        { requester: recipientId, recipient: req.user.id },
      ],
    });
    if (existing) {
      if (existing.status === 'rejected') {
        existing.requester = req.user.id;
        existing.recipient = recipientId;
        existing.status = 'pending';
        await existing.save();
        return res.status(200).json({ connection: existing });
      }
      return res.status(400).json({ error: `Connection already ${existing.status}` });
    }
    const connection = await Connection.create({
      requester: req.user.id,
      recipient: recipientId,
      status: 'pending',
    });
    res.status(201).json({ connection });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/connections/requests', authMiddleware, async (req, res) => {
  try {
    const requests = await Connection.find({
      recipient: req.user.id,
      status: 'pending',
    }).populate('requester', 'username email');
    res.json({ requests });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/connections', authMiddleware, async (req, res) => {
  try {
    const connections = await Connection.find({
      status: 'accepted',
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
    })
      .populate('requester', 'username email')
      .populate('recipient', 'username email');
    res.json({ connections });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/connections/:id/respond', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'status must be accepted or rejected' });
    }
    const connection = await Connection.findById(req.params.id);
    if (!connection) return res.status(404).json({ error: 'Connection request not found' });
    if (connection.recipient.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to respond to this request' });
    }
    connection.status = status;
    await connection.save();
    res.json({ connection });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Shared Photo Gallery Routes ---
app.post('/api/photos', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Image file is required' });
    const photo = await Photo.create({
      user: req.user.id,
      name: req.body.name || '',
      image: req.file.location,
      key: req.file.key,
    });
    const populated = await photo.populate('user', 'username email');
    const obj = populated.toObject();
    obj.image = toProxyUrl(req, obj.key || obj.image);
    res.status(201).json({ photo: obj });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/photos', authMiddleware, async (req, res) => {
  try {
    const accepted = await Connection.find({
      status: 'accepted',
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
    });
    const connectedIds = accepted.map((c) =>
      c.requester.toString() === req.user.id ? c.recipient : c.requester
    );
    const allowedUserIds = [req.user.id, ...connectedIds];

    const photos = await Photo.find({ user: { $in: allowedUserIds } })
      .populate('user', 'username email')
      .sort({ createdAt: -1 });

    const formatted = photos.map((p) => {
      const obj = p.toObject();
      obj.image = toProxyUrl(req, obj.key || obj.image);
      return obj;
    });
    res.json({ photos: formatted });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/photos/:id', authMiddleware, async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo) return res.status(404).json({ error: 'Photo not found' });
    if (photo.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own photos' });
    }
    const key =
      photo.key ||
      (photo.image && photo.image.includes('.amazonaws.com/')
        ? decodeURIComponent(photo.image.split('.amazonaws.com/')[1])
        : null);
    if (key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: key,
        })
      );
    }
    await Photo.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted from S3 and MongoDB' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- S3 Image Proxy ---
app.get('/image/:key', async (req, res) => {
  try {
    const data = await s3.send(
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: req.params.key,
      })
    );
    if (data.ContentType) res.setHeader('Content-Type', data.ContentType);
    data.Body.pipe(res);
  } catch (error) {
    res.status(404).send(error.message);
  }
});

// --- Legacy routes kept for compatibility ---
app.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name } = req.body;
    const imageUrl = req.file.location;
    const newItem = await DataModel.create({ name, image: imageUrl });
    res.status(200).send('Data received');
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.get('/', async (req, res) => {
  try {
    const allData = await DataModel.find();
    const updatedArr = allData.map((item) => {
      const obj = item.toObject();
      if (obj.image && obj.image.includes('.amazonaws.com/')) {
        obj.image = toProxyUrl(req, obj.image);
      }
      return obj;
    });
    res.json({ updatedArr });
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.delete('/:id', async (req, res) => {
  try {
    const item = await DataModel.findById(req.params.id);
    if (!item) return res.status(404).send('Not found');
    if (item.image && item.image.includes('.amazonaws.com/')) {
      const key = decodeURIComponent(item.image.split('.amazonaws.com/')[1]);
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
    }
    await DataModel.findByIdAndDelete(req.params.id);
    res.status(200).send('Deleted');
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.listen(5000, () => console.log('server is running'));
