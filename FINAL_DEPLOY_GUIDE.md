# XuMarket.vn — Hướng dẫn Deploy từ A đến Z

## Mục lục
1. [Yêu cầu hệ thống](#1-yêu-cầu-hệ-thống)
2. [Chuẩn bị VPS](#2-chuẩn-bị-vps)
3. [Cấu hình biến môi trường (.env)](#3-cấu-hình-biến-môi-trường-env)
4. [Cấu hình Domain & SSL](#4-cấu-hình-domain--ssl)
5. [Deploy lần đầu](#5-deploy-lần-đầu)
6. [Tạo tài khoản Admin](#6-tạo-tài-khoản-admin)
7. [Cấu hình Webhook thanh toán tự động (tuỳ chọn)](#7-cấu-hình-webhook-thanh-toán-tự-động-tuỳ-chọn)
8. [Update code sau khi deploy](#8-update-code-sau-khi-deploy)
9. [Backup & Restore database](#9-backup--restore-database)
10. [Giám sát & Log](#10-giám-sát--log)
11. [Xử lý sự cố thường gặp](#11-xử-lý-sự-cố-thường-gặp)

---

## 1. Yêu cầu hệ thống

| Thành phần | Tối thiểu | Khuyến nghị |
|---|---|---|
| VPS RAM | 2 GB | 4 GB |
| VPS CPU | 1 vCPU | 2 vCPU |
| Disk | 20 GB SSD | 40 GB SSD |
| OS | Ubuntu 22.04 LTS | Ubuntu 22.04 LTS |
| Docker | 24+ | 24+ |
| Domain | Bắt buộc | Bắt buộc |

---

## 2. Chuẩn bị VPS

### 2.1 Cập nhật hệ thống

```bash
apt update && apt upgrade -y
apt install -y git curl ufw fail2ban
```

### 2.2 Cấu hình Firewall

```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80
ufw allow 443
ufw enable
```

### 2.3 Cài Docker & Docker Compose

```bash
# Cài Docker
curl -fsSL https://get.docker.com | sh

# Thêm user hiện tại vào nhóm docker (tránh sudo mỗi lần)
usermod -aG docker $USER
newgrp docker

# Kiểm tra
docker --version
docker compose version
```

### 2.4 Clone code lên VPS

```bash
mkdir -p /var/www
cd /var/www
git clone <YOUR_REPO_URL> xumarket.vn
cd xumarket.vn
```

Nếu chưa có git repo, upload code qua SCP/rsync:
```bash
# Từ máy local
rsync -avz --exclude node_modules --exclude .next ./xumarket.vn/ root@YOUR_VPS_IP:/var/www/xumarket.vn/
```

---

## 3. Cấu hình biến môi trường (.env)

Tạo file `.env` ở thư mục gốc `/var/www/xumarket.vn/.env`:

```bash
cd /var/www/xumarket.vn
cp .env.example .env
nano .env
```

### Chi tiết từng biến

```env
# ========================
# DATABASE
# ========================
DB_USER=xumarket                          # Username PostgreSQL
DB_PASSWORD=THAY_BANG_MAT_KHAU_MANH      # >= 20 ký tự random
DB_NAME=xumarket_db                       # Tên database

# ========================
# JWT SECRETS (QUAN TRỌNG - BẢO MẬT)
# ========================
# Tạo bằng: openssl rand -hex 64
JWT_ACCESS_SECRET=<64-byte-hex-random>    # Ký access token (15 phút)
JWT_REFRESH_SECRET=<64-byte-hex-random>   # Ký refresh token (7 ngày)
# KHÔNG bao giờ dùng chung 2 secret này

# ========================
# DOMAIN
# ========================
DOMAIN=xumarket.vn                        # Domain thực tế của bạn
SITE_NAME=XuMarket                        # Tên hiển thị website

# ========================
# THÔNG TIN NGÂN HÀNG (THANH TOÁN VIETQR)
# ========================
BANK_ID=TCB                               # Mã ngân hàng (TCB=Techcombank, VCB=Vietcombank, MB=MBBank...)
                                          # Xem danh sách: https://vietqr.io/danh-sach-ngan-hang
BANK_ACCOUNT_NO=1234567890                # Số tài khoản nhận tiền
BANK_ACCOUNT_NAME=NGUYEN VAN A            # Tên chủ tài khoản (IN HOA, không dấu)

# ========================
# ZALO LIÊN HỆ
# ========================
ZALO_PHONE=0901234567                     # Số điện thoại Zalo hỗ trợ
ZALO_OA_URL=https://zalo.me/0901234567   # Link Zalo (hoặc OA page)

# ========================
# WEBHOOK TỰ ĐỘNG (TUỲ CHỌN)
# ========================
# Casso: đăng ký tại https://casso.vn → lấy Secure Token
CASSO_SECURE_TOKEN=                       # Để trống nếu không dùng Casso

# SePay: đăng ký tại https://sepay.vn → tạo webhook token
SEPAY_WEBHOOK_TOKEN=                      # Để trống nếu không dùng SePay
```

### Tạo JWT secrets nhanh:

```bash
# Tạo cả 2 secret ngay trong terminal
echo "JWT_ACCESS_SECRET=$(openssl rand -hex 64)"
echo "JWT_REFRESH_SECRET=$(openssl rand -hex 64)"
```

### Danh sách mã ngân hàng phổ biến (BANK_ID):

| Ngân hàng | BANK_ID |
|---|---|
| Techcombank | TCB |
| Vietcombank | VCB |
| MBBank | MB |
| VietinBank | ICB |
| BIDV | BIDV |
| Agribank | VBA |
| TPBank | TPB |
| VPBank | VPB |
| ACB | ACB |
| Sacombank | STB |
| HDBank | HDB |

---

## 4. Cấu hình Domain & SSL

### 4.1 Trỏ DNS

Trong bảng quản lý DNS domain của bạn, thêm các record:

```
Type  Name   Value
A     @      <IP_VPS_CUA_BAN>
A     www    <IP_VPS_CUA_BAN>
```

Chờ DNS propagate (thường 5-30 phút). Kiểm tra:
```bash
nslookup xumarket.vn
```

### 4.2 Cập nhật domain trong nginx/prod.conf

```bash
# Thay DOMAIN_PLACEHOLDER bằng domain thực
sed -i 's/DOMAIN_PLACEHOLDER/xumarket.vn/g' /var/www/xumarket.vn/nginx/prod.conf
```

### 4.3 Lấy chứng chỉ SSL (Let's Encrypt)

**Bước 1**: Khởi động nginx tạm thời chỉ với HTTP (để xác thực domain):

```bash
cd /var/www/xumarket.vn

# Tạo file nginx tạm, chỉ HTTP
cat > nginx/bootstrap.conf << 'EOF'
server {
    listen 80;
    server_name xumarket.vn www.xumarket.vn;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 200 'ok';
        add_header Content-Type text/plain;
    }
}
EOF

# Chạy nginx tạm
docker run --rm -d --name nginx-temp \
    -v $(pwd)/nginx/bootstrap.conf:/etc/nginx/conf.d/default.conf:ro \
    -v /var/www/certbot:/var/www/certbot \
    -p 80:80 nginx:1.25-alpine
```

**Bước 2**: Cài certbot và lấy SSL:

```bash
apt install -y certbot
mkdir -p /var/www/certbot

certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    -d xumarket.vn \
    -d www.xumarket.vn \
    --email admin@xumarket.vn \
    --agree-tos \
    --non-interactive

# Dừng nginx tạm
docker stop nginx-temp
```

**Bước 3**: Thiết lập tự động gia hạn SSL:

```bash
# Thêm cron job gia hạn SSL (chạy lúc 3h sáng mỗi ngày)
crontab -e
# Thêm dòng:
# 0 3 * * * certbot renew --quiet && docker exec xumarket-nginx nginx -s reload
```

---

## 5. Deploy lần đầu

### 5.1 Build và khởi động

```bash
cd /var/www/xumarket.vn

# Build images (lần đầu mất 5-10 phút)
docker compose -f docker-compose.prod.yml --env-file .env build

# Chạy database trước
docker compose -f docker-compose.prod.yml --env-file .env up -d postgres

# Chờ DB sẵn sàng (~10 giây)
sleep 15

# Chạy migration database
docker compose -f docker-compose.prod.yml --env-file .env run --rm backend npx prisma migrate deploy

# Seed dữ liệu mẫu (gói xu mặc định, admin account)
docker compose -f docker-compose.prod.yml --env-file .env run --rm backend node src/scripts/seed.js

# Khởi động toàn bộ
docker compose -f docker-compose.prod.yml --env-file .env up -d

# Kiểm tra trạng thái
docker compose -f docker-compose.prod.yml ps
```

### 5.2 Kiểm tra hoạt động

```bash
# Test API
curl http://localhost:4000/api/health

# Test qua domain
curl https://xumarket.vn/api/health

# Xem logs
docker compose -f docker-compose.prod.yml logs -f backend
```

Kết quả mong đợi:
```json
{"status":"ok","timestamp":"2024-..."}
```

---

## 6. Tạo tài khoản Admin

### Cách 1: Qua script (khuyến nghị)

```bash
docker compose -f docker-compose.prod.yml --env-file .env run --rm backend \
    node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
async function main() {
    const hash = await bcrypt.hash('Admin@123456', 12);
    const user = await prisma.user.create({
        data: { email: 'admin@xumarket.vn', passwordHash: hash, name: 'Admin', role: 'ADMIN' }
    });
    await prisma.xuBalance.create({ data: { userId: user.id } });
    console.log('Admin created:', user.email);
    await prisma.\$disconnect();
}
main();
"
```

### Cách 2: Qua API (sau khi register, nâng role thủ công)

```bash
# Đăng ký tài khoản bình thường, sau đó vào DB nâng lên ADMIN
docker exec -it xumarket-postgres psql -U xumarket -d xumarket_db \
    -c "UPDATE \"User\" SET role='ADMIN' WHERE email='admin@xumarket.vn';"
```

### Đổi mật khẩu admin sau khi đăng nhập:
Vào `https://xumarket.vn/profile` → Đổi mật khẩu.

---

## 7. Cấu hình Webhook thanh toán tự động (tuỳ chọn)

Mặc định, admin xác nhận đơn hàng thủ công qua `/admin/orders`. Nếu muốn tự động, dùng Casso hoặc SePay.

### 7.1 Casso (miễn phí 3 tài khoản ngân hàng)

1. Đăng ký tại [casso.vn](https://casso.vn)
2. Kết nối tài khoản ngân hàng
3. Vào **Webhook** → **Thêm webhook**:
   - URL: `https://xumarket.vn/api/payment/casso-webhook`
   - Secure Token: tạo ngẫu nhiên
4. Thêm token vào `.env`:
   ```env
   CASSO_SECURE_TOKEN=your-casso-secure-token
   ```
5. Restart backend:
   ```bash
   docker compose -f docker-compose.prod.yml restart backend
   ```

### 7.2 SePay (hỗ trợ nhiều ngân hàng hơn)

1. Đăng ký tại [sepay.vn](https://sepay.vn)
2. Kết nối tài khoản ngân hàng
3. Tạo webhook:
   - URL: `https://xumarket.vn/api/payment/sepay-webhook`
   - Token: tự đặt
4. Thêm vào `.env`:
   ```env
   SEPAY_WEBHOOK_TOKEN=your-sepay-token
   ```
5. Restart backend

### Cách webhook hoạt động:

```
Khách chuyển khoản
    → Ngân hàng ghi nhận giao dịch
    → Casso/SePay nhận realtime
    → POST đến webhook URL
    → Backend verify signature/token
    → Tìm đơn hàng theo mã (orderCode trong nội dung chuyển khoản)
    → Verify số tiền (±1000 VNĐ)
    → Cập nhật trạng thái COMPLETED
    → Cộng xu vào tài khoản người dùng
```

**Lưu ý**: Người dùng phải ghi đúng mã đơn hàng (ví dụ `XU2024043000000101`) vào nội dung chuyển khoản.

---

## 8. Update code sau khi deploy

```bash
cd /var/www/xumarket.vn

# Pull code mới
git pull origin main

# Rebuild images
docker compose -f docker-compose.prod.yml --env-file .env build

# Chạy migration nếu có thay đổi schema
docker compose -f docker-compose.prod.yml --env-file .env run --rm backend npx prisma migrate deploy

# Restart với zero-downtime (rolling restart)
docker compose -f docker-compose.prod.yml --env-file .env up -d --no-deps backend frontend nginx
```

---

## 9. Backup & Restore database

### Backup thủ công

```bash
# Backup database
docker exec xumarket-postgres pg_dump -U xumarket xumarket_db > backup_$(date +%Y%m%d).sql

# Nén
gzip backup_$(date +%Y%m%d).sql
```

### Backup tự động hàng ngày

```bash
# Tạo script backup
cat > /var/www/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR=/var/backups/xumarket
mkdir -p $BACKUP_DIR
DATE=$(date +%Y%m%d_%H%M%S)
docker exec xumarket-postgres pg_dump -U xumarket xumarket_db | gzip > $BACKUP_DIR/db_$DATE.sql.gz
# Giữ tối đa 30 ngày backup
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
echo "Backup done: $DATE"
EOF

chmod +x /var/www/backup.sh

# Thêm cron job lúc 2h sáng
crontab -e
# Thêm: 0 2 * * * /var/www/backup.sh >> /var/log/backup.log 2>&1
```

### Restore database

```bash
# Dừng backend trước
docker compose -f docker-compose.prod.yml stop backend frontend

# Restore
gunzip -c backup_YYYYMMDD.sql.gz | docker exec -i xumarket-postgres psql -U xumarket xumarket_db

# Khởi động lại
docker compose -f docker-compose.prod.yml up -d
```

---

## 10. Giám sát & Log

### Xem logs realtime

```bash
# Tất cả services
docker compose -f docker-compose.prod.yml logs -f

# Chỉ backend
docker compose -f docker-compose.prod.yml logs -f backend

# Nginx access log
docker compose -f docker-compose.prod.yml logs -f nginx

# 100 dòng cuối của backend
docker compose -f docker-compose.prod.yml logs --tail=100 backend
```

### Kiểm tra tài nguyên

```bash
# CPU/RAM của từng container
docker stats

# Disk
df -h
```

### Health check

```bash
# API health
curl -s https://xumarket.vn/api/health | python3 -m json.tool

# Tất cả containers có đang chạy không
docker compose -f docker-compose.prod.yml ps
```

### Xem đơn hàng chờ xác nhận nhanh

```bash
docker exec xumarket-postgres psql -U xumarket -d xumarket_db \
    -c "SELECT \"orderCode\", \"finalVnd\", \"status\", \"createdAt\" FROM \"PaymentOrder\" WHERE status='PENDING' ORDER BY \"createdAt\" DESC LIMIT 10;"
```

---

## 11. Xử lý sự cố thường gặp

### ❌ Container backend không start

```bash
docker compose -f docker-compose.prod.yml logs backend
```

Thường gặp:
- **DATABASE_URL sai**: Kiểm tra `.env` DB_USER, DB_PASSWORD, DB_NAME
- **Port conflict**: `netstat -tlnp | grep :4000`
- **Migration chưa chạy**: Chạy `prisma migrate deploy`

### ❌ Lỗi 502 Bad Gateway

```bash
# Kiểm tra backend có chạy không
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs backend --tail=50
```

### ❌ SSL không hoạt động

```bash
# Kiểm tra cert đã có chưa
ls /etc/letsencrypt/live/

# Gia hạn manual
certbot renew --dry-run

# Kiểm tra nginx config
docker exec xumarket-nginx nginx -t
```

### ❌ Webhook không nhận được

1. Kiểm tra URL webhook đã đúng (`https://`, không phải `http://`)
2. Kiểm tra token/signature trong `.env` khớp với cấu hình trên Casso/SePay
3. Xem log backend khi có giao dịch:
   ```bash
   docker compose -f docker-compose.prod.yml logs -f backend | grep -i webhook
   ```
4. Test webhook thủ công:
   ```bash
   # Casso
   curl -X POST https://xumarket.vn/api/payment/casso-webhook \
       -H "secure-token: YOUR_TOKEN" \
       -H "Content-Type: application/json" \
       -d '{"data":[{"description":"XU2024043000000101","amount":10000}]}'
   ```

### ❌ Mất session sau khi restart

Đây là thiết kế đúng (access token lưu trong memory, bị mất khi restart). Người dùng chỉ cần refresh trang — cookie HTTP-only sẽ tự động lấy access token mới.

### ❌ Quên mật khẩu Admin

```bash
docker exec -it xumarket-postgres psql -U xumarket -d xumarket_db -c "
UPDATE \"User\" SET 
    \"passwordHash\" = '\$2b\$12\$PLACEHOLDER',
    \"tokenVersion\" = \"tokenVersion\" + 1
WHERE email = 'admin@xumarket.vn';
"
```

Để tạo hash mật khẩu mới:
```bash
docker compose -f docker-compose.prod.yml run --rm backend node -e "
const bcrypt = require('bcryptjs');
bcrypt.hash('NewPassword123!', 12).then(h => console.log(h));
"
```

---

## Checklist Deploy

- [ ] VPS Ubuntu 22.04 + Docker cài đặt xong
- [ ] DNS trỏ về VPS IP
- [ ] File `.env` đã điền đầy đủ
- [ ] `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET` là chuỗi random 64 bytes
- [ ] Thông tin ngân hàng chính xác (BANK_ID, BANK_ACCOUNT_NO, BANK_ACCOUNT_NAME)
- [ ] SSL Let's Encrypt đã cấp
- [ ] `nginx/prod.conf` đã thay `DOMAIN_PLACEHOLDER`
- [ ] Build và deploy thành công
- [ ] Migration database chạy thành công
- [ ] Tài khoản Admin đã tạo
- [ ] Test đăng nhập Admin tại `https://xumarket.vn/admin`
- [ ] Test đặt mua xu và quét QR
- [ ] Test xác nhận đơn hàng trong Admin panel
- [ ] Backup tự động cấu hình
- [ ] (Tuỳ chọn) Webhook Casso/SePay test thành công

---

## Thông tin hỗ trợ

Nếu gặp vấn đề, kiểm tra log theo thứ tự:
1. `docker compose -f docker-compose.prod.yml logs backend`
2. `docker compose -f docker-compose.prod.yml logs nginx`
3. `docker compose -f docker-compose.prod.yml ps`

**Stack**: Node.js 20 + Express + Prisma + PostgreSQL 15 + Next.js 14 + Nginx + Docker
