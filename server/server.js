const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');

// 실행 위치(루트 또는 server/)와 무관하게 항상 server/.env를 로드
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

const port = process.env.PORT || 5001;

// 업로드 이미지 저장 폴더 생성 및 정적 서빙
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'market_db',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&h=800&fit=crop';

function formatImageUrl(imageUrl, req) {
  if (!imageUrl) return imageUrl;
  if (imageUrl.startsWith('/uploads/') && req) {
    return `${req.protocol}://${req.get('host')}${imageUrl}`;
  }
  return imageUrl;
}

function saveImageIfBase64(imageStr) {
  if (!imageStr || typeof imageStr !== 'string') return null;

  const trimmed = imageStr.trim();
  if (!trimmed) return null;

  // Base64 Data URL 처리
  const match = trimmed.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (match) {
    const rawExt = match[1].toLowerCase();
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt.replace(/[^a-z0-9]/g, '') || 'png';
    const base64Data = match[2];
    const filename = `product_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filepath = path.join(uploadsDir, filename);
    fs.writeFileSync(filepath, Buffer.from(base64Data, 'base64'));
    return `/uploads/${filename}`;
  }

  // 일반 URL이나 /uploads 경로는 길이 제한 내에서 그대로 저장
  return trimmed.slice(0, 500);
}

async function logActivity(userId, actionType, targetId = null) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action_type, target_id) VALUES (?, ?, ?)',
      [userId || null, actionType, targetId || null]
    );
  } catch (err) {
    console.warn('[활동 로그 기록 실패]', err.message);
  }
}

function mapProductRow(row, req) {
  const images = row.images
    ? row.images.split(',').map((img) => formatImageUrl(img, req))
    : [DEFAULT_PRODUCT_IMAGE];

  return {
    id: String(row.id),
    title: row.title,
    price: row.price,
    description: row.description,
    category: row.category,
    images,
    seller: {
      id: String(row.seller_id),
      name: row.seller_name,
      university: row.seller_university || undefined,
      avatar: formatImageUrl(row.seller_avatar, req) || undefined,
    },
    status: row.status === 'ON_SALE' ? 'available' : row.status === 'RESERVED' ? 'reserved' : 'sold',
    createdAt: row.created_at,
    isCampusOnly: Boolean(row.is_school_verified),
    location: row.location || '위치 미지정',
    views: row.views || 0,
    likes: row.likes || 0,
  };
}

// DB 스키마 보정 및 초기 시드 데이터 초기화
async function initDb() {
  try {
    // 1. users.profile_image_url 컬럼 보정
    const [profileCol] = await pool.query("SHOW COLUMNS FROM users LIKE 'profile_image_url'");
    if (profileCol.length === 0) {
      await pool.query(
        "ALTER TABLE users ADD COLUMN profile_image_url varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '프로필 이미지 URL' AFTER nickname"
      );
      console.log('[DB 초기화] users.profile_image_url 컬럼 추가됨');
    }

    // 1-1. products.price 컬럼 BIGINT 보정 (큰 금액 입력 시 Out of range 방지)
    const [priceCol] = await pool.query("SHOW COLUMNS FROM products LIKE 'price'");
    if (priceCol.length > 0 && String(priceCol[0].Type).toLowerCase().startsWith('int')) {
      await pool.query(
        "ALTER TABLE products MODIFY COLUMN price bigint NOT NULL DEFAULT '0' COMMENT '가격'"
      );
      console.log('[DB 초기화] products.price 컬럼 BIGINT로 업그레이드됨');
    }

    // 2. reports.status ENUM에 DISMISSED 추가
    const [reportCol] = await pool.query("SHOW COLUMNS FROM reports LIKE 'status'");
    if (reportCol.length > 0 && !String(reportCol[0].Type).includes('DISMISSED')) {
      await pool.query(
        "ALTER TABLE reports MODIFY COLUMN status enum('PENDING','RESOLVED','DISMISSED') COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING' COMMENT '처리 상태 (대기, 완료, 반려)'"
      );
      console.log('[DB 초기화] reports.status ENUM 업데이트됨');
    }

    // 3. comment_likes 테이블 생성
    await pool.query(`
      CREATE TABLE IF NOT EXISTS comment_likes (
        id bigint NOT NULL AUTO_INCREMENT,
        user_id bigint NOT NULL,
        comment_id bigint NOT NULL,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uk_user_comment (user_id, comment_id),
        KEY comment_id (comment_id),
        CONSTRAINT comment_likes_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT comment_likes_ibfk_2 FOREIGN KEY (comment_id) REFERENCES comments (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 4. inquiries 테이블 생성 (1:1 문의)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id bigint NOT NULL AUTO_INCREMENT,
        user_id bigint DEFAULT NULL,
        name varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
        email varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
        category varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
        subject varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
        message text COLLATE utf8mb4_unicode_ci NOT NULL,
        status enum('pending','replied') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
        reply text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY user_id (user_id),
        CONSTRAINT inquiries_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 5. categories 기본 데이터 보정
    const defaultCategories = [
      '전체',
      '교재',
      '전공서적',
      '학용품',
      '전자기기',
      '도서',
      '가구/인테리어',
      '의류/잡화',
      '스포츠/레저',
      '생활용품',
      '기타',
    ];
    for (const cat of defaultCategories) {
      await pool.query('INSERT IGNORE INTO categories (name) VALUES (?)', [cat]);
    }

    // 6. admins 기본 관리자 계정 보정
    const [[{ adminCnt }]] = await pool.query('SELECT COUNT(*) as adminCnt FROM admins');
    if (adminCnt === 0) {
      await pool.query(
        "INSERT INTO admins (login_id, password, name) VALUES ('admin', '1234', '관리자')"
      );
    }

    // 7. users 테이블이 비어있으면 테스트 계정 시드 (LoginPage와 일치)
    const [[{ userCnt }]] = await pool.query('SELECT COUNT(*) as userCnt FROM users');
    if (userCnt === 0) {
      const seedUsers = [
        ['user1@test.com', 'user1', '1234', '김철수', '/images/profiles/kim.png', '서울대학교', 1],
        ['user2@test.com', 'user2', '1234', '이영희', '/images/profiles/lee.png', '연세대학교', 1],
        ['user3@test.com', 'user3', '1234', '박민수', '/images/profiles/park.png', null, 0],
        ['user4@test.com', 'user4', '1234', '최지훈', '/images/profiles/choi.png', '고려대학교', 1],
        ['admin@test.com', 'admin', '1234', '관리자', null, '서울대학교', 1],
      ];
      for (const u of seedUsers) {
        await pool.query(
          'INSERT IGNORE INTO users (email, login_id, password, nickname, profile_image_url, address, is_school_verified) VALUES (?, ?, ?, ?, ?, ?, ?)',
          u
        );
      }
      console.log('[DB 초기화] 기본 테스트 계정 시드 완료');
    }

    // 8. notices 테이블이 비어있으면 기본 공지사항 시드
    const [[{ noticeCnt }]] = await pool.query('SELECT COUNT(*) as noticeCnt FROM notices');
    if (noticeCnt === 0) {
      const [admins] = await pool.query('SELECT id FROM admins ORDER BY id ASC LIMIT 1');
      if (admins.length > 0) {
        const adminId = admins[0].id;
        const seedNotices = [
          [
            adminId,
            '마켓 서비스 이용약관 개정 안내',
            '마켓 서비스 이용약관이 개정되었습니다. 주요 변경사항을 확인해주세요.',
            1,
          ],
          [
            adminId,
            '대학 인증 시스템 업데이트 완료',
            '대학 인증 시스템이 개선되어 더욱 빠르고 안전하게 인증하실 수 있습니다.',
            1,
          ],
          [
            adminId,
            '새로운 카테고리 추가 안내',
            '전자기기, 도서 외 다양한 카테고리가 추가되었습니다.',
            0,
          ],
        ];
        for (const n of seedNotices) {
          await pool.query(
            'INSERT INTO notices (admin_id, title, content, is_important) VALUES (?, ?, ?, ?)',
            n
          );
        }
      }
    }

    console.log('[DB 초기화] 데이터베이스 점검 및 초기화 완료');
  } catch (err) {
    console.error('[DB 초기화 오류]', err.message);
  }
}

// DB 연결 테스트
app.get('/api/test-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS solution');
    res.json({ message: '데이터베이스 연결 성공!', data: rows });
  } catch (error) {
    console.error('DB 연결 오류:', error);
    res.status(500).json({ error: '데이터베이스 연결 실패', details: error.message });
  }
});

