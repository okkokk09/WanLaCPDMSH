// Thai Official Public Holidays Database
// ฐานข้อมูลและ Array รายการวันหยุดราชการประจำปี พ.ศ. 2569–2571 และปีก่อนหน้า
// อ้างอิงตามประกาศสำนักนายกรัฐมนตรี และมติคณะรัฐมนตรี (ครม.)

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  yearBE: number; // พ.ศ. (เช่น 2569, 2570)
  description?: string;
  isSpecial?: boolean; // วันหยุดราชการกรณีพิเศษ
}

export interface HolidayInfo {
  date: string; // YYYY-MM-DD
  name: string;
  isSpecial?: boolean;
  source?: 'official' | 'google';
}

export interface ExternalHolidayInput {
  date: string;
  name: string;
  isSpecial?: boolean;
}

// ==========================================
// 1. Array รายการวันหยุดนักขัตฤกษ์ประจำปี 2569 (2026)
// ==========================================
export const HOLIDAYS_2569: PublicHoliday[] = [
  { date: '2026-01-01', name: 'วันขึ้นปีใหม่', yearBE: 2569 },
  { date: '2026-01-02', name: 'วันหยุดราชการกรณีพิเศษ (ปีใหม่)', yearBE: 2569, isSpecial: true },
  { date: '2026-03-03', name: 'วันมาฆบูชา', yearBE: 2569, description: 'ขึ้น 15 ค่ำ เดือน 3' },
  { date: '2026-04-06', name: 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช และวันที่ระลึกมหาจักรีบรมราชวงศ์ (วันจักรี)', yearBE: 2569 },
  { date: '2026-04-13', name: 'วันสงกรานต์', yearBE: 2569 },
  { date: '2026-04-14', name: 'วันสงกรานต์', yearBE: 2569 },
  { date: '2026-04-15', name: 'วันสงกรานต์', yearBE: 2569 },
  { date: '2026-05-01', name: 'วันแรงงานแห่งชาติ', yearBE: 2569 },
  { date: '2026-05-04', name: 'วันฉัตรมงคล', yearBE: 2569 },
  { date: '2026-05-11', name: 'วันพืชมงคลจรดพระนังคัลแรกนาขวัญ', yearBE: 2569 },
  { date: '2026-05-31', name: 'วันวิสาขบูชา', yearBE: 2569, description: 'ตรงกับวันอาทิตย์' },
  { date: '2026-06-01', name: 'วันหยุดชดเชยวันวิสาขบูชา', yearBE: 2569 },
  { date: '2026-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2569 },
  { date: '2026-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว', yearBE: 2569 },
  { date: '2026-07-29', name: 'วันอาสาฬหบูชา', yearBE: 2569, description: 'ขึ้น 15 ค่ำ เดือน 8' },
  { date: '2026-07-30', name: 'วันเข้าพรรษา', yearBE: 2569, description: 'แรม 1 ค่ำ เดือน 8' },
  { date: '2026-08-12', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ', yearBE: 2569 },
  { date: '2026-10-13', name: 'วันนวมินทรมหาราช', yearBE: 2569 },
  { date: '2026-10-23', name: 'วันปิยมหาราช', yearBE: 2569 },
  { date: '2026-12-05', name: 'วันคล้ายวันพระบรมราชสมภพ ร.9 / วันชาติ / วันพ่อแห่งชาติ', yearBE: 2569, description: 'ตรงกับวันเสาร์' },
  { date: '2026-12-07', name: 'วันหยุดชดเชยวันพ่อแห่งชาติ', yearBE: 2569 },
  { date: '2026-12-10', name: 'วันรัฐธรรมนูญ', yearBE: 2569 },
  {
    date: '2026-12-16',
    name: 'วันหยุดราชการกรณีพิเศษ (พระราชพิธีถวายพระเพลิงพระบรมศพ สมเด็จพระบรมราชชนนีพันปีหลวง)',
    yearBE: 2569,
    description: 'ตามมติคณะรัฐมนตรี',
    isSpecial: true,
  },
  { date: '2026-12-31', name: 'วันสิ้นปี', yearBE: 2569 },
];

// ==========================================
// 2. Array รายการวันหยุดนักขัตฤกษ์ประจำปี 2570 (2027)
// ==========================================
export const HOLIDAYS_2570: PublicHoliday[] = [
  { date: '2027-01-01', name: 'วันขึ้นปีใหม่', yearBE: 2570 },
  { date: '2027-02-21', name: 'วันมาฆบูชา', yearBE: 2570, description: 'ตรงกับวันอาทิตย์ (ขึ้น 15 ค่ำ เดือน 3)' },
  { date: '2027-02-22', name: 'วันหยุดชดเชยวันมาฆบูชา', yearBE: 2570 },
  { date: '2027-04-06', name: 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช และวันที่ระลึกมหาจักรีบรมราชวงศ์ (วันจักรี)', yearBE: 2570 },
  { date: '2027-04-13', name: 'วันสงกรานต์', yearBE: 2570 },
  { date: '2027-04-14', name: 'วันสงกรานต์', yearBE: 2570 },
  { date: '2027-04-15', name: 'วันสงกรานต์', yearBE: 2570 },
  { date: '2027-05-01', name: 'วันแรงงานแห่งชาติ', yearBE: 2570, description: 'ตรงกับวันเสาร์' },
  { date: '2027-05-03', name: 'วันหยุดชดเชยวันแรงงานแห่งชาติ', yearBE: 2570 },
  { date: '2027-05-04', name: 'วันฉัตรมงคล', yearBE: 2570 },
  { date: '2027-05-10', name: 'วันพืชมงคลจรดพระนังคัลแรกนาขวัญ', yearBE: 2570 },
  { date: '2027-05-20', name: 'วันวิสาขบูชา', yearBE: 2570, description: 'ขึ้น 15 ค่ำ เดือน 6' },
  { date: '2027-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2570 },
  { date: '2027-07-17', name: 'วันอาสาฬหบูชา', yearBE: 2570, description: 'ตรงกับวันเสาร์' },
  { date: '2027-07-18', name: 'วันเข้าพรรษา', yearBE: 2570, description: 'ตรงกับวันอาทิตย์' },
  { date: '2027-07-19', name: 'วันหยุดชดเชยวันอาสาฬหบูชา', yearBE: 2570 },
  { date: '2027-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว', yearBE: 2570 },
  { date: '2027-08-12', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ', yearBE: 2570 },
  { date: '2027-10-13', name: 'วันนวมินทรมหาราช', yearBE: 2570 },
  { date: '2027-10-23', name: 'วันปิยมหาราช', yearBE: 2570, description: 'ตรงกับวันเสาร์' },
  { date: '2027-10-25', name: 'วันหยุดชดเชยวันปิยมหาราช', yearBE: 2570 },
  { date: '2027-12-05', name: 'วันคล้ายวันพระบรมราชสมภพ ร.9 / วันชาติ / วันพ่อแห่งชาติ', yearBE: 2570, description: 'ตรงกับวันอาทิตย์' },
  { date: '2027-12-06', name: 'วันหยุดชดเชยวันพ่อแห่งชาติ', yearBE: 2570 },
  { date: '2027-12-10', name: 'วันรัฐธรรมนูญ', yearBE: 2570 },
  { date: '2027-12-31', name: 'วันสิ้นปี', yearBE: 2570 },
];

// ==========================================
// 3. Array รายการวันหยุดนักขัตฤกษ์ประจำปี 2571 (2028)
// ==========================================
export const HOLIDAYS_2571: PublicHoliday[] = [
  { date: '2028-01-01', name: 'วันขึ้นปีใหม่', yearBE: 2571, description: 'ตรงกับวันเสาร์' },
  { date: '2028-01-03', name: 'วันหยุดชดเชยวันขึ้นปีใหม่', yearBE: 2571 },
  { date: '2028-02-10', name: 'วันมาฆบูชา', yearBE: 2571, description: 'ขึ้น 15 ค่ำ เดือน 3' },
  { date: '2028-04-06', name: 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช และวันที่ระลึกมหาจักรีบรมราชวงศ์ (วันจักรี)', yearBE: 2571 },
  { date: '2028-04-13', name: 'วันสงกรานต์', yearBE: 2571 },
  { date: '2028-04-14', name: 'วันสงกรานต์', yearBE: 2571 },
  { date: '2028-04-15', name: 'วันสงกรานต์', yearBE: 2571, description: 'ตรงกับวันเสาร์' },
  { date: '2028-04-17', name: 'วันหยุดชดเชยวันสงกรานต์', yearBE: 2571 },
  { date: '2028-05-01', name: 'วันแรงงานแห่งชาติ', yearBE: 2571 },
  { date: '2028-05-04', name: 'วันฉัตรมงคล', yearBE: 2571 },
  { date: '2028-05-08', name: 'วันวิสาขบูชา', yearBE: 2571, description: 'ขึ้น 15 ค่ำ เดือน 6' },
  { date: '2028-05-15', name: 'วันพืชมงคลจรดพระนังคัลแรกนาขวัญ', yearBE: 2571 },
  { date: '2028-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2571, description: 'ตรงกับวันเสาร์' },
  { date: '2028-06-05', name: 'วันหยุดชดเชยวันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2571 },
  { date: '2028-07-06', name: 'วันอาสาฬหบูชา', yearBE: 2571, description: 'ขึ้น 15 ค่ำ เดือน 8' },
  { date: '2028-07-07', name: 'วันเข้าพรรษา', yearBE: 2571, description: 'แรม 1 ค่ำ เดือน 8' },
  { date: '2028-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว', yearBE: 2571 },
  { date: '2028-08-12', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ', yearBE: 2571, description: 'ตรงกับวันเสาร์' },
  { date: '2028-08-14', name: 'วันหยุดชดเชยวันแม่แห่งชาติ', yearBE: 2571 },
  { date: '2028-10-13', name: 'วันนวมินทรมหาราช', yearBE: 2571 },
  { date: '2028-10-23', name: 'วันปิยมหาราช', yearBE: 2571 },
  { date: '2028-12-05', name: 'วันคล้ายวันพระบรมราชสมภพ ร.9 / วันชาติ / วันพ่อแห่งชาติ', yearBE: 2571 },
  { date: '2028-12-10', name: 'วันรัฐธรรมนูญ', yearBE: 2571, description: 'ตรงกับวันอาทิตย์' },
  { date: '2028-12-11', name: 'วันหยุดชดเชยวันรัฐธรรมนูญ', yearBE: 2571 },
  { date: '2028-12-31', name: 'วันสิ้นปี', yearBE: 2571, description: 'ตรงกับวันอาทิตย์' },
];

// ==========================================
// 4. Array รวมวันหยุดทางการทั้งหมด (2567 - 2571)
// ==========================================
export const ALL_OFFICIAL_HOLIDAYS: PublicHoliday[] = [
  // ปี 2567 (2024)
  { date: '2024-01-01', name: 'วันขึ้นปีใหม่', yearBE: 2567 },
  { date: '2024-02-24', name: 'วันมาฆบูชา', yearBE: 2567 },
  { date: '2024-02-26', name: 'วันหยุดชดเชยวันมาฆบูชา', yearBE: 2567 },
  { date: '2024-04-06', name: 'วันจักรี', yearBE: 2567 },
  { date: '2024-04-08', name: 'วันหยุดชดเชยวันจักรี', yearBE: 2567 },
  { date: '2024-04-13', name: 'วันสงกรานต์', yearBE: 2567 },
  { date: '2024-04-14', name: 'วันสงกรานต์', yearBE: 2567 },
  { date: '2024-04-15', name: 'วันสงกรานต์', yearBE: 2567 },
  { date: '2024-04-16', name: 'วันหยุดชดเชยวันสงกรานต์', yearBE: 2567 },
  { date: '2024-05-01', name: 'วันแรงงานแห่งชาติ', yearBE: 2567 },
  { date: '2024-05-04', name: 'วันฉัตรมงคล', yearBE: 2567 },
  { date: '2024-05-06', name: 'วันหยุดชดเชยวันฉัตรมงคล', yearBE: 2567 },
  { date: '2024-05-10', name: 'วันพืชมงคล', yearBE: 2567 },
  { date: '2024-05-22', name: 'วันวิสาขบูชา', yearBE: 2567 },
  { date: '2024-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2567 },
  { date: '2024-07-20', name: 'วันอาสาฬหบูชา', yearBE: 2567 },
  { date: '2024-07-21', name: 'วันเข้าพรรษา', yearBE: 2567 },
  { date: '2024-07-22', name: 'วันหยุดชดเชยวันอาสาฬหบูชา', yearBE: 2567 },
  { date: '2024-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว', yearBE: 2567 },
  { date: '2024-07-29', name: 'วันหยุดชดเชยวันเฉลิมพระชนมพรรษา ร.10', yearBE: 2567 },
  { date: '2024-08-12', name: 'วันแม่แห่งชาติ', yearBE: 2567 },
  { date: '2024-10-13', name: 'วันนวมินทรมหาราช', yearBE: 2567 },
  { date: '2024-10-14', name: 'วันหยุดชดเชยวันนวมินทรมหาราช', yearBE: 2567 },
  { date: '2024-10-23', name: 'วันปิยมหาราช', yearBE: 2567 },
  { date: '2024-12-05', name: 'วันพ่อแห่งชาติ / วันชาติ', yearBE: 2567 },
  { date: '2024-12-10', name: 'วันรัฐธรรมนูญ', yearBE: 2567 },
  { date: '2024-12-31', name: 'วันสิ้นปี', yearBE: 2567 },

  // ปี 2568 (2025)
  { date: '2025-01-01', name: 'วันขึ้นปีใหม่', yearBE: 2568 },
  { date: '2025-02-12', name: 'วันมาฆบูชา', yearBE: 2568 },
  { date: '2025-04-06', name: 'วันจักรี', yearBE: 2568 },
  { date: '2025-04-07', name: 'วันหยุดชดเชยวันจักรี', yearBE: 2568 },
  { date: '2025-04-13', name: 'วันสงกรานต์', yearBE: 2568 },
  { date: '2025-04-14', name: 'วันสงกรานต์', yearBE: 2568 },
  { date: '2025-04-15', name: 'วันสงกรานต์', yearBE: 2568 },
  { date: '2025-04-16', name: 'วันหยุดชดเชยวันสงกรานต์', yearBE: 2568 },
  { date: '2025-05-01', name: 'วันแรงงานแห่งชาติ', yearBE: 2568 },
  { date: '2025-05-04', name: 'วันฉัตรมงคล', yearBE: 2568 },
  { date: '2025-05-05', name: 'วันหยุดชดเชยวันฉัตรมงคล', yearBE: 2568 },
  { date: '2025-05-09', name: 'วันพืชมงคล', yearBE: 2568 },
  { date: '2025-05-11', name: 'วันวิสาขบูชา', yearBE: 2568 },
  { date: '2025-05-12', name: 'วันหยุดชดเชยวันวิสาขบูชา', yearBE: 2568 },
  { date: '2025-06-02', name: 'วันหยุดราชการกรณีพิเศษ', yearBE: 2568, isSpecial: true },
  { date: '2025-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', yearBE: 2568 },
  { date: '2025-07-10', name: 'วันอาสาฬหบูชา', yearBE: 2568 },
  { date: '2025-07-11', name: 'วันเข้าพรรษา', yearBE: 2568 },
  { date: '2025-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว', yearBE: 2568 },
  { date: '2025-08-11', name: 'วันหยุดราชการกรณีพิเศษ', yearBE: 2568, isSpecial: true },
  { date: '2025-08-12', name: 'วันแม่แห่งชาติ', yearBE: 2568 },
  { date: '2025-10-13', name: 'วันนวมินทรมหาราช', yearBE: 2568 },
  { date: '2025-10-23', name: 'วันปิยมหาราช', yearBE: 2568 },
  { date: '2025-12-05', name: 'วันพ่อแห่งชาติ / วันชาติ', yearBE: 2568 },
  { date: '2025-12-10', name: 'วันรัฐธรรมนูญ', yearBE: 2568 },
  { date: '2025-12-31', name: 'วันสิ้นปี', yearBE: 2568 },

  // ปี 2569, 2570 & 2571
  ...HOLIDAYS_2569,
  ...HOLIDAYS_2570,
  ...HOLIDAYS_2571,
];

// Map วันหยุดตามวันที่ YYYY-MM-DD เพื่อการค้นหาเร็ว (O(1))
export const THAI_HOLIDAYS_BY_DATE: Record<string, string> = ALL_OFFICIAL_HOLIDAYS.reduce(
  (acc, h) => {
    acc[h.date] = h.name;
    return acc;
  },
  {} as Record<string, string>
);

const THAI_HOLIDAY_DETAILS_BY_DATE: Record<string, PublicHoliday> = ALL_OFFICIAL_HOLIDAYS.reduce(
  (acc, h) => {
    acc[h.date] = h;
    return acc;
  },
  {} as Record<string, PublicHoliday>
);

// แคชวันหยุดที่ดึงอัตโนมัติจาก Google Calendar (วันหยุดพิเศษตามมติ ครม. ที่ประกาศเพิ่มในอนาคต)
const EXTERNAL_HOLIDAYS_STORAGE_KEY = 'leave_system_external_holidays_v1';
let externalHolidaysByDate: Record<string, HolidayInfo> = {};

// โหลดแคชวันหยุดภายนอกจาก localStorage ตอนเริ่มต้น (หากเคยซิงก์ไว้แล้ว)
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(EXTERNAL_HOLIDAYS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.date === 'string' && typeof item.name === 'string') {
            externalHolidaysByDate[item.date] = {
              date: item.date,
              name: item.name,
              isSpecial: Boolean(item.isSpecial),
              source: 'google',
            };
          }
        }
      }
    }
  }
} catch {
  // ละเว้นกรณีเบราว์เซอร์จำกัดสิทธิ์ localStorage
}

/**
 * อัปเดตรายการวันหยุดจากแหล่งภายนอก (เช่น Google Calendar วันหยุดราชการไทย)
 * โดยรายการที่ยังไม่มีในฐานข้อมูลหลักจะถูกนำมาเพิ่มเป็นวันหยุดพิเศษ/เพิ่มเติมให้อัตโนมัติ
 */
export function setExternalHolidays(list: ExternalHolidayInput[]): number {
  if (!Array.isArray(list)) return 0;
  const nextMap: Record<string, HolidayInfo> = {};
  const validItems: ExternalHolidayInput[] = [];

  for (const item of list) {
    if (!item || typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) continue;
    const cleanName = String(item.name || '').trim();
    if (!cleanName) continue;

    // หากเป็นวันที่ไม่ได้อยู่ในวันหยุดประจำปีคงที่ และไม่ได้อยู่ในฐานข้อมูลหลัก ให้ถือเป็นวันหยุดเพิ่มเติม/กรณีพิเศษ
    const mmdd = item.date.slice(5);
    const isSpecial =
      typeof item.isSpecial === 'boolean'
        ? item.isSpecial
        : !THAI_HOLIDAY_DETAILS_BY_DATE[item.date] && !RECURRING_FIXED_HOLIDAYS[mmdd];

    nextMap[item.date] = {
      date: item.date,
      name: cleanName,
      isSpecial,
      source: 'google',
    };
    validItems.push({ date: item.date, name: cleanName, isSpecial });
  }

  externalHolidaysByDate = nextMap;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(EXTERNAL_HOLIDAYS_STORAGE_KEY, JSON.stringify(validItems));
    }
  } catch {
    // ละเว้นกรณี localStorage เต็มหรือไม่พร้อมใช้งาน
  }

  return validItems.length;
}

// วันหยุดประจำปีที่ตรงกับวันที่เดิมเสมอ (Recurring fixed annual holidays fallback)
export const RECURRING_FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': 'วันขึ้นปีใหม่',
  '04-06': 'วันจักรี',
  '04-13': 'วันสงกรานต์',
  '04-14': 'วันสงกรานต์',
  '04-15': 'วันสงกรานต์',
  '05-01': 'วันแรงงานแห่งชาติ',
  '05-04': 'วันฉัตรมงคล',
  '06-03': 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี',
  '07-28': 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว',
  '08-12': 'วันแม่แห่งชาติ',
  '10-13': 'วันนวมินทรมหาราช',
  '10-23': 'วันปิยมหาราช',
  '12-05': 'วันพ่อแห่งชาติ / วันชาติ',
  '12-10': 'วันรัฐธรรมนูญ',
  '12-31': 'วันสิ้นปี',
};

/**
 * ดึงข้อมูลวันหยุดสำหรับวันที่ระบุ (YYYY-MM-DD)
 * ลำดับความสำคัญ: ฐานข้อมูลวันหยุดทางการในระบบ -> วันหยุดพิเศษ/นักขัตฤกษ์ที่ดึงจาก Google Calendar -> วันหยุดประจำปีคงที่
 */
export function getHolidayInfo(dateStr: string): HolidayInfo | null {
  if (!dateStr) return null;
  const official = THAI_HOLIDAY_DETAILS_BY_DATE[dateStr];
  if (official) {
    return {
      date: dateStr,
      name: official.name,
      isSpecial: Boolean(official.isSpecial),
      source: 'official',
    };
  }
  const external = externalHolidaysByDate[dateStr];
  if (external) {
    return external;
  }
  const mmdd = dateStr.slice(5);
  if (RECURRING_FIXED_HOLIDAYS[mmdd]) {
    return { date: dateStr, name: RECURRING_FIXED_HOLIDAYS[mmdd], isSpecial: false, source: 'official' };
  }
  return null;
}

/**
 * ตรวจสอบว่าวันที่ระบุเป็นวันหยุดราชการ/นักขัตฤกษ์หรือไม่
 */
export function isThaiPublicHoliday(dateStr: string): boolean {
  return getHolidayInfo(dateStr) !== null;
}

/**
 * ค้นหารายการวันหยุดราชการทั้งหมดที่อยู่ในช่วงวันที่กำหนด (startDate ถึง endDate)
 */
export function getHolidaysInRange(startDateStr: string, endDateStr: string): PublicHoliday[] {
  if (!startDateStr || !endDateStr || startDateStr > endDateStr) return [];
  const list: PublicHoliday[] = [];
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T00:00:00');
  const cur = new Date(start);

  while (cur <= end) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    const dStr = `${y}-${m}-${d}`;
    const hol = getHolidayInfo(dStr);
    if (hol) {
      const yearBE = y + 543;
      list.push({
        date: dStr,
        name: hol.name,
        yearBE,
      });
    }
    cur.setDate(cur.getDate() + 1);
  }

  return list;
}
