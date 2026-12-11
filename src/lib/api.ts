/**
 * API 설정
 *
 * 환경변수 VITE_API_URL로 백엔드 주소를 관리합니다.
 * 루트 디렉토리의 .env 파일에서 설정하세요:
 *   VITE_API_URL=http://localhost:5001
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5001';