// 상품 목록 조회
app.get('/api/products', async (req, res) => {
  try {
    const { category, search, sort, sellerId } = req.query;
    const whereClauses = [];
    const queryParams = [];

    if (sellerId) {
      whereClauses.push('p.seller_id = ?');
      queryParams.push(sellerId);
    }
    if (category && category !== '전체') {
      whereClauses.push('c.name = ?');
      queryParams.push(category);
    }
    if (search) {
      whereClauses.push('(p.title LIKE ? OR p.description LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    const whereSql = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
    let orderSql = 'ORDER BY p.created_at DESC';
    if (sort === 'oldest') orderSql = 'ORDER BY p.created_at ASC';
    else if (sort === 'views') orderSql = 'ORDER BY p.view_count DESC';
    else if (sort === 'likes') orderSql = 'ORDER BY p.like_count DESC';

    const query = `
      SELECT p.id, p.title, p.price, p.description, c.name as category, p.status, p.created_at,
        p.address as location, p.view_count as views, p.like_count as likes,
        u.id as seller_id, u.nickname as seller_name, u.address as seller_university,
        u.profile_image_url as seller_avatar, u.is_school_verified,
        GROUP_CONCAT(pi.image_url ORDER BY pi.order_index ASC) as images
      FROM products p
      JOIN users u ON p.seller_id = u.id
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN product_images pi ON pi.product_id = p.id
      ${whereSql}
      GROUP BY p.id
      ${orderSql}
      LIMIT 100
    `;
    const [rows] = await pool.query(query, queryParams);

    res.json(rows.map((row) => mapProductRow(row, req)));
  } catch (error) {
    console.error('상품 조회 실패:', error);
    res.status(500).json({ error: '상품 목록을 불러오지 못했습니다.', details: error.message });
  }
});

// 단일 상품 상세 조회
app.get('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT p.id, p.title, p.price, p.description, c.name as category, p.status, p.created_at,
        p.address as location, p.view_count as views, p.like_count as likes,
        u.id as seller_id, u.nickname as seller_name, u.address as seller_university,
        u.is_school_verified, u.profile_image_url as seller_avatar,
        GROUP_CONCAT(pi.image_url ORDER BY pi.order_index ASC) as images
      FROM products p
      JOIN users u ON p.seller_id = u.id
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN product_images pi ON pi.product_id = p.id
      WHERE p.id = ?
      GROUP BY p.id
    `;
    const [rows] = await pool.query(query, [id]);
    if (rows.length === 0) return res.status(404).json({ error: '상품을 찾을 수 없습니다.' });

    res.json(mapProductRow(rows[0], req));
  } catch (error) {
    res.status(500).json({ error: '상품 상세 조회 실패', details: error.message });
  }
});

// 상품 조회수 증가
app.patch('/api/products/:id/views', async (req, res) => {
  try {
    await pool.query('UPDATE products SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT view_count as views FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: '상품을 찾을 수 없습니다.' });
    res.json({ views: rows[0].views });
  } catch (error) {
    res.status(500).json({ error: '상품 조회수 증가 실패' });
  }
});

// 상품 등록 (이미지 포함)
app.post('/api/products', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { sellerId, category, title, price, description, location, images } = req.body;
    if (!sellerId || !category || !title || price === undefined || price === null || !description) {
      return res.status(400).json({ error: '필수 항목을 모두 입력해주세요.' });
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ error: '올바른 가격을 입력해주세요.' });
    }
    if (numericPrice > 999999999999) {
      return res.status(400).json({ error: '가격은 9,999억 원 이하로 입력해주세요.' });
    }

    const [sellers] = await connection.query('SELECT id FROM users WHERE id = ?', [sellerId]);
    if (sellers.length === 0) {
      return res.status(404).json({ error: '판매자 계정 정보를 찾을 수 없습니다. 다시 로그인해주세요.' });
    }

    const [cats] = await connection.query('SELECT id FROM categories WHERE name = ?', [category]);
    if (cats.length === 0) {
      return res.status(400).json({ error: '존재하지 않는 카테고리입니다.' });
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO products (seller_id, category_id, title, price, description, address) VALUES (?, ?, ?, ?, ?, ?)',
      [sellerId, cats[0].id, title, Math.floor(numericPrice), description, location || null]
    );
    const productId = result.insertId;

    if (Array.isArray(images) && images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        const savedUrl = saveImageIfBase64(images[i]);
        if (savedUrl) {
          await connection.query(
            'INSERT INTO product_images (product_id, image_url, order_index) VALUES (?, ?, ?)',
            [productId, savedUrl, i]
          );
        }
      }
    }

    await connection.commit();
    await logActivity(sellerId, 'PRODUCT_CREATE', productId);

    res.status(201).json({ id: String(productId), message: '상품이 등록되었습니다.' });
  } catch (error) {
    await connection.rollback();
    console.error('상품 등록 실패:', error);
    res.status(500).json({ error: '상품 등록 중 오류가 발생했습니다.', details: error.message });
  } finally {
    connection.release();
  }
});

// 상품 상태 변경 (판매중 / 예약중 / 판매완료)
app.patch('/api/products/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId, status } = req.body;
    const statusMap = {
      available: 'ON_SALE',
      ON_SALE: 'ON_SALE',
      reserved: 'RESERVED',
      RESERVED: 'RESERVED',
      sold: 'SOLD_OUT',
      SOLD_OUT: 'SOLD_OUT',
    };
    const dbStatus = statusMap[status];
    if (!dbStatus) return res.status(400).json({ error: '유효하지 않은 상태 값입니다.' });

    const [rows] = await pool.query('SELECT seller_id FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '상품을 찾을 수 없습니다.' });
    if (String(rows[0].seller_id) !== String(sellerId)) {
      return res.status(403).json({ error: '상태 변경 권한이 없습니다.' });
    }

    await pool.query('UPDATE products SET status = ? WHERE id = ?', [dbStatus, id]);
    await logActivity(sellerId, 'PRODUCT_STATUS_CHANGE', id);

    const clientStatus = dbStatus === 'ON_SALE' ? 'available' : dbStatus === 'RESERVED' ? 'reserved' : 'sold';
    res.json({ status: clientStatus, message: '상품 상태가 변경되었습니다.' });
  } catch (error) {
    console.error('상품 상태 변경 실패:', error);
    res.status(500).json({ error: '상품 상태 변경 중 오류가 발생했습니다.' });
  }
});

// 상품 수정
app.put('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId, category, title, price, description, location } = req.body;
    if (!sellerId || !title || price === undefined || !description) {
      return res.status(400).json({ error: '필수 항목을 모두 입력해주세요.' });
    }

    const [rows] = await pool.query('SELECT seller_id FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '상품을 찾을 수 없습니다.' });
    if (String(rows[0].seller_id) !== String(sellerId)) {
      return res.status(403).json({ error: '수정 권한이 없습니다.' });
    }

    let categoryIdClause = '';
    const params = [title, Math.floor(Number(price)), description, location || null];
    if (category) {
      const [cats] = await pool.query('SELECT id FROM categories WHERE name = ?', [category]);
      if (cats.length > 0) {
        categoryIdClause = ', category_id = ?';
        params.push(cats[0].id);
      }
    }
    params.push(id);

    await pool.query(
      `UPDATE products SET title = ?, price = ?, description = ?, address = ?${categoryIdClause} WHERE id = ?`,
      params
    );
    await logActivity(sellerId, 'PRODUCT_UPDATE', id);
    res.json({ message: '상품이 수정되었습니다.' });
  } catch (error) {
    console.error('상품 수정 실패:', error);
    res.status(500).json({ error: '상품 수정 중 오류가 발생했습니다.' });
  }
});

// 상품 삭제
app.delete('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerId } = req.body;
    const [rows] = await pool.query('SELECT seller_id FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '상품을 찾을 수 없습니다.' });
    if (String(rows[0].seller_id) !== String(sellerId)) return res.status(403).json({ error: '권한이 없습니다.' });

    await pool.query('DELETE FROM product_likes WHERE product_id = ?', [id]);
    await pool.query('DELETE FROM product_images WHERE product_id = ?', [id]);
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    await logActivity(sellerId, 'PRODUCT_DELETE', id);

    res.json({ message: '상품이 삭제되었습니다.' });
  } catch (error) {
    res.status(500).json({ error: '상품 삭제 실패' });
  }
});

// 상품 찜 여부 확인
app.get('/api/products/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    if (!userId) return res.json({ isLiked: false });
    const [rows] = await pool.query('SELECT id FROM product_likes WHERE user_id = ? AND product_id = ?', [userId, id]);
    res.json({ isLiked: rows.length > 0 });
  } catch (error) {
    res.status(500).json({ error: '찜 여부 확인 실패' });
  }
});

// 상품 찜 토글
app.post('/api/products/:id/like', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: '사용자 ID가 필요합니다.' });

    await connection.beginTransaction();
    const [existing] = await connection.query('SELECT id FROM product_likes WHERE user_id = ? AND product_id = ?', [userId, id]);

    let isLiked = false;
    if (existing.length > 0) {
      await connection.query('DELETE FROM product_likes WHERE user_id = ? AND product_id = ?', [userId, id]);
      await connection.query('UPDATE products SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?', [id]);
    } else {
      await connection.query('INSERT INTO product_likes (user_id, product_id) VALUES (?, ?)', [userId, id]);
      await connection.query('UPDATE products SET like_count = like_count + 1 WHERE id = ?', [id]);
      isLiked = true;
    }

    const [productRows] = await connection.query('SELECT like_count FROM products WHERE id = ?', [id]);
    await connection.commit();
    res.json({ isLiked, likeCount: productRows[0].like_count });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: '찜하기 처리 중 오류가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

// 커뮤니티 글 목록 조회
app.get('/api/posts', async (req, res) => {
  try {
    const query = `
      SELECT p.id, p.title, p.content, p.board_type as category, p.created_at, p.view_count as views, p.like_count as likes,
        u.id as author_id, u.nickname as author_name, u.address as author_university, u.profile_image_url as author_avatar,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comments
      FROM posts p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT 100
    `;
    const [rows] = await pool.query(query);
    res.json(rows.map((row) => ({
      id: String(row.id),
      title: row.title,
      content: row.content,
      category: row.category === 'FREE' ? '자유게시판' : row.category === 'QUESTION' ? '질문게시판' : '정보게시판',
      author: {
        id: String(row.author_id),
        name: row.author_name,
        university: row.author_university || undefined,
        avatar: formatImageUrl(row.author_avatar, req) || undefined,
      },
      createdAt: row.created_at,
      views: row.views || 0,
      likes: row.likes || 0,
      comments: row.comments || 0,
    })));
  } catch (error) {
    res.status(500).json({ error: '게시글 목록 조회 실패', details: error.message });
  }
});

// 게시글 조회수 증가
app.patch('/api/posts/:id/views', async (req, res) => {
  try {
    await pool.query('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT view_count as views FROM posts WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
    res.json({ views: rows[0].views });
  } catch (error) {
    res.status(500).json({ error: '조회수 증가 실패' });
  }
});

// 단일 게시글 상세 조회
app.get('/api/posts/:id', async (req, res) => {
  try {
    const query = `
      SELECT p.id, p.title, p.content, p.board_type as category, p.created_at, p.view_count as views, p.like_count as likes,
        u.id as author_id, u.nickname as author_name, u.address as author_university, u.profile_image_url as author_avatar,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comments
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `;
    const [rows] = await pool.query(query, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
    const row = rows[0];
    res.json({
      id: String(row.id),
      title: row.title,
      content: row.content,
      category: row.category === 'FREE' ? '자유게시판' : row.category === 'QUESTION' ? '질문게시판' : '정보게시판',
      author: {
        id: String(row.author_id),
        name: row.author_name,
        university: row.author_university || undefined,
        avatar: formatImageUrl(row.author_avatar, req) || undefined,
      },
      createdAt: row.created_at,
      views: row.views || 0,
      likes: row.likes || 0,
      comments: row.comments || 0,
    });
  } catch (error) {
    res.status(500).json({ error: '게시글 상세 조회 실패' });
  }
});

// 게시글 작성
app.post('/api/posts', async (req, res) => {
  try {
    const { userId, boardType, title, content } = req.body;
    if (!userId || !boardType || !title || !content) return res.status(400).json({ error: '모든 필드를 입력해주세요.' });

    const [users] = await pool.query('SELECT id FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '작성자 계정 정보를 찾을 수 없습니다. 다시 로그인해주세요.' });
    }

    const boardTypeMap = { '자유게시판': 'FREE', '질문게시판': 'QUESTION', '정보게시판': 'INFO' };
    const [result] = await pool.query(
      'INSERT INTO posts (user_id, board_type, title, content) VALUES (?, ?, ?, ?)',
      [userId, boardTypeMap[boardType] || 'FREE', title, content]
    );
    await logActivity(userId, 'POST_CREATE', result.insertId);
    res.status(201).json({ id: String(result.insertId), message: '게시글이 작성되었습니다.' });
  } catch (error) {
    console.error('게시글 작성 실패:', error);
    res.status(500).json({ error: '게시글 작성 중 오류가 발생했습니다.', details: error.message });
  }
});

// 게시글 수정
app.put('/api/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, boardType, title, content } = req.body;
    if (!userId || !title || !content) return res.status(400).json({ error: '모든 필드를 입력해주세요.' });

    const [rows] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
    if (String(rows[0].user_id) !== String(userId)) return res.status(403).json({ error: '수정 권한이 없습니다.' });

    const boardTypeMap = { '자유게시판': 'FREE', '질문게시판': 'QUESTION', '정보게시판': 'INFO' };
    await pool.query(
      'UPDATE posts SET title = ?, content = ?, board_type = ? WHERE id = ?',
      [title, content, boardTypeMap[boardType] || 'FREE', id]
    );
    await logActivity(userId, 'POST_UPDATE', id);
    res.json({ message: '게시글이 수정되었습니다.' });
  } catch (error) {
    console.error('게시글 수정 실패:', error);
    res.status(500).json({ error: '게시글 수정 중 오류가 발생했습니다.' });
  }
});

// 게시글 삭제
app.delete('/api/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: '사용자 ID가 필요합니다.' });

    const [rows] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
    if (String(rows[0].user_id) !== String(userId)) return res.status(403).json({ error: '삭제 권한이 없습니다.' });

    await pool.query('DELETE FROM post_likes WHERE post_id = ?', [id]);
    await pool.query('DELETE FROM comments WHERE post_id = ?', [id]);
    await pool.query('DELETE FROM posts WHERE id = ?', [id]);
    await logActivity(userId, 'POST_DELETE', id);
    res.json({ message: '게시글이 삭제되었습니다.' });
  } catch (error) {
    console.error('게시글 삭제 실패:', error);
    res.status(500).json({ error: '게시글 삭제 중 오류가 발생했습니다.' });
  }
});

// 댓글 조회 (좋아요 수 + 현재 사용자 좋아요 여부 포함)
app.get('/api/posts/:id/comments', async (req, res) => {
  try {
    const { userId } = req.query;
    const [rows] = await pool.query(`
      SELECT c.id, c.post_id, c.content, c.created_at,
        u.id as author_id, u.nickname as author_name, u.address as author_university, u.profile_image_url as author_avatar,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) as likes,
        ${userId ? 'EXISTS(SELECT 1 FROM comment_likes cl2 WHERE cl2.comment_id = c.id AND cl2.user_id = ?) as isLiked' : '0 as isLiked'}
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `, userId ? [userId, req.params.id] : [req.params.id]);

    res.json(rows.map((row) => ({
      id: String(row.id),
      postId: String(row.post_id),
      content: row.content,
      author: {
        id: String(row.author_id),
        name: row.author_name,
        university: row.author_university || undefined,
        avatar: formatImageUrl(row.author_avatar, req) || undefined,
      },
      createdAt: row.created_at,
      likes: Number(row.likes || 0),
      isLiked: Boolean(row.isLiked),
    })));
  } catch (error) {
    res.status(500).json({ error: '댓글 조회 실패' });
  }
});

// 댓글 작성
app.post('/api/posts/:id/comments', async (req, res) => {
  try {
    const { userId, content } = req.body;
    if (!userId || !content) return res.status(400).json({ error: '내용을 입력해주세요.' });
    const [result] = await pool.query(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [req.params.id, userId, content]
    );
    await logActivity(userId, 'COMMENT_CREATE', result.insertId);
    const [rows] = await pool.query(`
      SELECT c.id, c.post_id, c.content, c.created_at,
        u.id as author_id, u.nickname as author_name, u.address as author_university, u.profile_image_url as author_avatar
      FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?
    `, [result.insertId]);
    const row = rows[0];
    res.status(201).json({
      id: String(row.id),
      postId: String(row.post_id),
      content: row.content,
      author: {
        id: String(row.author_id),
        name: row.author_name,
        university: row.author_university || undefined,
        avatar: formatImageUrl(row.author_avatar, req) || undefined,
      },
      createdAt: row.created_at,
      likes: 0,
      isLiked: false,
    });
  } catch (error) {
    console.error('댓글 작성 실패:', error);
    res.status(500).json({ error: '댓글 작성 중 오류가 발생했습니다.' });
  }
});

// 댓글 삭제
app.delete('/api/comments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.body?.userId || req.query?.userId;
    if (!userId) return res.status(400).json({ error: '사용자 ID가 필요합니다.' });

    const [rows] = await pool.query('SELECT user_id FROM comments WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: '댓글을 찾을 수 없습니다.' });
    if (String(rows[0].user_id) !== String(userId)) return res.status(403).json({ error: '삭제 권한이 없습니다.' });

    await pool.query('DELETE FROM comments WHERE id = ?', [id]);
    await logActivity(userId, 'COMMENT_DELETE', id);
    res.json({ message: '댓글이 삭제되었습니다.' });
  } catch (error) {
    console.error('댓글 삭제 실패:', error);
    res.status(500).json({ error: '댓글 삭제 중 오류가 발생했습니다.' });
  }
});

// 댓글 좋아요 토글
app.post('/api/comments/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: '사용자 ID가 필요합니다.' });

    const [existing] = await pool.query(
      'SELECT id FROM comment_likes WHERE user_id = ? AND comment_id = ?',
      [userId, id]
    );

    let isLiked = false;
    if (existing.length > 0) {
      await pool.query('DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?', [userId, id]);
    } else {
      await pool.query('INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)', [userId, id]);
      isLiked = true;
    }

    const [[{ likeCount }]] = await pool.query(
      'SELECT COUNT(*) as likeCount FROM comment_likes WHERE comment_id = ?',
      [id]
    );
    res.json({ isLiked, likeCount: Number(likeCount) });
  } catch (error) {
    console.error('댓글 좋아요 처리 실패:', error);
    res.status(500).json({ error: '댓글 좋아요 처리 중 오류가 발생했습니다.' });
  }
});

// 게시글 좋아요 여부 확인
app.get('/api/posts/:id/like', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.json({ isLiked: false });
    const [rows] = await pool.query('SELECT id FROM post_likes WHERE user_id = ? AND post_id = ?', [userId, req.params.id]);
    res.json({ isLiked: rows.length > 0 });
  } catch (error) {
    res.status(500).json({ error: '좋아요 여부 확인 실패' });
  }
});

// 게시글 좋아요 토글
app.post('/api/posts/:id/like', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: '사용자 ID가 필요합니다.' });

    await connection.beginTransaction();
    const [existing] = await connection.query('SELECT id FROM post_likes WHERE user_id = ? AND post_id = ?', [userId, id]);

    let isLiked = false;
    if (existing.length > 0) {
      await connection.query('DELETE FROM post_likes WHERE user_id = ? AND post_id = ?', [userId, id]);
      await connection.query('UPDATE posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?', [id]);
    } else {
      await connection.query('INSERT INTO post_likes (user_id, post_id) VALUES (?, ?)', [userId, id]);
      await connection.query('UPDATE posts SET like_count = like_count + 1 WHERE id = ?', [id]);
      isLiked = true;
    }
    const [postRows] = await connection.query('SELECT like_count FROM posts WHERE id = ?', [id]);
    await connection.commit();
    res.json({ isLiked, likeCount: postRows[0].like_count });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: '좋아요 처리 중 오류가 발생했습니다.' });
  } finally {
    connection.release();
  }
});

// 유저 리뷰 조회
app.get('/api/users/:userId/reviews', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.id, r.product_id, r.rating, r.content, r.created_at, p.title as productTitle,
        reviewer.id as reviewer_id, reviewer.nickname as reviewer_name, reviewer.address as reviewer_university,
        reviewee.id as reviewee_id, reviewee.nickname as reviewee_name
      FROM reviews r
      JOIN users reviewer ON r.reviewer_id = reviewer.id
      JOIN users reviewee ON r.reviewee_id = reviewee.id
      JOIN products p ON r.product_id = p.id
      WHERE r.reviewee_id = ?
      ORDER BY r.created_at DESC
    `, [req.params.userId]);
    res.json(rows.map((row) => ({
      id: String(row.id),
      reviewerId: String(row.reviewer_id),
      reviewerName: row.reviewer_name,
      reviewerUniversity: row.reviewer_university || undefined,
      revieweeId: String(row.reviewee_id),
      revieweeName: row.reviewee_name,
      rating: Number(row.rating),
      content: row.content,
      productTitle: row.productTitle,
      createdAt: row.created_at,
      tradeType: 'buyer',
    })));
  } catch (error) {
    res.status(500).json({ error: '리뷰 조회 실패' });
  }
});

