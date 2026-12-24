/**
 * TOOCON 講者宣傳圖 Canvas 向量渲染引擎
 * 邏輯座標 1200 x 600，實體輸出 3 倍解析度 3600 x 1800。
 */

export const LOGICAL_WIDTH = 1200;
export const LOGICAL_HEIGHT = 600;
export const SCALE_FACTOR = 3;
export const OUTPUT_WIDTH = LOGICAL_WIDTH * SCALE_FACTOR;
export const OUTPUT_HEIGHT = LOGICAL_HEIGHT * SCALE_FACTOR;

const BG_COLOR = '#595757';
const LIGHT_COLOR = '#F7F8F8';
const BODY_COLOR = '#C9CACA';
const WARN_COLOR = '#FF5252';

const PHOTO_CX = 200;
const PHOTO_CY = 200;
const PHOTO_R = 150;

const RIGHT_X = 400;
const RIGHT_MAX_W = 750;

// 來自 TOOCON參考資料/講者-徵求講者_一行.svg 的向量標誌與地點圖針路徑
const TOOCON_WORDMARK_PATHS = [
  'M75,404.32v-9.98h37.78v9.98H99.24v41.35H88.54v-41.35H75z',
  'M136.66,446.38c-2.71,0-5.17-0.38-7.38-1.14c-2.21-0.76-4.1-1.84-5.67-3.24c-1.57-1.4-2.78-3.09-3.64-5.06c-0.86-1.97-1.28-4.17-1.28-6.59v-20.74c0-2.42,0.43-4.61,1.28-6.56c0.86-1.95,2.07-3.62,3.64-5.03c1.57-1.4,3.46-2.48,5.67-3.24c2.21-0.76,4.67-1.14,7.38-1.14s5.17,0.38,7.38,1.14c2.21,0.76,4.1,1.84,5.67,3.24c1.57,1.4,2.78,3.08,3.64,5.03c0.86,1.95,1.28,4.13,1.28,6.56v20.74c0,2.38-0.44,4.55-1.32,6.52c-0.88,1.97-2.1,3.66-3.67,5.06c-1.57,1.4-3.46,2.5-5.67,3.28C141.76,445.98,139.32,446.38,136.66,446.38z M129.39,430.34c0,2.04,0.65,3.67,1.96,4.88c1.31,1.21,3.08,1.82,5.31,1.82c2.23,0,4-0.61,5.31-1.82c1.31-1.21,1.96-2.84,1.96-4.88v-20.74c0-2.04-0.65-3.67-1.96-4.88c-1.31-1.21-3.08-1.82-5.31-1.82c-2.23,0-4,0.61-5.31,1.82c-1.31,1.21-1.96,2.84-1.96,4.88V430.34z',
  'M179.43,446.38c-2.71,0-5.17-0.38-7.38-1.14c-2.21-0.76-4.1-1.84-5.67-3.24c-1.57-1.4-2.78-3.09-3.64-5.06c-0.86-1.97-1.28-4.17-1.28-6.59v-20.74c0-2.42,0.43-4.61,1.28-6.56c0.86-1.95,2.07-3.62,3.64-5.03c1.57-1.4,3.46-2.48,5.67-3.24c2.21-0.76,4.67-1.14,7.38-1.14s5.17,0.38,7.38,1.14c2.21,0.76,4.1,1.84,5.67,3.24c1.57,1.4,2.78,3.08,3.64,5.03c0.86,1.95,1.28,4.13,1.28,6.56v20.74c0,2.38-0.44,4.55-1.32,6.52c-0.88,1.97-2.1,3.66-3.67,5.06c-1.57,1.4-3.46,2.5-5.67,3.28C184.53,445.98,182.1,446.38,179.43,446.38z M172.16,430.34c0,2.04,0.65,3.67,1.96,4.88c1.31,1.21,3.08,1.82,5.31,1.82c2.23,0,4-0.61,5.31-1.82c1.31-1.21,1.96-2.84,1.96-4.88v-20.74c0-2.04-0.65-3.67-1.96-4.88c-1.31-1.21-3.08-1.82-5.31-1.82c-2.23,0-4,0.61-5.31,1.82c-1.31,1.21-1.96,2.84-1.96,4.88V430.34z',
  'M222.49,446.38c-2.71,0-5.16-0.38-7.34-1.14c-2.19-0.76-4.06-1.84-5.63-3.24c-1.57-1.4-2.78-3.09-3.64-5.06c-0.86-1.97-1.28-4.17-1.28-6.59v-20.67c0-2.42,0.43-4.62,1.28-6.59c0.86-1.97,2.07-3.66,3.64-5.06c1.57-1.4,3.46-2.48,5.67-3.24c2.21-0.76,4.67-1.14,7.38-1.14c2.66,0,5.08,0.38,7.27,1.14c2.19,0.76,4.06,1.84,5.63,3.24c1.57,1.4,2.78,3.09,3.64,5.06c0.86,1.97,1.28,4.17,1.28,6.59h-10.69c0-2-0.64-3.56-1.92-4.7c-1.28-1.14-3.02-1.71-5.2-1.71c-2.23,0-4,0.57-5.31,1.71c-1.31,1.14-1.96,2.71-1.96,4.7v20.67c0,2,0.63,3.56,1.89,4.7c1.26,1.14,3.03,1.71,5.31,1.71c2.23,0,3.99-0.59,5.28-1.78c1.28-1.19,1.92-2.73,1.92-4.63h10.69c0,2.42-0.43,4.62-1.28,6.59c-0.86,1.97-2.07,3.66-3.64,5.06c-1.57,1.4-3.45,2.48-5.63,3.24C227.65,446,225.2,446.38,222.49,446.38z',
  'M264.98,446.38c-2.71,0-5.17-0.38-7.38-1.14c-2.21-0.76-4.1-1.84-5.67-3.24c-1.57-1.4-2.78-3.09-3.64-5.06c-0.86-1.97-1.28-4.17-1.28-6.59v-20.74c0-2.42,0.43-4.61,1.28-6.56c0.86-1.95,2.07-3.62,3.64-5.03c1.57-1.4,3.46-2.48,5.67-3.24c2.21-0.76,4.67-1.14,7.38-1.14c2.71,0,5.17,0.38,7.38,1.14c2.21,0.76,4.1,1.84,5.67,3.24c1.57,1.4,2.78,3.08,3.64,5.03c0.86,1.95,1.28,4.13,1.28,6.56v20.74c0,2.38-0.44,4.55-1.32,6.52c-0.88,1.97-2.1,3.66-3.67,5.06c-1.57,1.4-3.46,2.5-5.67,3.28C270.07,445.98,267.64,446.38,264.98,446.38z M257.71,430.34c0,2.04,0.65,3.67,1.96,4.88c1.31,1.21,3.08,1.82,5.31,1.82c2.23,0,4-0.61,5.31-1.82c1.31-1.21,1.96-2.84,1.96-4.88v-20.74c0-2.04-0.65-3.67-1.96-4.88c-1.31-1.21-3.08-1.82-5.31-1.82c-2.23,0-4,0.61-5.31,1.82c-1.31,1.21-1.96,2.84-1.96,4.88V430.34z',
  'M290.5,394.34h12.97l11.41,34c0.24,0.67,0.43,1.46,0.57,2.39c0.14,0.93,0.26,1.79,0.36,2.6c0.09,1,0.19,2.02,0.29,3.07h1c-0.24-1.71-0.43-3.21-0.57-4.49c-0.14-1.28-0.29-2.67-0.43-4.17c-0.14-1.5-0.21-2.86-0.21-4.1v-29.3H325v51.33h-12.97l-11.19-34c-0.24-0.81-0.45-1.68-0.64-2.6c-0.19-0.93-0.33-1.79-0.43-2.6c-0.1-0.95-0.17-1.9-0.21-2.85h-1c0.19,1.43,0.38,2.88,0.57,4.35c0.09,1.24,0.2,2.59,0.32,4.06c0.12,1.47,0.18,2.9,0.18,4.28v29.37h-9.12V394.34z',
];

