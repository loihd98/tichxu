const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/db');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getRefreshTokenMs,
} = require('../config/jwt');
const { hashToken, generateToken } = require('../utils/crypto');
const { createError } = require('../middleware/errorHandler');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth',
};

function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    ...COOKIE_OPTIONS,
    maxAge: getRefreshTokenMs(),
  });
}

// ── Register ───────────────────────────────────────────────
async function register(req, res, next) {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      throw createError('Email, mật khẩu và tên là bắt buộc.', 400);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) throw createError('Email không hợp lệ.', 400);

    // Password strength
    if (password.length < 8) {
      throw createError('Mật khẩu phải có ít nhất 8 ký tự.', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) throw createError('Email đã được sử dụng.', 409);

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash,
        name: name.trim(),
        xuBalance: { create: {} }, // Initialize xu balance
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    res.status(201).json({ message: 'Đăng ký thành công.', user });
  } catch (err) {
    next(err);
  }
}

// ── Login ──────────────────────────────────────────────────
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw createError('Email và mật khẩu là bắt buộc.', 400);

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) throw createError('Email hoặc mật khẩu không đúng.', 401);
    if (!user.isActive) throw createError('Tài khoản đã bị khóa. Liên hệ admin.', 403);

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw createError('Email hoặc mật khẩu không đúng.', 401);

    // Issue tokens
    const family = uuidv4();
    const refreshRaw = generateToken();
    const tokenHash = hashToken(refreshRaw);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        family,
        userId: user.id,
        expiresAt: new Date(Date.now() + getRefreshTokenMs()),
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      },
    });

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    setRefreshCookie(res, refreshRaw);

    res.json({
      accessToken,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar: user.avatar },
    });
  } catch (err) {
    next(err);
  }
}

// ── Refresh Token ──────────────────────────────────────────
async function refresh(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) throw createError('No refresh token.', 401);

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      throw createError('Invalid or expired refresh token.', 401);
    }

    const tokenHash = hashToken(token);
    const storedToken = await prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!storedToken || storedToken.revokedAt) {
      // Token reuse detected — revoke entire family
      await prisma.refreshToken.updateMany({
        where: { family: storedToken?.family || decoded.family },
        data: { revokedAt: new Date() },
      });
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      throw createError('Token reuse detected. Please log in again.', 401);
    }

    if (storedToken.expiresAt < new Date()) {
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      throw createError('Refresh token expired.', 401);
    }

    const user = await prisma.user.findUnique({ where: { id: storedToken.userId } });
    if (!user || !user.isActive) {
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      throw createError('User not found or inactive.', 401);
    }

    // Rotate: revoke old, issue new
    const newRaw = generateToken();
    const newHash = hashToken(newRaw);

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date(), replacedBy: newHash },
      }),
      prisma.refreshToken.create({
        data: {
          tokenHash: newHash,
          family: storedToken.family,
          userId: user.id,
          expiresAt: new Date(Date.now() + getRefreshTokenMs()),
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        },
      }),
    ]);

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    setRefreshCookie(res, newRaw);
    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
}

// ── Logout ─────────────────────────────────────────────────
async function logout(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      const tokenHash = hashToken(token);
      await prisma.refreshToken
        .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
        .catch(() => {}); // ignore if not found
    }
    res.clearCookie('refreshToken', COOKIE_OPTIONS);
    res.json({ message: 'Đã đăng xuất.' });
  } catch (err) {
    next(err);
  }
}

// ── Get current user ───────────────────────────────────────
async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        phone: true,
        zaloPhone: true,
        createdAt: true,
        xuBalance: { select: { tiktokXu: true, shopeeXu: true, generalXu: true } },
      },
    });
    if (!user) throw createError('User not found.', 404);
    res.json(user);
  } catch (err) {
    next(err);
  }
}

// ── Update Profile ─────────────────────────────────────────
async function updateProfile(req, res, next) {
  try {
    const { name, phone, zaloPhone } = req.body;
    const updates = {};
    if (name) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone;
    if (zaloPhone !== undefined) updates.zaloPhone = zaloPhone;

    const user = await prisma.user.update({
      where: { id: req.user.sub },
      data: updates,
      select: { id: true, email: true, name: true, phone: true, zaloPhone: true, avatar: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

// ── Change Password ────────────────────────────────────────
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw createError('Vui lòng điền đủ thông tin.', 400);
    }
    if (newPassword.length < 8) throw createError('Mật khẩu mới phải ít nhất 8 ký tự.', 400);

    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw createError('Mật khẩu hiện tại không đúng.', 401);

    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Increment tokenVersion to invalidate all existing tokens
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });

    // Revoke all refresh tokens
    await prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    res.clearCookie('refreshToken', COOKIE_OPTIONS);
    res.json({ message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refresh, logout, getMe, updateProfile, changePassword };