// 리뷰 작성
app.post('/api/reviews', async (req, res) => {
  try {
    const { reviewerId, revieweeName, productTitle, rating, content } = req.body;
    if (!reviewerId || !revieweeName || !productTitle || !rating || !content) {
      return res.status(400).json({ error: '모든 필드를 입력해주세요.' });
    }
    const [users] = await pool.query('SELECT id FROM users WHERE nickname = ?', [revieweeName]);
    if (users.length === 0) return res.status(404).json({ error: '거래 상대방을 찾을 수 없습니다.' });
    const revieweeId = users[0].id;
    const [products] = await pool.query(
      'SELECT id FROM products WHERE title LIKE ? AND (seller_id = ? OR seller_id = ?) LIMIT 1',
      [`%${productTitle}%`, reviewerId, revieweeId]
    );
    if (products.length === 0) return res.status(404).json({ error: '해당하는 상품을 찾을 수 없습니다.' });
    const [result] = await pool.query(
      'INSERT INTO reviews (product_id, reviewer_id, reviewee_id, rating, content) VALUES (?, ?, ?, ?, ?)',
      [products[0].id, reviewerId, revieweeId, rating, content]
    );
    res.status(201).json({ id: String(result.insertId), revieweeId: String(revieweeId), message: '리뷰가 작성되었습니다.' });
  } catch (error) {
    console.error('리뷰 작성 실패:', error);
    res.status(500).json({ error: '리뷰 작성 중 오류가 발생했습니다.' });
  }
});