const KAOHSIUNG_SUB_PATHS = [
  'M140.34,417.35h0.84v2.55h0.04l2.17-2.55h1.04v0.05l-1.96,2.26l2.13,3.01v0.04h-1.03l-1.68-2.4l-0.73,0.84v1.57h-0.84V417.35z',
  'M145.53,422.67c-0.21-0.11-0.38-0.26-0.5-0.46c-0.12-0.2-0.18-0.42-0.18-0.67c0-0.39,0.15-0.71,0.45-0.94c0.3-0.23,0.67-0.34,1.13-0.34c0.22,0,0.43,0.02,0.61,0.06c0.18,0.04,0.32,0.09,0.43,0.14v-0.19c0-0.23-0.09-0.43-0.26-0.57c-0.17-0.15-0.4-0.22-0.67-0.22c-0.19,0-0.38,0.04-0.55,0.13c-0.17,0.09-0.31,0.2-0.42,0.35l-0.58-0.44c0.17-0.23,0.39-0.42,0.66-0.55c0.27-0.13,0.57-0.19,0.9-0.19c0.55,0,0.98,0.14,1.28,0.41c0.3,0.27,0.45,0.66,0.45,1.15v2.38h-0.81v-0.46h-0.04c-0.11,0.16-0.26,0.3-0.46,0.41c-0.2,0.11-0.43,0.16-0.69,0.16C145.99,422.83,145.74,422.78,145.53,422.67z M146.94,422.01c0.16-0.09,0.28-0.22,0.37-0.38c0.09-0.16,0.13-0.33,0.13-0.52c-0.11-0.06-0.25-0.12-0.4-0.16c-0.15-0.04-0.31-0.06-0.48-0.06c-0.31,0-0.54,0.06-0.68,0.18c-0.14,0.12-0.22,0.28-0.22,0.48c0,0.17,0.07,0.32,0.2,0.43c0.13,0.11,0.31,0.17,0.52,0.17C146.6,422.15,146.78,422.1,146.94,422.01z',
  'M149.88,422.57c-0.3-0.18-0.54-0.42-0.71-0.73c-0.17-0.31-0.25-0.65-0.25-1.03c0-0.38,0.08-0.72,0.25-1.03c0.17-0.31,0.41-0.55,0.71-0.73c0.3-0.18,0.65-0.27,1.03-0.27c0.38,0,0.73,0.09,1.03,0.27c0.3,0.18,0.54,0.42,0.71,0.73c0.17,0.31,0.25,0.65,0.25,1.03c0,0.38-0.08,0.72-0.25,1.03c-0.17,0.31-0.41,0.55-0.71,0.73c-0.3,0.18-0.65,0.27-1.03,0.27C150.53,422.83,150.18,422.74,149.88,422.57z M151.5,421.92c0.18-0.1,0.32-0.25,0.43-0.44c0.11-0.19,0.16-0.42,0.16-0.68c0-0.26-0.05-0.48-0.16-0.67c-0.11-0.19-0.25-0.34-0.43-0.44c-0.18-0.1-0.37-0.15-0.58-0.15c-0.21,0-0.4,0.05-0.58,0.15c-0.18,0.1-0.32,0.25-0.43,0.44c-0.11,0.19-0.16,0.41-0.16,0.67c0,0.26,0.05,0.49,0.16,0.68c0.11,0.19,0.25,0.34,0.43,0.44c0.18,0.1,0.37,0.15,0.58,0.15C151.12,422.08,151.32,422.02,151.5,421.92z',
  'M153.63,417.35h0.82v1.46l-0.04,0.58h0.04c0.11-0.18,0.27-0.33,0.49-0.45c0.22-0.12,0.45-0.18,0.7-0.18c0.46,0,0.82,0.14,1.06,0.41c0.24,0.27,0.37,0.64,0.37,1.11v2.42h-0.82v-2.31c0-0.29-0.08-0.51-0.23-0.65c-0.15-0.14-0.35-0.22-0.6-0.22c-0.18,0-0.35,0.05-0.5,0.16c-0.15,0.1-0.26,0.24-0.35,0.42c-0.08,0.17-0.13,0.36-0.13,0.55v2.05h-0.82V417.35z',
  'M158.29,422.54c-0.28-0.19-0.48-0.44-0.59-0.74l0.73-0.32c0.09,0.2,0.22,0.35,0.38,0.46c0.16,0.1,0.35,0.16,0.56,0.16c0.2,0,0.38-0.04,0.52-0.11c0.14-0.07,0.21-0.18,0.21-0.33c0-0.14-0.06-0.25-0.18-0.33c-0.12-0.08-0.3-0.15-0.55-0.21l-0.46-0.11c-0.3-0.07-0.56-0.21-0.76-0.4c-0.2-0.19-0.3-0.43-0.3-0.72c0-0.22,0.07-0.42,0.2-0.59c0.13-0.17,0.31-0.3,0.54-0.39c0.22-0.09,0.47-0.14,0.73-0.14c0.35,0,0.67,0.07,0.94,0.21c0.27,0.14,0.46,0.35,0.58,0.62l-0.72,0.31c-0.14-0.29-0.41-0.44-0.79-0.44c-0.18,0-0.34,0.04-0.46,0.11c-0.12,0.07-0.19,0.17-0.19,0.29c0,0.11,0.05,0.21,0.14,0.28c0.09,0.07,0.23,0.13,0.42,0.18l0.56,0.14c0.37,0.09,0.66,0.24,0.85,0.43c0.19,0.19,0.29,0.43,0.29,0.71c0,0.24-0.07,0.45-0.21,0.63c-0.14,0.18-0.33,0.32-0.57,0.42c-0.24,0.1-0.5,0.15-0.79,0.15C158.93,422.83,158.57,422.74,158.29,422.54z',
  'M161.69,418.24c-0.11-0.11-0.16-0.24-0.16-0.39c0-0.15,0.05-0.29,0.16-0.39c0.11-0.11,0.24-0.16,0.39-0.16c0.15,0,0.29,0.05,0.39,0.16c0.11,0.11,0.16,0.24,0.16,0.39c0,0.15-0.05,0.29-0.16,0.39c-0.11,0.11-0.24,0.16-0.39,0.16C161.93,418.4,161.79,418.34,161.69,418.24z M161.67,418.89h0.82v3.82h-0.82V418.89z',
  'M163.85,422.42c-0.24-0.28-0.36-0.66-0.36-1.16v-2.37h0.82v2.25c0,0.31,0.07,0.54,0.22,0.7c0.15,0.15,0.34,0.23,0.58,0.23c0.19,0,0.37-0.05,0.52-0.15c0.15-0.1,0.26-0.24,0.34-0.41c0.08-0.17,0.12-0.35,0.12-0.55v-2.07h0.82v3.82h-0.78v-0.49h-0.04c-0.1,0.18-0.27,0.33-0.49,0.44s-0.45,0.17-0.7,0.17C164.45,422.83,164.09,422.69,163.85,422.42z',
  'M167.88,418.89h0.79v0.5h0.04c0.11-0.18,0.27-0.33,0.49-0.45c0.22-0.12,0.45-0.18,0.69-0.18c0.46,0,0.82,0.14,1.06,0.41c0.24,0.27,0.36,0.64,0.36,1.11v2.42h-0.82v-2.31c0-0.3-0.07-0.52-0.22-0.66c-0.15-0.14-0.35-0.21-0.61-0.21c-0.18,0-0.35,0.05-0.49,0.15c-0.14,0.1-0.26,0.24-0.34,0.41c-0.08,0.17-0.12,0.35-0.12,0.55v2.07h-0.82V418.89z',
  'M172.76,424.13c-0.31-0.21-0.51-0.47-0.62-0.76l0.77-0.32c0.08,0.2,0.21,0.36,0.39,0.48c0.18,0.12,0.39,0.18,0.63,0.18c0.35,0,0.62-0.11,0.82-0.32c0.2-0.22,0.3-0.51,0.3-0.9v-0.35h-0.04c-0.12,0.18-0.29,0.32-0.5,0.42c-0.21,0.1-0.45,0.15-0.72,0.15c-0.32,0-0.62-0.08-0.89-0.24c-0.27-0.16-0.49-0.39-0.66-0.69c-0.16-0.3-0.24-0.64-0.24-1.03c0-0.39,0.08-0.73,0.24-1.03c0.16-0.3,0.38-0.53,0.66-0.7c0.27-0.17,0.57-0.25,0.89-0.25c0.26,0,0.5,0.05,0.71,0.16c0.21,0.1,0.38,0.25,0.5,0.43h0.04v-0.46h0.79v3.61c0,0.41-0.08,0.77-0.24,1.06c-0.16,0.29-0.38,0.51-0.67,0.66c-0.29,0.15-0.62,0.22-0.99,0.22C173.45,424.45,173.06,424.34,172.76,424.13z M174.48,421.82c0.17-0.1,0.3-0.24,0.4-0.42c0.1-0.18,0.15-0.4,0.15-0.65c0-0.38-0.11-0.68-0.32-0.9c-0.21-0.21-0.48-0.32-0.79-0.32c-0.2,0-0.39,0.05-0.56,0.14c-0.17,0.1-0.3,0.23-0.4,0.42c-0.1,0.18-0.15,0.4-0.15,0.66c0,0.26,0.05,0.47,0.15,0.66c0.1,0.18,0.23,0.32,0.4,0.42c0.17,0.1,0.36,0.14,0.56,0.14C174.13,421.96,174.31,421.92,174.48,421.82z',
];

