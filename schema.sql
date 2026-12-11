CREATE DATABASE IF NOT EXISTS market_db; 
USE market_db;

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- -----------------------------------------------------
-- 1. users
-- -----------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '이메일 (로그인 및 인증용)',
  `login_id` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '아이디',
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '암호화된 비밀번호',
  `nickname` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '닉네임',
  `profile_image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '프로필 이미지 URL',
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '주소 (지역명)',
  /* [수정됨] 4번 프라이버시 보호: 위치 좌표 소수점 4자리(오차 반경 약 11m)로 제한 */
  `latitude` decimal(10,4) DEFAULT NULL COMMENT '위도 (프라이버시 보호를 위해 소수점 4자리 제한)',
  `longitude` decimal(11,4) DEFAULT NULL COMMENT '경도 (프라이버시 보호를 위해 소수점 4자리 제한)',
  `is_school_verified` tinyint(1) DEFAULT '0' COMMENT '학교 이메일 인증 여부',
  `status` enum('NORMAL','RESTRICTED','SUSPENDED') COLLATE utf8mb4_unicode_ci DEFAULT 'NORMAL' COMMENT '상태 (정상, 글쓰기 제한, 정지)',
  `report_count` int DEFAULT '0' COMMENT '누적 신고 횟수',
  `failed_login_attempts` int DEFAULT '0' COMMENT '로그인 실패 횟수',
  `locked_at` datetime DEFAULT NULL COMMENT '계정 잠금 일시',
  `last_password_changed_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '마지막 비밀번호 변경 일시',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '가입일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '수정일',
  `deleted_at` datetime DEFAULT NULL COMMENT '탈퇴 일시 (논리적 삭제 처리용)',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `login_id` (`login_id`),
  UNIQUE KEY `nickname` (`nickname`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='회원 정보';

-- -----------------------------------------------------
-- 2. admins
-- -----------------------------------------------------
DROP TABLE IF EXISTS `admins`;
CREATE TABLE `admins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `login_id` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '관리자 아이디',
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '암호화된 비밀번호',
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '관리자 이름',
  `role` enum('SUPER','CS','MONITOR') COLLATE utf8mb4_unicode_ci DEFAULT 'CS' COMMENT '관리자 권한 등급',
  `failed_login_attempts` int DEFAULT '0' COMMENT '로그인 실패 횟수',
  `locked_at` datetime DEFAULT NULL COMMENT '계정 잠금 일시',
  `last_password_changed_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '마지막 비밀번호 변경 일시',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '생성일',
  PRIMARY KEY (`id`),
  UNIQUE KEY `login_id` (`login_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='관리자 계정';

-- -----------------------------------------------------
-- 3. categories (초기 카테고리 데이터 포함)
-- -----------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '카테고리명 (교재, 전자기기 등)',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='상품 카테고리';

INSERT INTO `categories` (`name`) VALUES 
('전체'), ('교재'), ('전공서적'), ('학용품'), ('전자기기'), 
('도서'), ('가구/인테리어'), ('의류/잡화'), ('스포츠/레저'), ('생활용품'), ('기타');

-- -----------------------------------------------------
-- 4. products (BIGINT 가격 및 view_count, like_count 호환 컬럼 반영)
-- -----------------------------------------------------
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `seller_id` bigint NOT NULL COMMENT '판매자 ID',
  `category_id` int NOT NULL COMMENT '카테고리 ID',
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '상품 제목',
  `price` bigint NOT NULL DEFAULT '0' COMMENT '가격',
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '상품 설명',
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '거래 희망 위치',
  /* [수정됨] 4번 프라이버시 보호: 거래 희망 위치 역시 비식별화를 위해 소수점 4자리 제한 */
  `latitude` decimal(10,4) DEFAULT NULL COMMENT '거래 희망 위도 (소수점 4자리 제한)',
  `longitude` decimal(11,4) DEFAULT NULL COMMENT '거래 희망 경도 (소수점 4자리 제한)',
  `status` enum('ON_SALE','RESERVED','SOLD_OUT') COLLATE utf8mb4_unicode_ci DEFAULT 'ON_SALE' COMMENT '상태 (판매중, 예약중, 거래완료)',
  `view_count` int DEFAULT '0' COMMENT '조회수',
  `like_count` int DEFAULT '0' COMMENT '관심(찜) 수',
  `is_premium` tinyint(1) DEFAULT '0' COMMENT '프리미엄 노출 여부',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '등록일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '수정일',
  `deleted_at` datetime DEFAULT NULL COMMENT '삭제 일시 (논리적 삭제 처리용)',
  PRIMARY KEY (`id`),
  KEY `seller_id` (`seller_id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `products_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='중고 상품';

CREATE INDEX idx_products_status ON products(status);

-- -----------------------------------------------------
-- 4-1. product_stats (조회수/좋아요 동시성 분리 테이블)
-- -----------------------------------------------------
DROP TABLE IF EXISTS `product_stats`;
CREATE TABLE `product_stats` (
  `product_id` bigint NOT NULL COMMENT '상품 ID',
  `view_count` int DEFAULT '0' COMMENT '조회수',
  `like_count` int DEFAULT '0' COMMENT '관심(찜) 수',
  PRIMARY KEY (`product_id`),
  CONSTRAINT `product_stats_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='상품 통계 (조회수, 찜 수)';

-- -----------------------------------------------------
-- 5. posts (view_count, like_count 호환 컬럼 반영)
-- -----------------------------------------------------
DROP TABLE IF EXISTS `posts`;
CREATE TABLE `posts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT '작성자 ID',
  `board_type` enum('FREE','QUESTION','INFO') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '게시판 유형',
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '게시글 제목',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '게시글 내용',
  `view_count` int DEFAULT '0' COMMENT '조회수',
  `like_count` int DEFAULT '0' COMMENT '좋아요 수',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '작성일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '수정일',
  `deleted_at` datetime DEFAULT NULL COMMENT '삭제 일시 (논리적 삭제 처리용)',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='게시글';

CREATE INDEX idx_posts_board_type ON posts(board_type);

-- -----------------------------------------------------
-- 5-1. post_stats (게시글 통계 분리 테이블)
-- -----------------------------------------------------
DROP TABLE IF EXISTS `post_stats`;
CREATE TABLE `post_stats` (
  `post_id` bigint NOT NULL COMMENT '게시글 ID',
  `view_count` int DEFAULT '0' COMMENT '조회수',
  `like_count` int DEFAULT '0' COMMENT '좋아요 수',
  PRIMARY KEY (`post_id`),
  CONSTRAINT `post_stats_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='게시글 통계 (조회수, 좋아요 수)';

-- -----------------------------------------------------
-- 6. comments
-- -----------------------------------------------------
DROP TABLE IF EXISTS `comments`;
CREATE TABLE `comments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL COMMENT '게시글 ID',
  `user_id` bigint NOT NULL COMMENT '작성자 ID',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '댓글 내용',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '작성일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '수정일',
  PRIMARY KEY (`id`),
  KEY `post_id` (`post_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='댓글';

-- -----------------------------------------------------
-- 7. chat_rooms
-- -----------------------------------------------------
DROP TABLE IF EXISTS `chat_rooms`;
CREATE TABLE `chat_rooms` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint DEFAULT NULL COMMENT '연결된 상품 ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '생성일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '최근 메시지 발생일시',
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `chat_rooms_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='채팅방';

-- -----------------------------------------------------
-- 8. chat_messages
-- -----------------------------------------------------
DROP TABLE IF EXISTS `chat_messages`;
CREATE TABLE `chat_messages` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `chat_room_id` bigint NOT NULL COMMENT '채팅방 ID',
  `sender_id` bigint DEFAULT NULL COMMENT '보낸 사용자 ID',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '메시지 내용',
  `is_read` tinyint(1) DEFAULT '0' COMMENT '읽음 여부',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '전송 일시',
  PRIMARY KEY (`id`),
  KEY `chat_room_id` (`chat_room_id`),
  KEY `sender_id` (`sender_id`),
  CONSTRAINT `chat_messages_ibfk_1` FOREIGN KEY (`chat_room_id`) REFERENCES `chat_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_messages_ibfk_2` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE SET NULL 
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='채팅 메시지';

DELIMITER //
CREATE TRIGGER after_chat_message_insert
AFTER INSERT ON chat_messages
FOR EACH ROW
BEGIN
    UPDATE chat_rooms
    SET updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.chat_room_id;
END //
DELIMITER ;

-- -----------------------------------------------------
-- 9. chat_room_participants
-- -----------------------------------------------------
DROP TABLE IF EXISTS `chat_room_participants`;
CREATE TABLE `chat_room_participants` (
  `chat_room_id` bigint NOT NULL COMMENT '채팅방 ID',
  `user_id` bigint NOT NULL COMMENT '사용자 ID',
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '참여 일시',
  `left_at` datetime DEFAULT NULL COMMENT '퇴장 일시 (방 나간 경우)',
  PRIMARY KEY (`chat_room_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `chat_room_participants_ibfk_1` FOREIGN KEY (`chat_room_id`) REFERENCES `chat_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chat_room_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='채팅방 참여자';

-- -----------------------------------------------------
-- 10. reports
-- -----------------------------------------------------
DROP TABLE IF EXISTS `reports`;
CREATE TABLE `reports` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `reporter_id` bigint DEFAULT NULL COMMENT '신고자 ID',
  `reported_user_id` bigint DEFAULT NULL COMMENT '피신고자 ID (사용자 신고 시)',
  `post_id` bigint DEFAULT NULL COMMENT '신고된 게시글 ID',
  `comment_id` bigint DEFAULT NULL COMMENT '신고된 댓글 ID',
  `product_id` bigint DEFAULT NULL COMMENT '신고된 상품 ID',
  `reason` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '신고 사유 및 내용',
  `status` enum('PENDING','RESOLVED') COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING' COMMENT '처리 상태 (대기, 완료)',
  `resolved_by_admin_id` int DEFAULT NULL COMMENT '처리한 관리자 ID',
  `resolution_note` text COLLATE utf8mb4_unicode_ci COMMENT '관리자 처리 내역(메모)',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '신고 일시',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '처리 일시',
  PRIMARY KEY (`id`),
  KEY `reporter_id` (`reporter_id`),
  KEY `reported_user_id` (`reported_user_id`),
  KEY `post_id` (`post_id`),
  KEY `comment_id` (`comment_id`),
  KEY `product_id` (`product_id`),
  KEY `resolved_by_admin_id` (`resolved_by_admin_id`),
  CONSTRAINT `reports_ibfk_1` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reports_ibfk_2` FOREIGN KEY (`reported_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reports_ibfk_3` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reports_ibfk_4` FOREIGN KEY (`comment_id`) REFERENCES `comments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reports_ibfk_5` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reports_ibfk_6` FOREIGN KEY (`resolved_by_admin_id`) REFERENCES `admins` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='신고 내역';

-- -----------------------------------------------------
-- 11. reviews
-- -----------------------------------------------------
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE `reviews` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint DEFAULT NULL COMMENT '상품 ID',
  `reviewer_id` bigint DEFAULT NULL COMMENT '리뷰 작성자 ID',
  `reviewee_id` bigint DEFAULT NULL COMMENT '리뷰 대상자 ID',
  `rating` decimal(2,1) NOT NULL CHECK (rating >= 1.0 AND rating <= 5.0) COMMENT '평점 (1.0 ~ 5.0)',
  `content` text COLLATE utf8mb4_unicode_ci COMMENT '리뷰 내용',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '작성일',
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `reviewer_id` (`reviewer_id`),
  KEY `reviewee_id` (`reviewee_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `reviews_ibfk_3` FOREIGN KEY (`reviewee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='거래 리뷰 및 평점';

-- -----------------------------------------------------
-- 12. 기타 부가 기능 테이블
-- -----------------------------------------------------
DROP TABLE IF EXISTS `product_images`;
CREATE TABLE `product_images` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint NOT NULL COMMENT '상품 ID',
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '이미지 URL 경로',
  `order_index` int DEFAULT '0' COMMENT '이미지 노출 순서',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '등록일',
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_images_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='상품 이미지';

DROP TABLE IF EXISTS `product_likes`;
CREATE TABLE `product_likes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT '사용자 ID',
  `product_id` bigint NOT NULL COMMENT '상품 ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '찜한 날짜',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_product` (`user_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_likes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_likes_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='관심 상품(찜)';

DROP TABLE IF EXISTS `post_likes`;
CREATE TABLE `post_likes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT '사용자 ID',
  `post_id` bigint NOT NULL COMMENT '게시글 ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '좋아요 일시',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_post` (`user_id`,`post_id`),
  KEY `post_id` (`post_id`),
  CONSTRAINT `post_likes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `post_likes_ibfk_2` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='게시글 좋아요';

DROP TABLE IF EXISTS `notices`;
CREATE TABLE `notices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `admin_id` int NOT NULL COMMENT '작성 관리자 ID',
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '공지 제목',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '공지 내용',
  `is_important` tinyint(1) DEFAULT '0' COMMENT '중요 공지(상단 고정) 여부',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '작성일',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '수정일',
  PRIMARY KEY (`id`),
  KEY `admin_id` (`admin_id`),
  CONSTRAINT `notices_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='공지사항';

DROP TABLE IF EXISTS `search_logs`;
CREATE TABLE `search_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint DEFAULT NULL COMMENT '검색한 사용자 ID (비회원인 경우 NULL)',
  `keyword` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '검색어',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '검색 일시',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `search_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='검색어 로그 (인기검색어 및 추천용)';

DROP TABLE IF EXISTS `activity_logs`;
CREATE TABLE `activity_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint DEFAULT NULL COMMENT '활동한 사용자 ID',
  `action_type` enum('SIGNUP','LOGIN','LOGOUT','VERIFY_SCHOOL','POST_CREATE','POST_UPDATE','POST_DELETE','COMMENT_CREATE','COMMENT_DELETE','PRODUCT_CREATE','PRODUCT_UPDATE','PRODUCT_DELETE','PRODUCT_STATUS_CHANGE','CHAT_SEND','REPORT_SUBMIT','REPORT_PROCESS') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '활동 유형',
  `target_id` bigint DEFAULT NULL COMMENT '관련 대상 ID (게시글, 상품 등)',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '접속 IP (IPv6 지원 위해 45자)',
  `user_agent` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '접속 환경(브라우저/앱)',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '활동 일시',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='시스템/사용자 활동 로그 (추천/통계용)';

DROP TABLE IF EXISTS `user_suggestions`;
CREATE TABLE `user_suggestions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT '건의자 ID',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '건의 내용',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '작성일',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `user_suggestions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='사용자 건의사항';

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;
/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