// 신고 접수
app.post('/api/reports', async (req, res) => {
  try {
    const { reporterId, reportedUserId, postId, commentId, productId, reason } = req.body;
    if (!reporterId || !reason) return res.status(400).json({ error: '필수 항목을 입력해주세요.' });
    const [result] = await pool.query(
      'INSERT INTO reports (reporter_id, reported_user_id, post_id, comment_id, product_id, reason) VALUES (?, ?, ?, ?, ?, ?)',
      [reporterId, reportedUserId || null, postId || null, commentId || null, productId || null, reason]
    );
    if (reportedUserId) {
      await pool.query('UPDATE users SET report_count = report_count + 1 WHERE id = ?', [reportedUserId]);
    }
    await logActivity(reporterId, 'REPORT_SUBMIT', result.insertId);
    res.status(201).json({ id: String(result.insertId), message: '신고가 접수되었습니다.' });
  } catch (error) {
    console.error('신고 접수 실패:', error);
    res.status(500).json({ error: '신고 접수 중 오류가 발생했습니다.' });
  }
});

// 공개 프로필 조회
app.get('/api/users/:userId/profile', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, login_id, nickname as name, email, address as university, profile_image_url as avatar, is_school_verified as isUniversityVerified, status FROM users WHERE id = ?',
      [req.params.userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: '사용자를 찾을 수 없습니다.' });
    const user = rows[0];
    res.json({
      id: String(user.id),
      name: user.name,
      email: user.email,
      university: user.university || undefined,
      avatar: formatImageUrl(user.avatar, req) || undefined,
      isUniversityVerified: Boolean(user.isUniversityVerified),
      role: user.login_id === 'admin' ? 'admin' : 'user',
      status: user.status,
    });
  } catch (error) {
    res.status(500).json({ error: '프로필 조회 실패' });
  }
});