const GDG_BADGE_TEXT_PATHS = [
  'M94.45,401.67c-0.41-0.24-0.74-0.56-0.99-0.97c-0.24-0.41-0.36-0.87-0.36-1.37s0.12-0.96,0.36-1.37c0.24-0.41,0.57-0.73,0.99-0.97c0.41-0.24,0.87-0.35,1.36-0.35c0.39,0,0.75,0.07,1.09,0.21c0.34,0.14,0.62,0.33,0.84,0.58l-0.56,0.56c-0.17-0.19-0.37-0.33-0.6-0.43c-0.23-0.1-0.49-0.15-0.78-0.15c-0.33,0-0.64,0.08-0.93,0.24c-0.29,0.16-0.52,0.38-0.69,0.68c-0.17,0.29-0.26,0.63-0.26,1.01c0,0.38,0.09,0.72,0.26,1.01c0.17,0.29,0.4,0.52,0.69,0.68c0.29,0.16,0.6,0.24,0.94,0.24c0.31,0,0.57-0.05,0.77-0.14c0.21-0.09,0.39-0.21,0.56-0.37c0.11-0.11,0.2-0.24,0.27-0.4c0.07-0.16,0.12-0.33,0.15-0.52H95.8v-0.72h2.52c0.02,0.13,0.04,0.27,0.04,0.42c0,0.33-0.05,0.64-0.15,0.94c-0.1,0.3-0.26,0.56-0.48,0.78c-0.49,0.51-1.12,0.77-1.91,0.77C95.32,402.03,94.86,401.91,94.45,401.67z',
  'M99.28,396.74h1.65c0.53,0,1,0.11,1.4,0.32c0.4,0.22,0.71,0.52,0.92,0.91c0.21,0.39,0.32,0.84,0.32,1.35s-0.11,0.95-0.32,1.35c-0.21,0.39-0.52,0.7-0.92,0.91c-0.4,0.22-0.87,0.32-1.4,0.32h-1.65V396.74z M100.92,401.14c0.58,0,1.03-0.16,1.35-0.48c0.32-0.32,0.49-0.76,0.49-1.33c0-0.56-0.16-1.01-0.49-1.33c-0.32-0.32-0.78-0.48-1.35-0.48h-0.83v3.62H100.92z',
  'M105.59,401.67c-0.41-0.24-0.74-0.56-0.98-0.97c-0.24-0.41-0.36-0.87-0.36-1.37s0.12-0.96,0.36-1.37c0.24-0.41,0.57-0.73,0.98-0.97c0.41-0.24,0.87-0.35,1.36-0.35c0.39,0,0.75,0.07,1.09,0.21c0.34,0.14,0.62,0.33,0.84,0.58l-0.56,0.56c-0.17-0.19-0.37-0.33-0.6-0.43c-0.23-0.1-0.49-0.15-0.78-0.15c-0.33,0-0.64,0.08-0.93,0.24c-0.29,0.16-0.52,0.38-0.69,0.68c-0.17,0.29-0.26,0.63-0.26,1.01c0,0.38,0.09,0.72,0.26,1.01c0.17,0.29,0.4,0.52,0.69,0.68c0.29,0.16,0.6,0.24,0.94,0.24c0.31,0,0.57-0.05,0.77-0.14c0.21-0.09,0.39-0.21,0.56-0.37c0.11-0.11,0.2-0.24,0.27-0.4c0.07-0.16,0.12-0.33,0.15-0.52h-1.75v-0.72h2.52c0.02,0.13,0.04,0.27,0.04,0.42c0,0.33-0.05,0.64-0.15,0.94c-0.1,0.3-0.26,0.56-0.48,0.78c-0.49,0.51-1.12,0.77-1.91,0.77C106.46,402.03,106,401.91,105.59,401.67z',
];