// 프로필 정보 수정 (닉네임 등)
const handleUpdateProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, avatar, university } = req.body;

    if (!userId) {
      return res.status(400).json({ error: '사용자 ID가 필요합니다.' });
    }

    const [existingUsers] = await pool.query('SELECT id, login_id, nickname FROM users WHERE id = ?', [userId]);
    if (existingUsers.length === 0) {
      return res.status(404).json({ error: '사용자를 찾을 수 없습니다.' });
    }

    const updates = [];
    const params = [];

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ error: '이름(닉네임)을 입력해주세요.' });
      }

      const [duplicate] = await pool.query(
        'SELECT id FROM users WHERE nickname = ? AND id != ?',
        [trimmedName, userId]
      );
      if (duplicate.length > 0) {
        return res.status(409).json({ error: '이미 사용 중인 닉네임입니다.' });
      }

      updates.push('nickname = ?');
      params.push(trimmedName);
    }

    if (avatar !== undefined) {
      updates.push('profile_image_url = ?');
      params.push(saveImageIfBase64(avatar) || avatar);
    }

    if (university !== undefined) {
      updates.push('address = ?');
      params.push(university);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: '수정할 정보가 제공되지 않았습니다.' });
    }

    params.push(userId);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    const [rows] = await pool.query(
      'SELECT id, nickname as name, email, address as university, profile_image_url as avatar, is_school_verified as isUniversityVerified, login_id FROM users WHERE id = ?',
      [userId]
    );

    const updatedUser = rows[0];
    res.json({
      id: String(updatedUser.id),
      name: updatedUser.name,
      email: updatedUser.email,
      university: updatedUser.university || undefined,
      isUniversityVerified: Boolean(updatedUser.isUniversityVerified),
      avatar: formatImageUrl(updatedUser.avatar, req) || undefined,
      role: updatedUser.login_id === 'admin' ? 'admin' : 'user',
      message: '프로필이 성공적으로 변경되었습니다.',
    });
  } catch (error) {
    console.error('프로필 수정 중 오류:', error);
    res.status(500).json({ error: '프로필 수정 중 오류가 발생했습니다.' });
  }
};

app.put('/api/users/:userId/profile', handleUpdateProfile);
app.put('/api/users/:userId', handleUpdateProfile);

// 회원 탈퇴
app.delete('/api/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const [rows] = await pool.query('SELECT id, login_id FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) return res.status(404).json({ error: '사용자를 찾을 수 없습니다.' });
    if (rows[0].login_id === 'admin') {
      return res.status(403).json({ error: '관리자 계정은 탈퇴할 수 없습니다.' });
    }
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ message: '계정이 성공적으로 탈퇴되었습니다.' });
  } catch (error) {
    console.error('회원 탈퇴 실패:', error);
    res.status(500).json({ error: '회원 탈퇴 중 오류가 발생했습니다.' });
  }
});

// 대학 인증 (학교명도 DB address 컬럼에 함께 저장)
app.post('/api/users/:userId/verify', async (req, res) => {
  try {
    const { university } = req.body || {};
    if (university) {
      await pool.query('UPDATE users SET is_school_verified = 1, address = ? WHERE id = ?', [
        university,
        req.params.userId,
      ]);
    } else {
      await pool.query('UPDATE users SET is_school_verified = 1 WHERE id = ?', [req.params.userId]);
    }
    await logActivity(req.params.userId, 'VERIFY_SCHOOL', req.params.userId);
    res.json({ message: '학교 인증이 완료되었습니다.', university });
  } catch (error) {
    console.error('학교 인증 오류:', error);
    res.status(500).json({ error: '학교 인증 중 오류가 발생했습니다.' });
  }
});

// 로그인
app.post('/api/auth/login', async (req, res) => {
  try {
    const { loginId, password } = req.body;
    if (!loginId || !password) return res.status(400).json({ error: '아이디와 비밀번호를 모두 입력해주세요.' });
    const [rows] = await pool.query(
      'SELECT id, email, login_id, password, nickname, profile_image_url, address, is_school_verified, status FROM users WHERE login_id = ?',
      [loginId]
    );
    if (rows.length === 0) return res.status(401).json({ error: '존재하지 않는 계정입니다.' });
    const user = rows[0];
    if (user.password !== password) return res.status(401).json({ error: '비밀번호가 일치하지 않습니다.' });
    if (user.status === 'SUSPENDED') return res.status(403).json({ error: '정지된 계정입니다. 관리자에게 문의하세요.' });

    await logActivity(user.id, 'LOGIN', user.id);

    res.json({
      id: String(user.id),
      name: user.nickname,
      email: user.email,
      university: user.address || undefined,
      isUniversityVerified: Boolean(user.is_school_verified),
      avatar: formatImageUrl(user.profile_image_url, req) || undefined,
      role: user.login_id === 'admin' ? 'admin' : 'user',
    });
  } catch (error) {
    console.error('로그인 실패:', error);
    res.status(500).json({ error: '로그인 처리 중 오류가 발생했습니다.' });
  }
});

// 회원가입
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, loginId, email, password } = req.body;
    if (!name || !loginId || !email || !password) return res.status(400).json({ error: '모든 필드를 입력해주세요.' });
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE login_id = ? OR email = ? OR nickname = ?',
      [loginId, email, name]
    );
    if (existing.length > 0) return res.status(409).json({ error: '이미 사용 중인 아이디, 이메일 또는 닉네임입니다.' });
    const [result] = await pool.query(
      'INSERT INTO users (email, login_id, password, nickname) VALUES (?, ?, ?, ?)',
      [email, loginId, password, name]
    );
    await logActivity(result.insertId, 'SIGNUP', result.insertId);
    res.status(201).json({ id: String(result.insertId), name, email, isUniversityVerified: false, role: 'user' });
  } catch (error) {
    console.error('회원가입 실패:', error);
    res.status(500).json({ error: '회원가입 처리 중 오류가 발생했습니다.' });
  }
});