const GDG_BADGE_BRACKET_PATHS = [
  'M83.28,396.65L83.28,396.65c0.41,0.57,0.28,1.36-0.29,1.76l-2.7,1.94c-0.57,0.41-1.36,0.28-1.76-0.29v0c-0.41-0.57-0.28-1.36,0.29-1.76l2.7-1.94C82.08,395.95,82.87,396.08,83.28,396.65',
  'M78.52,398.59L78.52,398.59c-0.41,0.57-0.28,1.36,0.29,1.76l2.7,1.94c0.57,0.41,1.36,0.28,1.76-0.29c0.41-0.57,0.28-1.36-0.29-1.76l-2.7-1.94C79.72,397.89,78.93,398.02,78.52,398.59',
  'M89.33,398.59L89.33,398.59c0.41,0.57,0.28,1.36-0.29,1.76l-2.7,1.94c-0.57,0.41-1.36,0.28-1.76-0.29c-0.41-0.57-0.28-1.36,0.29-1.76l2.7-1.94C88.14,397.89,88.93,398.02,89.33,398.59',
  'M84.58,396.65L84.58,396.65c-0.41,0.57-0.28,1.36,0.29,1.76l2.7,1.94c0.57,0.41,1.36,0.28,1.76-0.29v0c0.41-0.57,0.28-1.36-0.29-1.76l-2.7-1.94C85.78,395.95,84.99,396.08,84.58,396.65',
];