// 비밀번호 변경
app.put('/api/auth/password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (!userId || !currentPassword || !newPassword) return res.status(400).json({ error: '모든 필드를 입력해주세요.' });
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) return res.status(404).json({ error: '사용자를 찾을 수 없습니다.' });
    if (rows[0].password !== currentPassword) return res.status(401).json({ error: '현재 비밀번호가 일치하지 않습니다.' });
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [newPassword, userId]);
    res.json({ message: '비밀번호가 변경되었습니다.' });
  } catch (error) {
    console.error('비밀번호 변경 실패:', error);
    res.status(500).json({ error: '비밀번호 변경 중 오류가 발생했습니다.' });
  }
});

// 채팅방 목록 조회
app.get('/api/chat/rooms', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId가 필요합니다.' });
    const [rows] = await pool.query(`
      SELECT cr.id, cr.updated_at as lastMessageTime, cr.product_id as productId,
        p.title as productTitle, pi.image_url as productImage, p.status as transactionStatus,
        u.id as partnerId, u.nickname as partnerName, u.profile_image_url as partnerAvatar, u.address as partnerUniversity,
        (SELECT content FROM chat_messages cm WHERE cm.chat_room_id = cr.id ORDER BY cm.created_at DESC LIMIT 1) as lastMessage,
        (SELECT COUNT(*) FROM chat_messages cm WHERE cm.chat_room_id = cr.id AND cm.sender_id != ? AND cm.is_read = 0) as unreadCount
      FROM chat_rooms cr
      JOIN chat_room_participants crp ON cr.id = crp.chat_room_id
      JOIN chat_room_participants partner_crp ON cr.id = partner_crp.chat_room_id AND partner_crp.user_id != ?
      JOIN users u ON partner_crp.user_id = u.id
      LEFT JOIN products p ON cr.product_id = p.id
      LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.order_index = 0
      WHERE crp.user_id = ?
      ORDER BY cr.updated_at DESC
    `, [userId, userId, userId]);

    res.json(rows.map((row) => ({
      id: String(row.id),
      partnerId: String(row.partnerId),
      partnerName: row.partnerName,
      partnerUniversity: row.partnerUniversity || undefined,
      lastMessage: row.lastMessage || '',
      lastMessageTime: row.lastMessageTime,
      unreadCount: Number(row.unreadCount),
      productId: row.productId ? String(row.productId) : undefined,
      productTitle: row.productTitle || undefined,
      partnerAvatar: formatImageUrl(row.partnerAvatar, req) || undefined,
      productImage: formatImageUrl(row.productImage, req) || undefined,
      transactionStatus: row.productId
        ? row.transactionStatus === 'ON_SALE'
          ? '판매중'
          : row.transactionStatus === 'RESERVED'
            ? '예약중'
            : '판매완료'
        : undefined,
    })));
  } catch (error) {
    res.status(500).json({ error: '채팅방 목록 조회 실패' });
  }
});

// 채팅 메시지 조회
app.get('/api/chat/rooms/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    if (userId) {
      await pool.query('UPDATE chat_messages SET is_read = 1 WHERE chat_room_id = ? AND sender_id != ?', [id, userId]);
    }
    const [rows] = await pool.query(
      'SELECT id, sender_id, content, created_at, is_read FROM chat_messages WHERE chat_room_id = ? ORDER BY created_at ASC',
      [id]
    );
    res.json(rows.map((row) => ({
      id: String(row.id),
      senderId: String(row.sender_id),
      content: row.content,
      timestamp: row.created_at,
      isRead: Boolean(row.is_read),
    })));
  } catch (error) {
    res.status(500).json({ error: '메시지 조회 실패' });
  }
});

// 두 사용자 간 기존 채팅방 검색 헬퍼
async function findExistingChatRoom(connection, userA, userB, productId) {
  const [rows] = await connection.query(
    `SELECT cr.id
     FROM chat_rooms cr
     JOIN chat_room_participants p1 ON cr.id = p1.chat_room_id AND p1.user_id = ?
     JOIN chat_room_participants p2 ON cr.id = p2.chat_room_id AND p2.user_id = ?
     ${productId ? 'WHERE cr.product_id = ?' : ''}
     ORDER BY cr.updated_at DESC
     LIMIT 1`,
    productId ? [userA, userB, productId] : [userA, userB]
  );
  return rows.length > 0 ? String(rows[0].id) : null;
}

// 채팅 메시지 전송 (REST)
app.post('/api/chat/messages', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    let { roomId, senderId, receiverId, productId, content } = req.body;
    if (!senderId || !content) return res.status(400).json({ error: '필수 항목 누락' });
    await connection.beginTransaction();

    if (!roomId || String(roomId).startsWith('new_')) {
      const existingId = receiverId
        ? await findExistingChatRoom(connection, senderId, receiverId, productId || null)
        : null;
      if (existingId) {
        roomId = existingId;
      } else {
        const [roomRes] = await connection.query('INSERT INTO chat_rooms (product_id) VALUES (?)', [productId || null]);
        roomId = String(roomRes.insertId);
        await connection.query(
          'INSERT INTO chat_room_participants (chat_room_id, user_id) VALUES (?, ?), (?, ?)',
          [roomId, senderId, roomId, receiverId]
        );
      }
    }

    const [msgRes] = await connection.query(
      'INSERT INTO chat_messages (chat_room_id, sender_id, content) VALUES (?, ?, ?)',
      [roomId, senderId, content]
    );
    await connection.query('UPDATE chat_rooms SET updated_at = NOW() WHERE id = ?', [roomId]);
    await connection.commit();
    await logActivity(senderId, 'CHAT_SEND', roomId);

    const messageObj = {
      id: String(msgRes.insertId),
      roomId: String(roomId),
      senderId: String(senderId),
      content,
      timestamp: new Date().toISOString(),
      isRead: false,
    };
    io.emit('receiveMessage', messageObj);

    res.status(201).json(messageObj);
  } catch (error) {
    await connection.rollback();
    console.error('메시지 전송 실패:', error);
    res.status(500).json({ error: '메시지 전송 실패' });
  } finally {
    connection.release();
  }
});

// 채팅방 나가기
app.delete('/api/chat/rooms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.query.userId || req.body?.userId;
    if (!userId) return res.status(400).json({ error: 'userId가 필요합니다.' });
    await pool.query('DELETE FROM chat_room_participants WHERE chat_room_id = ? AND user_id = ?', [id, userId]);
    const [remaining] = await pool.query('SELECT COUNT(*) as cnt FROM chat_room_participants WHERE chat_room_id = ?', [id]);
    if (remaining[0].cnt === 0) {
      await pool.query('DELETE FROM chat_messages WHERE chat_room_id = ?', [id]);
      await pool.query('DELETE FROM chat_rooms WHERE id = ?', [id]);
    }
    res.json({ message: '채팅방을 나갔습니다.' });
  } catch (error) {
    res.status(500).json({ error: '채팅방 나가기 실패' });
  }
});