function measureSpacedText(ctx, text, letterSpacing) {
  if (!text) {
    return 0;
  }
  const chars = Array.from(text);
  let width = 0;
  for (let i = 0; i < chars.length; i += 1) {
    width += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) {
      width += letterSpacing;
    }
  }
  return width;
}

function drawSpacedText(ctx, text, x, y, letterSpacing) {
  if (!text) {
    return;
  }
  if (!letterSpacing) {
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  let cursor = x;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacing;
  }
}

function appendOversizedToken(lines, token, ctx, maxWidth, letterSpacing) {
  let buf = '';
  for (const ch of Array.from(token)) {
    if (buf && measureSpacedText(ctx, buf + ch, letterSpacing) > maxWidth) {
      lines.push(buf);
      buf = ch;
    } else {
      buf += ch;
    }
  }
  return buf;
}

/**
 * 依據字元寬度與手動換行符號斷行，保留英文單字完整性（若單詞超長則逐字切分）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} rawText
 * @param {number} maxWidth
 * @param {number} letterSpacing
 * @returns {string[]}
 */
export function wrapTextLines(ctx, rawText, maxWidth, letterSpacing = 0) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n');
  if (!normalized.trim()) {
    return [''];
  }
  const paragraphs = normalized.split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    // 將英數字連續片段視為不可拆 token，其餘單字元各自為 token
    const tokens = para.match(/[A-Za-z0-9._:/+-]+|\s+|./gu) || [];
    let current = '';

    for (const token of tokens) {
      const candidate = current + token;
      const w = measureSpacedText(ctx, candidate, letterSpacing);
      if (w <= maxWidth || current === '') {
        if (current === '' && w > maxWidth) {
          current = appendOversizedToken(lines, token, ctx, maxWidth, letterSpacing);
        } else {
          current = candidate;
        }
      } else {
        lines.push(current.trimEnd());
        const nextToken = token.trimStart();
        if (measureSpacedText(ctx, nextToken, letterSpacing) > maxWidth) {
          current = appendOversizedToken(lines, nextToken, ctx, maxWidth, letterSpacing);
        } else {
          current = nextToken;
        }
      }
    }
    if (current !== '') {
      lines.push(current.trimEnd());
    }
  }
  return lines.length > 0 ? lines : [''];
}

function drawTooconLogo(ctx) {
  ctx.fillStyle = LIGHT_COLOR;
  for (const d of TOOCON_WORDMARK_PATHS) {
    ctx.fill(new Path2D(d));
  }

  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(129.91, 413.28, 56.5, 13.49);

  ctx.fillStyle = LIGHT_COLOR;
  for (const d of KAOHSIUNG_SUB_PATHS) {
    ctx.fill(new Path2D(d));
  }

  ctx.fillRect(75, 394.34, 37.78, 9.98);

  ctx.fillStyle = BG_COLOR;
  for (const d of GDG_BADGE_TEXT_PATHS) {
    ctx.fill(new Path2D(d));
  }

  ctx.strokeStyle = LIGHT_COLOR;
  ctx.lineWidth = 0.253;
  for (const d of GDG_BADGE_BRACKET_PATHS) {
    const p = new Path2D(d);
    ctx.fill(p);
    ctx.stroke(p);
  }
}

function drawLocationPin(ctx) {
  // 對照原稿 SVG g#地點（白色圓頭、中心灰孔、深灰分隔菱形與白色針尖菱形）
  ctx.fillStyle = LIGHT_COLOR;
  ctx.beginPath();
  ctx.arc(420, 531.05, 17.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = BG_COLOR;
  ctx.beginPath();
  ctx.arc(420, 531.05, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(420, 542.31);
  ctx.rotate((-45 * Math.PI) / 180);
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(-10, -10, 20, 20);
  ctx.restore();

  ctx.save();
  ctx.translate(420, 545.84);
  ctx.rotate((-45 * Math.PI) / 180);
  ctx.fillStyle = LIGHT_COLOR;
  ctx.fillRect(-7.5, -7.5, 15, 15);
  ctx.restore();
}

/**
 * 夾限頭像平移量，確保圖片在縮放後始終完整覆蓋圓框。
 * @param {{ naturalWidth: number, naturalHeight: number } | null} image
 * @param {number} zoom
 * @param {number} panX
 * @param {number} panY
 * @returns {{ panX: number, panY: number }}
 */
export function clampPhotoPan(image, zoom = 1, panX = 0, panY = 0) {
  if (!image || !image.naturalWidth || !image.naturalHeight) {
    return { panX: 0, panY: 0 };
  }
  const safeZoom = Math.max(1, Number(zoom) || 1);
  const diameter = PHOTO_R * 2;
  const baseScale = Math.max(diameter / image.naturalWidth, diameter / image.naturalHeight);
  const effectiveScale = baseScale * safeZoom;
  const drawW = image.naturalWidth * effectiveScale;
  const drawH = image.naturalHeight * effectiveScale;
  const maxPanX = Math.max(0, (drawW - diameter) / 2);
  const maxPanY = Math.max(0, (drawH - diameter) / 2);
  return {
    panX: Math.min(maxPanX, Math.max(-maxPanX, Number(panX) || 0)) || 0,
    panY: Math.min(maxPanY, Math.max(-maxPanY, Number(panY) || 0)) || 0,
  };
}

function drawSpeakerPhoto(ctx, state) {
  const { image, zoom = 1, panX = 0, panY = 0 } = state;

  ctx.save();
  ctx.beginPath();
  ctx.arc(PHOTO_CX, PHOTO_CY, PHOTO_R, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = LIGHT_COLOR;
  ctx.fillRect(PHOTO_CX - PHOTO_R, PHOTO_CY - PHOTO_R, PHOTO_R * 2, PHOTO_R * 2);

  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const safeZoom = Math.max(1, Number(zoom) || 1);
    const clamped = clampPhotoPan(image, safeZoom, panX, panY);
    const diameter = PHOTO_R * 2;
    const baseScale = Math.max(diameter / image.naturalWidth, diameter / image.naturalHeight);
    const effectiveScale = baseScale * safeZoom;
    const drawW = image.naturalWidth * effectiveScale;
    const drawH = image.naturalHeight * effectiveScale;
    const drawX = PHOTO_CX - drawW / 2 + clamped.panX;
    const drawY = PHOTO_CY - drawH / 2 + clamped.panY;
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = '#9E9E9E';
    ctx.font = '700 22px "GenKiGothic2TW", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('請上傳講者照片', PHOTO_CX, PHOTO_CY);
  }
  ctx.restore();
}

/**
 * 渲染講者宣傳圖並回傳各欄位精確行數與超框驗證狀態。
 * @param {HTMLCanvasElement} canvas
 * @param {object} state
 * @param {{ showGuides?: boolean }} options
 * @returns {{
 *   isValid: boolean,
 *   titleMode: 'single' | 'double',
 *   fields: {
 *     speakerName: { lines: number, max: number, widthRatio: number, overflow: boolean },
 *     speakerBio: { lines: number, max: number, overflow: boolean },
 *     talkTitle: { lines: number, max: number, overflow: boolean },
 *     talkDesc: { lines: number, max: number, overflow: boolean },
 *   }
 * }}
 */
export function renderTooconPromo(canvas, state, options = {}) {
  const showGuides = options.showGuides !== false;
  if (canvas.width !== OUTPUT_WIDTH || canvas.height !== OUTPUT_HEIGHT) {
    canvas.width = OUTPUT_WIDTH;
    canvas.height = OUTPUT_HEIGHT;
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(SCALE_FACTOR, SCALE_FACTOR);

  // 1. 背景與地平線
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = LIGHT_COLOR;
  ctx.fillRect(0, 201.25, 25, 2.5);
  ctx.fillRect(375, 201.25, 825, 2.5);

  // 2. 照片與固定圖徽
  drawSpeakerPhoto(ctx, state);
  drawTooconLogo(ctx);
  drawLocationPin(ctx);

  // 3. 日期時間（JetBrains Mono）
  ctx.fillStyle = LIGHT_COLOR;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '500 41px "JetBrains Mono", monospace';
  ctx.fillText(state.date || '2027.01.12', 77, 510.14);

  ctx.font = '500 32px "JetBrains Mono", monospace';
  ctx.fillText(state.timeSlot || '19:10 - 19:50', 75.2, 548.54);

  // 4. 地點
  ctx.fillStyle = BODY_COLOR;
  ctx.font = '400 20px "GenKiGothic2TW", sans-serif';
  ctx.fillText(state.venueName || '大港創艦 MEGABAY - 飛行甲板', 450.52, 530.73);
  ctx.fillText(state.venueAddress || '高雄市苓雅區自強三路 3 號（高雄 85 大樓 19 樓）', 450.52, 554.73);

  // 5. 講者名稱（1 行，寬度上限 750）
  const speakerNameRaw = String(state.speakerName || '');
  const speakerNameEmpty = speakerNameRaw.trim().length === 0;
  const speakerNameDisplay = speakerNameEmpty ? '徵求講者一位' : speakerNameRaw;
  ctx.font = '700 40px "GenKiGothic2TW", sans-serif';
  const nameLinesRaw = speakerNameDisplay.replace(/\r\n/g, '\n').split('\n');
  const nameWidth = speakerNameEmpty
    ? 0
    : measureSpacedText(ctx, speakerNameRaw.replace(/\r\n/g, '\n').split('\n')[0] || '', 3);
  const nameOverflow =
    !speakerNameEmpty && (speakerNameRaw.replace(/\r\n/g, '\n').split('\n').length > 1 || nameWidth > RIGHT_MAX_W);
  ctx.fillStyle = LIGHT_COLOR;
  drawSpacedText(ctx, nameLinesRaw[0] || '', RIGHT_X, 95.2, 3);

  // 6. 講者介紹（上限 3 行，行距 26px）
  const speakerBioRaw = String(state.speakerBio || '');
  const speakerBioEmpty = speakerBioRaw.trim().length === 0;
  const speakerBioDisplay = speakerBioEmpty ? '徵求講者介紹，就差你一個' : speakerBioRaw;
  ctx.font = '400 20px "GenKiGothic2TW", sans-serif';
  const bioLines = wrapTextLines(ctx, speakerBioDisplay, RIGHT_MAX_W, 0);
  const bioActualLines = speakerBioEmpty ? 0 : bioLines.length;
  const bioOverflow = !speakerBioEmpty && bioActualLines > 3;
  ctx.fillStyle = BODY_COLOR;
  bioLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, RIGHT_X, 137.6 + idx * 26);
  });

  // 7. 議程標題（自動切換單行／雙行模式，上限 2 行）
  const talkTitleRaw = String(state.talkTitle || '');
  const talkTitleEmpty = talkTitleRaw.trim().length === 0;
  const talkTitleDisplay = talkTitleEmpty ? '徵求議程' : talkTitleRaw;
  ctx.font = '700 40px "GenKiGothic2TW", sans-serif';
  const titleLines = wrapTextLines(ctx, talkTitleDisplay, RIGHT_MAX_W, 3);
  const titleActualLines = talkTitleEmpty ? 0 : titleLines.length;
  const titleOverflow = !talkTitleEmpty && titleActualLines > 2;
  const titleMode = titleLines.length >= 2 ? 'double' : 'single';

  ctx.fillStyle = LIGHT_COLOR;
  titleLines.slice(0, 2).forEach((line, idx) => {
    drawSpacedText(ctx, line, RIGHT_X, 270.2 + idx * 48, 3);
  });

  // 8. 議程簡介（依標題行數動態調整起始 Y 與行數上限）
  const talkDescRaw = String(state.talkDesc || '');
  const talkDescEmpty = talkDescRaw.trim().length === 0;
  const talkDescDisplay = talkDescEmpty
    ? '徵求議程，不管是介紹你的 Side Project、文章、職場心得、程式、UI/UX 心得、程式社群介紹等，只要跟軟體工程師相關議題都歡迎上台分享。'
    : talkDescRaw;
  ctx.font = '400 20px "GenKiGothic2TW", sans-serif';
  const descLines = wrapTextLines(ctx, talkDescDisplay, RIGHT_MAX_W, 0);
  const descActualLines = talkDescEmpty ? 0 : descLines.length;
  const descMaxLines = titleMode === 'double' ? 5 : 6;
  const descStartY = titleMode === 'double' ? 356.6 : 312.6;
  const descOverflow = !talkDescEmpty && descActualLines > descMaxLines;

  ctx.fillStyle = BODY_COLOR;
  descLines.slice(0, descMaxLines).forEach((line, idx) => {
    ctx.fillText(line, RIGHT_X, descStartY + idx * 28);
  });

  // 9. 預覽模式繪製紅色超框警示框
  if (showGuides) {
    ctx.strokeStyle = WARN_COLOR;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    if (nameOverflow) {
      ctx.strokeRect(RIGHT_X - 6, 54, RIGHT_MAX_W + 12, 54);
    }
    if (bioOverflow) {
      ctx.strokeRect(RIGHT_X - 6, 114, RIGHT_MAX_W + 12, 82);
    }
    if (titleOverflow) {
      ctx.strokeRect(RIGHT_X - 6, 228, RIGHT_MAX_W + 12, 102);
    }
    if (descOverflow) {
      const boxY = titleMode === 'double' ? 334 : 290;
      const boxH = titleMode === 'double' ? 148 : 178;
      ctx.strokeRect(RIGHT_X - 6, boxY, RIGHT_MAX_W + 12, boxH);
    }
  }

  ctx.restore();

  const isValid =
    !speakerNameEmpty &&
    !speakerBioEmpty &&
    !talkTitleEmpty &&
    !talkDescEmpty &&
    !nameOverflow &&
    !bioOverflow &&
    !titleOverflow &&
    !descOverflow;

  return {
    isValid,
    titleMode,
    fields: {
      speakerName: {
        lines: speakerNameEmpty ? 0 : speakerNameRaw.replace(/\r\n/g, '\n').split('\n').length,
        max: 1,
        widthRatio: speakerNameEmpty ? 0 : Math.min(999, Math.round((nameWidth / RIGHT_MAX_W) * 100)),
        overflow: nameOverflow,
        empty: speakerNameEmpty,
      },
      speakerBio: {
        lines: bioActualLines,
        max: 3,
        overflow: bioOverflow,
        empty: speakerBioEmpty,
      },
      talkTitle: {
        lines: titleActualLines,
        max: 2,
        overflow: titleOverflow,
        empty: talkTitleEmpty,
      },
      talkDesc: {
        lines: descActualLines,
        max: descMaxLines,
        overflow: descOverflow,
        empty: talkDescEmpty,
      },
    },
  };
}