// 유저 찜 목록 조회
app.get('/api/users/:userId/likes', async (req, res) => {
  try {
    const { userId } = req.params;
    const query = `
      SELECT p.id, p.title, p.price, p.description, c.name as category, p.status, p.created_at,
        p.address as location, p.view_count as views, p.like_count as likes,
        u.id as seller_id, u.nickname as seller_name, u.address as seller_university,
        u.profile_image_url as seller_avatar, u.is_school_verified,
        GROUP_CONCAT(pi.image_url ORDER BY pi.order_index ASC) as images
      FROM product_likes pl
      JOIN products p ON pl.product_id = p.id
      JOIN users u ON p.seller_id = u.id
      JOIN categories c ON p.category_id = c.id
      LEFT JOIN product_images pi ON pi.product_id = p.id
      WHERE pl.user_id = ?
      GROUP BY p.id
      ORDER BY pl.created_at DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    res.json(rows.map((row) => mapProductRow(row, req)));
  } catch (error) {
    console.error('찜 목록 조회 실패:', error);
    res.status(500).json({ error: '찜 목록을 불러오지 못했습니다.', details: error.message });
  }
});

// 유저 작성 게시글 조회
app.get('/api/users/:userId/posts', async (req, res) => {
  try {
    const { userId } = req.params;
    const query = `
      SELECT p.id, p.title, p.content, p.board_type as category, p.created_at, p.view_count as views, p.like_count as likes,
        u.id as author_id, u.nickname as author_name, u.address as author_university, u.profile_image_url as author_avatar,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comments
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    res.json(rows.map((row) => ({
      id: String(row.id),
      title: row.title,
      content: row.content,
      category: row.category === 'FREE' ? '자유게시판' : row.category === 'QUESTION' ? '질문게시판' : '정보게시판',
      author: {
        id: String(row.author_id),
        name: row.author_name,
        university: row.author_university || undefined,
        avatar: formatImageUrl(row.author_avatar, req) || undefined,
      },
      createdAt: row.created_at,
      views: row.views || 0,
      likes: row.likes || 0,
      comments: row.comments || 0,
    })));
  } catch (error) {
    console.error('작성 게시글 조회 실패:', error);
    res.status(500).json({ error: '작성 게시글을 불러오지 못했습니다.', details: error.message });
  }
});

// 공지사항 목록 조회
app.get('/api/notices', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, content, is_important as isImportant, created_at as createdAt FROM notices ORDER BY is_important DESC, created_at DESC'
    );
    res.json(rows.map((r) => ({
      id: String(r.id),
      title: r.title,
      content: r.content,
      isImportant: Boolean(r.isImportant),
      createdAt: r.createdAt,
    })));
  } catch (error) {
    console.error('공지사항 조회 실패:', error);
    res.status(500).json({ error: '공지사항을 불러오지 못했습니다.' });
  }
});

// 공지사항 작성 (관리자)
app.post('/api/notices', async (req, res) => {
  try {
    const { title, content, isImportant } = req.body;
    if (!title || !content) return res.status(400).json({ error: '제목과 내용을 모두 입력해주세요.' });

    const [admins] = await pool.query('SELECT id FROM admins ORDER BY id ASC LIMIT 1');
    let adminId;
    if (admins.length > 0) {
      adminId = admins[0].id;
    } else {
      const [ins] = await pool.query("INSERT INTO admins (login_id, password, name) VALUES ('admin', '1234', '관리자')");
      adminId = ins.insertId;
    }

    const [result] = await pool.query(
      'INSERT INTO notices (admin_id, title, content, is_important) VALUES (?, ?, ?, ?)',
      [adminId, title.trim(), content.trim(), isImportant ? 1 : 0]
    );
    const [rows] = await pool.query(
      'SELECT id, title, content, is_important as isImportant, created_at as createdAt FROM notices WHERE id = ?',
      [result.insertId]
    );
    const created = rows[0];
    res.status(201).json({
      id: String(created.id),
      title: created.title,
      content: created.content,
      isImportant: Boolean(created.isImportant),
      createdAt: created.createdAt,
    });
  } catch (error) {
    console.error('공지사항 등록 실패:', error);
    res.status(500).json({ error: '공지사항 등록 중 오류가 발생했습니다.' });
  }
});

// 공지사항 삭제 (관리자)
app.delete('/api/notices/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM notices WHERE id = ?', [req.params.id]);
    res.json({ message: '공지사항이 삭제되었습니다.' });
  } catch (error) {
    res.status(500).json({ error: '공지사항 삭제 실패' });
  }
});

// 1:1 문의 목록 조회
app.get('/api/inquiries', async (req, res) => {
  try {
    const { userId, email } = req.query;
    let query = 'SELECT id, user_id as userId, name, email, category, subject, message, status, reply, created_at as createdAt FROM inquiries';
    const params = [];
    if (userId && email) {
      query += ' WHERE user_id = ? OR email = ?';
      params.push(userId, email);
    } else if (userId) {
      query += ' WHERE user_id = ?';
      params.push(userId);
    } else if (email) {
      query += ' WHERE email = ?';
      params.push(email);
    }
    query += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows.map((r) => ({ ...r, id: String(r.id), userId: r.userId ? String(r.userId) : undefined })));
  } catch (error) {
    console.error('문의 목록 조회 실패:', error);
    res.status(500).json({ error: '문의 내역을 불러오지 못했습니다.' });
  }
});

// 1:1 문의 등록
app.post('/api/inquiries', async (req, res) => {
  try {
    const { userId, name, email, category, subject, message } = req.body;
    if (!name || !email || !category || !subject || !message) {
      return res.status(400).json({ error: '모든 필수 항목을 입력해주세요.' });
    }
    let validUserId = null;
    if (userId) {
      const [u] = await pool.query('SELECT id FROM users WHERE id = ?', [userId]);
      if (u.length > 0) validUserId = u[0].id;
    }
    const [result] = await pool.query(
      'INSERT INTO inquiries (user_id, name, email, category, subject, message) VALUES (?, ?, ?, ?, ?, ?)',
      [validUserId, name, email, category, subject, message]
    );
    const [rows] = await pool.query(
      'SELECT id, user_id as userId, name, email, category, subject, message, status, reply, created_at as createdAt FROM inquiries WHERE id = ?',
      [result.insertId]
    );
    const created = rows[0];
    res.status(201).json({ ...created, id: String(created.id), userId: created.userId ? String(created.userId) : undefined });
  } catch (error) {
    console.error('문의 등록 실패:', error);
    res.status(500).json({ error: '문의 등록 중 오류가 발생했습니다.' });
  }
});

// 관리자 1:1 문의 답변 등록
app.put('/api/inquiries/:id/reply', async (req, res) => {
  try {
    const { reply } = req.body;
    if (!reply || !String(reply).trim()) {
      return res.status(400).json({ error: '답변을 입력해주세요.' });
    }
    await pool.query("UPDATE inquiries SET reply = ?, status = 'replied' WHERE id = ?", [reply.trim(), req.params.id]);
    res.json({ message: '답변이 등록되었습니다.' });
  } catch (error) {
    console.error('문의 답변 등록 실패:', error);
    res.status(500).json({ error: '문의 답변 등록 중 오류가 발생했습니다.' });
  }
});

// 관리자 통계
app.get('/api/admin/stats', async (req, res) => {
  try {
    const [[{ users }]] = await pool.query('SELECT COUNT(*) as users FROM users');
    const [[{ posts }]] = await pool.query('SELECT COUNT(*) as posts FROM posts');
    const [[{ products }]] = await pool.query('SELECT COUNT(*) as products FROM products');
    const [[{ reports }]] = await pool.query('SELECT COUNT(*) as reports FROM reports WHERE status="PENDING"');
    res.json({ users, posts, products, reports });
  } catch (error) {
    res.status(500).json({ error: '통계 조회 실패' });
  }
});

// 관리자 사용자 목록
app.get('/api/admin/users', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, login_id, nickname as name, email, profile_image_url, is_school_verified, status, report_count, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows.map((r) => ({
      ...r,
      id: String(r.id),
      profile_image_url: formatImageUrl(r.profile_image_url, req) || undefined,
      isUniversityVerified: Boolean(r.is_school_verified),
    })));
  } catch (error) {
    res.status(500).json({ error: '사용자 목록 조회 실패' });
  }
});