/**
 * 匯出獨立的 900 x 900 講者圓形裁切 PNG Data URL（圓外區域為透明）。
 * @param {object} state
 * @returns {string}
 */
export function exportCroppedAvatarPng(state) {
  const size = PHOTO_R * 2 * SCALE_FACTOR;
  const offscreen = document.createElement('canvas');
  offscreen.width = size;
  offscreen.height = size;
  const ctx = offscreen.getContext('2d');
  ctx.scale(SCALE_FACTOR, SCALE_FACTOR);

  ctx.save();
  ctx.beginPath();
  ctx.arc(PHOTO_R, PHOTO_R, PHOTO_R, 0, Math.PI * 2);
  ctx.clip();

  if (state.image && state.image.naturalWidth > 0 && state.image.naturalHeight > 0) {
    const safeZoom = Math.max(1, Number(state.zoom) || 1);
    const clamped = clampPhotoPan(state.image, safeZoom, state.panX, state.panY);
    const diameter = PHOTO_R * 2;
    const baseScale = Math.max(diameter / state.image.naturalWidth, diameter / state.image.naturalHeight);
    const effectiveScale = baseScale * safeZoom;
    const drawW = state.image.naturalWidth * effectiveScale;
    const drawH = state.image.naturalHeight * effectiveScale;
    const drawX = PHOTO_R - drawW / 2 + clamped.panX;
    const drawY = PHOTO_R - drawH / 2 + clamped.panY;
    ctx.drawImage(state.image, drawX, drawY, drawW, drawH);
  }
  ctx.restore();
  return offscreen.toDataURL('image/png');
}