// 관리자 사용자 정보 수정 및 상태(정지/활성) 변경
app.put('/api/admin/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, status } = req.body;
    let dbStatus = undefined;
    if (status === 'suspended' || status === 'SUSPENDED' || status === 'banned') {
      dbStatus = 'SUSPENDED';
    } else if (status === 'active' || status === 'NORMAL') {
      dbStatus = 'NORMAL';
    }

    const updates = [];
    const params = [];
    if (name) { updates.push('nickname = ?'); params.push(name); }
    if (email) { updates.push('email = ?'); params.push(email); }
    if (dbStatus !== undefined) { updates.push('status = ?'); params.push(dbStatus); }

    if (updates.length === 0) {
      return res.status(400).json({ error: '수정할 데이터가 없습니다.' });
    }
    params.push(id);

    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ message: '사용자 정보가 성공적으로 수정되었습니다.' });
  } catch (error) {
    console.error('사용자 수정 실패:', error);
    res.status(500).json({ error: '사용자 수정 중 오류가 발생했습니다.' });
  }
});

// 관리자 신고 목록
app.get('/api/admin/reports', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.id, r.reason as content, r.status, r.created_at as createdAt,
        u1.nickname as reporterName, u2.nickname as reportedName,
        IF(r.post_id IS NOT NULL, '게시글', IF(r.comment_id IS NOT NULL, '댓글', IF(r.product_id IS NOT NULL, '상품', '사용자'))) as type
      FROM reports r
      JOIN users u1 ON r.reporter_id = u1.id
      LEFT JOIN users u2 ON r.reported_user_id = u2.id
      ORDER BY r.created_at DESC
    `);
    res.json(rows.map((r) => ({
      id: String(r.id),
      type: r.type,
      reporterName: r.reporterName,
      reportedName: r.reportedName || '알 수 없음',
      content: r.content,
      status: r.status,
      createdAt: r.createdAt,
    })));
  } catch (error) {
    res.status(500).json({ error: '신고 목록 조회 실패' });
  }
});

// 관리자 신고 상태 변경 (처리 완료 / 반려)
app.put('/api/admin/reports/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminUserId } = req.body;
    const statusMap = {
      resolved: 'RESOLVED',
      RESOLVED: 'RESOLVED',
      dismissed: 'DISMISSED',
      DISMISSED: 'DISMISSED',
      pending: 'PENDING',
      PENDING: 'PENDING',
    };
    const dbStatus = statusMap[status];
    if (!dbStatus) return res.status(400).json({ error: '유효하지 않은 상태 값입니다.' });

    await pool.query('UPDATE reports SET status = ? WHERE id = ?', [dbStatus, id]);
    await logActivity(adminUserId || null, 'REPORT_PROCESS', id);
    res.json({ message: '신고 상태가 업데이트되었습니다.', status: dbStatus });
  } catch (error) {
    console.error('신고 상태 변경 실패:', error);
    res.status(500).json({ error: '신고 상태 변경 중 오류가 발생했습니다.' });
  }
});

// 관리자 시스템 활동 로그 조회
app.get('/api/admin/logs', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT a.id, a.action_type, a.target_id, a.created_at, u.nickname as user_name, u.email as user_email
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 20
    `);

    const actionLabels = {
      SIGNUP: { type: 'user', severity: 'info', label: '신규 회원가입' },
      LOGIN: { type: 'login', severity: 'info', label: '로그인' },
      LOGOUT: { type: 'login', severity: 'info', label: '로그아웃' },
      VERIFY_SCHOOL: { type: 'user', severity: 'info', label: '대학 인증 완료' },
      POST_CREATE: { type: 'post', severity: 'info', label: '게시글 작성' },
      POST_UPDATE: { type: 'post', severity: 'info', label: '게시글 수정' },
      POST_DELETE: { type: 'post', severity: 'warning', label: '게시글 삭제' },
      COMMENT_CREATE: { type: 'post', severity: 'info', label: '댓글 작성' },
      COMMENT_DELETE: { type: 'post', severity: 'warning', label: '댓글 삭제' },
      PRODUCT_CREATE: { type: 'trade', severity: 'info', label: '새 상품 등록' },
      PRODUCT_UPDATE: { type: 'trade', severity: 'info', label: '상품 정보 수정' },
      PRODUCT_DELETE: { type: 'trade', severity: 'warning', label: '상품 삭제' },
      PRODUCT_STATUS_CHANGE: { type: 'trade', severity: 'info', label: '상품 거래 상태 변경' },
      CHAT_SEND: { type: 'trade', severity: 'info', label: '채팅 메시지 전송' },
      REPORT_SUBMIT: { type: 'report', severity: 'warning', label: '신고 접수' },
      REPORT_PROCESS: { type: 'report', severity: 'info', label: '신고 처리' },
    };

    res.json(rows.map((r) => {
      const meta = actionLabels[r.action_type] || { type: 'login', severity: 'info', label: r.action_type };
      const actor = r.user_name ? `${r.user_name}(${r.user_email || ''})` : '시스템';
      const targetText = r.target_id ? ` [ID: ${r.target_id}]` : '';
      return {
        id: String(r.id),
        type: meta.type,
        severity: meta.severity,
        message: `${meta.label}: ${actor}${targetText}`,
        timestamp: r.created_at,
      };
    }));
  } catch (error) {
    console.error('활동 로그 조회 실패:', error);
    res.status(500).json({ error: '활동 로그 조회 실패' });
  }
});

// 존재하지 않는 API 엔드포인트 처리
app.use('/api/{*path}', (req, res) => {
  res.status(404).json({ error: '존재하지 않는 API 엔드포인트입니다.' });
});

// 글로벌 에러 핸들러
app.use((err, req, res, _next) => {
  console.error('[서버 에러]', err.stack || err);
  res.status(err.status || 500).json({
    error: '서버 내부 오류가 발생했습니다.',
    ...(process.env.NODE_ENV !== 'production' && { details: err.message }),
  });
});

// Socket.IO
io.on('connection', (socket) => {
  console.log('유저 접속:', socket.id);

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
  });

  socket.on('leaveRoom', (roomId) => {
    socket.leave(roomId);
  });

  socket.on('sendMessage', async (data) => {
    try {
      let { roomId, senderId, receiverId, productId, content } = data;

      if (!roomId || String(roomId).startsWith('new_')) {
        const connection = await pool.getConnection();
        try {
          const existingId = receiverId
            ? await findExistingChatRoom(connection, senderId, receiverId, productId || null)
            : null;
          if (existingId) {
            roomId = existingId;
          } else {
            const [roomRes] = await connection.query('INSERT INTO chat_rooms (product_id) VALUES (?)', [productId || null]);
            roomId = String(roomRes.insertId);
            await connection.query(
              'INSERT INTO chat_room_participants (chat_room_id, user_id) VALUES (?, ?), (?, ?)',
              [roomId, senderId, roomId, receiverId]
            );
          }
        } finally {
          connection.release();
        }
        socket.join(roomId);
      }

      const [result] = await pool.query(
        'INSERT INTO chat_messages (chat_room_id, sender_id, content) VALUES (?, ?, ?)',
        [roomId, senderId, content]
      );
      await pool.query('UPDATE chat_rooms SET updated_at = NOW() WHERE id = ?', [roomId]);

      const message = {
        id: String(result.insertId),
        roomId: String(roomId),
        senderId: String(senderId),
        content,
        timestamp: new Date().toISOString(),
        isRead: false,
      };

      io.emit('receiveMessage', message);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('disconnect', () => {
    console.log('연결 종료');
  });
});

// Graceful Shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n[${signal}] 서버를 종료합니다...`);
  server.close(async () => {
    try {
      await pool.end();
      console.log('[OK] 데이터베이스 연결 풀이 정리되었습니다.');
    } catch (err) {
      console.error('[에러] DB 연결 풀 정리 실패:', err);
    }
    process.exit(0);
  });
  setTimeout(() => {
    console.error('[경고] 강제 종료합니다.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// DB 초기화 후 서버 시작
initDb().finally(() => {
  server.listen(port, () => {
    console.log(`server running ${port}`);
  });
});
