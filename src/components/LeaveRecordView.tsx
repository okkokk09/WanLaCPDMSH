import React, { useState, useMemo } from 'react';
import {
  Search,
  PlusCircle,
  FileSpreadsheet,
  FileText,
  Trash2,
  Pencil,
  Ban,
  RotateCcw,
  ArrowUpDown,
  Calendar,
  CheckCircle,
  Clock,
  Printer,
  FolderOpen,
} from 'lucide-react';
import type { Staff, LeaveRecord } from '../types';
import { LEAVE_TYPES, LEAVE_TYPE_MAP, WORK_GROUPS } from '../utils/constants';
import {
  formatThaiDateShort,
  formatBinderMonthLabel,
  getFiscalYear,
  getCurrentFiscalYear,
  getAvailableFiscalYears,
  formatFiscalYearLabel,
} from '../utils/dateUtils';
import { exportRecordsToExcel, exportRecordsToCsv } from '../utils/storage';

/**
 * โครงสร้าง Props ของหน้าจอประวัติการลา (LeaveRecordView)
 */
interface LeaveRecordViewProps {
  staffList: Staff[];                                         // รายชื่อบุคลากรทั้งหมด
  records: LeaveRecord[];                                     // รายการประวัติการลาทั้งหมด
  onOpenNewLeave: () => void;                                 // ฟังก์ชันเปิด Modal บันทึกการลาใหม่
  onEditRecord?: (record: LeaveRecord) => void;               // ฟังก์ชันแก้ไขรายการลา (เช่น กรอก Ref ID ย้อนหลัง)
  onToggleCancelRecord?: (recordId: string, nextStatus: 'rejected' | 'approved') => void; // ยกเลิกวันลา (คืนวันลา) หรือกู้คืน
  onDeleteRecord: (recordId: string) => void;                 // ฟังก์ชันลบรายการลา
  onOpenPrintLeave?: (record: LeaveRecord) => void;           // ฟังก์ชันเปิดพิมพ์ใบลามาตรฐาน
  selectedFiscalYear?: number | 'all';                       // ปีงบประมาณที่เลือกจาก Navbar หรือ State ส่วนกลาง
  availableFiscalYears?: number[];                            // รายการปีงบประมาณที่มีข้อมูล
  onSelectFiscalYear?: (fy: number | 'all') => void;          // ฟังก์ชันสลับปีงบประมาณ
}

/**
 * คอมโพเนนต์หน้าจอแสดงและค้นหาประวัติการลาทั้งหมด (LeaveRecordView)
 * แยกข้อมูลตามปีงบประมาณอย่างชัดเจน (ไม่นำวันลาของปีงบประมาณ 2569 และ 2570 มาปนกัน)
 */
export const LeaveRecordView: React.FC<LeaveRecordViewProps> = ({
  staffList,
  records,
  onOpenNewLeave,
  onEditRecord,
  onToggleCancelRecord,
  onDeleteRecord,
  onOpenPrintLeave,
  selectedFiscalYear: selectedFiscalYearProp,
  availableFiscalYears: availableFiscalYearsProp,
  onSelectFiscalYear: onSelectFiscalYearProp,
}) => {
  const currentFY = getCurrentFiscalYear();
  // สถานะช่องค้นหาและตัวกรองต่างๆ
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all'); // กรองตามเดือนของแฟ้ม (YYYY-MM) สำหรับพิมพ์ใบปะหน้าแฟ้มรายเดือน
  const [sortOrder, setSortOrder] = useState<'date_desc' | 'date_asc' | 'ref_asc' | 'ref_desc'>('date_desc');
  const [localFiscalYear, setLocalFiscalYear] = useState<number>(currentFY);

  // ปีงบประมาณที่ใช้งานจริง (แยกขาดแต่ละปีงบประมาณ ไม่ปนกัน)
  const activeFiscalYear =
    selectedFiscalYearProp && selectedFiscalYearProp !== 'all'
      ? selectedFiscalYearProp
      : localFiscalYear;

  // รายการปีงบประมาณทั้งหมดที่มีข้อมูล
  const availableFiscalYearsList = useMemo(() => {
    return availableFiscalYearsProp ?? getAvailableFiscalYears(records);
  }, [availableFiscalYearsProp, records]);

  // จัดการการเปลี่ยนปีงบประมาณ (พร้อมรีเซ็ตตัวกรองเดือนกลับเป็นทุกเดือน)
  const handleFiscalYearChange = (fy: number) => {
    setSelectedMonth('all');
    if (onSelectFiscalYearProp) {
      onSelectFiscalYearProp(fy);
    } else {
      setLocalFiscalYear(fy);
    }
  };

  // รายการ 12 เดือนของปีงบประมาณที่เลือก (เรียงตามตัวคั่นแฟ้ม ต.ค. -> ก.ย.)
  const fiscalYearMonths = useMemo(() => {
    const startYearCE = activeFiscalYear - 544; // ต.ค. - ธ.ค.
    const endYearCE = activeFiscalYear - 543;   // ม.ค. - ก.ย.
    const monthsOrder = [
      { y: startYearCE, m: 10 },
      { y: startYearCE, m: 11 },
      { y: startYearCE, m: 12 },
      { y: endYearCE, m: 1 },
      { y: endYearCE, m: 2 },
      { y: endYearCE, m: 3 },
      { y: endYearCE, m: 4 },
      { y: endYearCE, m: 5 },
      { y: endYearCE, m: 6 },
      { y: endYearCE, m: 7 },
      { y: endYearCE, m: 8 },
      { y: endYearCE, m: 9 },
    ];
    return monthsOrder.map(({ y, m }) => {
      const ym = `${y}-${String(m).padStart(2, '0')}`;
      return {
        value: ym,
        label: formatBinderMonthLabel(`${ym}-01`),
      };
    });
  }, [activeFiscalYear]);

  // แผนผัง Map เพื่อค้นหาข้อมูลบุคลากรจาก staffId ได้อย่างรวดเร็ว (O(1))
  const staffMap = useMemo(() => new Map(staffList.map((s) => [s.id, s])), [staffList]);

  // รายชื่อกลุ่มงานทั้งหมดที่ไม่ซ้ำกันสำหรับแสดงใน Dropdown
  const departments = useMemo(() => {
    return Array.from(new Set([...WORK_GROUPS, ...staffList.map((s) => s.department)]));
  }, [staffList]);

  // กรองรายการประวัติการลาตามเงื่อนไขที่เลือกทั้งหมด
  const filteredRecords = useMemo(() => {
    return records
      .filter((r) => {
        const staff = staffMap.get(r.staffId);
        const staffName = staff?.name?.toLowerCase() || '';
        const staffPos = staff?.position?.toLowerCase() || '';
        const reason = r.reason?.toLowerCase() || '';
        const refId = (r.refId || '').toLowerCase();
        const binderMonth = formatBinderMonthLabel(r.startDate).toLowerCase();
        const query = searchQuery.toLowerCase().trim();

        // 1. กรองแยกตามปีงบประมาณอย่างเด็ดขาด (คำนวณจากวันที่เริ่มลา startDate)
        if (getFiscalYear(r.startDate) !== activeFiscalYear) {
          return false;
        }

        // 2. กรองตามคำค้นหา (ชื่อบุคลากร, เลขที่รับ Ref ID, เดือน/ปีตัวคั่นแฟ้ม, ตำแหน่ง หรือเหตุผลการลา)
        if (
          query &&
          !staffName.includes(query) &&
          !refId.includes(query) &&
          !binderMonth.includes(query) &&
          !staffPos.includes(query) &&
          !reason.includes(query)
        ) {
          return false;
        }

        // 3. กรองตามประเภทการลา
        if (selectedType !== 'all' && r.leaveTypeId !== selectedType) {
          return false;
        }

        // 4. กรองตามกลุ่มงาน / ฝ่าย
        if (selectedDept !== 'all' && staff?.department !== selectedDept) {
          return false;
        }

        // 5. กรองตามรายบุคคล
        if (selectedStaffId !== 'all' && r.staffId !== selectedStaffId) {
          return false;
        }

        // 6. กรองตามเดือนของแฟ้ม (YYYY-MM)
        if (selectedMonth !== 'all' && !r.startDate.startsWith(selectedMonth)) {
          return false;
        }

        return true;
      })
      // จัดเรียงตามวันที่ลา หรือตามเลขที่รับ (Ref ID) แบบเรียงตัวเลขธรรมชาติ (70-001 -> 70-040)
      .sort((a, b) => {
        if (sortOrder === 'ref_asc' || sortOrder === 'ref_desc') {
          const refA = (a.refId || '').trim();
          const refB = (b.refId || '').trim();
          // รายการที่ยังไม่มีเลขที่รับให้ไปอยู่ท้ายสุดเสมอ
          if (!refA && !refB) {
            return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
          }
          if (!refA) return 1;
          if (!refB) return -1;
          const cmp = refA.localeCompare(refB, 'th', { numeric: true, sensitivity: 'base' });
          if (cmp !== 0) return sortOrder === 'ref_asc' ? cmp : -cmp;
          return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        }
        const diff = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        return sortOrder === 'date_desc' ? -diff : diff;
      });
  }, [records, staffMap, searchQuery, selectedType, selectedDept, selectedStaffId, selectedMonth, activeFiscalYear, sortOrder]);

  // คำนวณผลรวมจำนวนวันลาของรายการที่กรองได้ (ไม่นับรวมรายการที่ยกเลิกวันลาแล้ว)
  const totalFilteredDays = useMemo(() => {
    return filteredRecords
      .filter((r) => r.status !== 'rejected')
      .reduce((sum, r) => sum + r.daysCount, 0);
  }, [filteredRecords]);

  // จำนวนรายการที่ถูกยกเลิกวันลาในรายการที่กรองได้
  const cancelledCount = useMemo(() => {
    return filteredRecords.filter((r) => r.status === 'rejected').length;
  }, [filteredRecords]);

  const hasSubFilters =
    Boolean(searchQuery.trim()) ||
    selectedType !== 'all' ||
    selectedDept !== 'all' ||
    selectedStaffId !== 'all' ||
    selectedMonth !== 'all';

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-4 animate-in fade-in duration-200 pr-1">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">ประวัติและบันทึกการลา</h2>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {formatFiscalYearLabel(activeFiscalYear, true)}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            แสดงข้อมูลเฉพาะปีงบประมาณ {activeFiscalYear} (แยกข้อมูลระหว่างปีงบฯ 2569 และ 2570 อย่างชัดเจน)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Fiscal Year Pill Switcher */}
          <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 gap-1">
            {availableFiscalYearsList.map((fy) => {
              const isSelected = activeFiscalYear === fy;
              return (
                <button
                  key={fy}
                  type="button"
                  onClick={() => handleFiscalYearChange(fy)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  ปีงบฯ {fy}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => exportRecordsToExcel(filteredRecords, staffList)}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="ส่งออกรายการตามที่กรองไว้เป็นไฟล์ Excel (รวมเลขที่รับ Ref ID)"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>ส่งออก Excel</span>
          </button>
          <button
            onClick={() => exportRecordsToCsv(filteredRecords, staffList)}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="ส่งออกรายการตามที่กรองไว้เป็นไฟล์ CSV (UTF-8 BOM รวมเลขที่รับ Ref ID)"
          >
            <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>ส่งออก CSV</span>
          </button>
          <button
            onClick={onOpenNewLeave}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>บันทึกการลาใหม่</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Fiscal Year Filter */}
          <div>
            <select
              value={activeFiscalYear}
              onChange={(e) => {
                handleFiscalYearChange(parseInt(e.target.value, 10));
              }}
              className="w-full px-3 py-2 bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer shadow-2xs"
              title="เลือกสลับดูข้อมูลตามปีงบประมาณ"
            >
              {availableFiscalYearsList.map((fy) => (
                <option key={fy} value={fy} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold">
                  {formatFiscalYearLabel(fy)}
                </option>
              ))}
            </select>
          </div>

          {/* Monthly Binder Filter */}
          <div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs"
              title="กรองตามเดือนของแฟ้ม (สำหรับพิมพ์ใบปะหน้าแฟ้มรายเดือน)"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                ทุกเดือน (ต.ค.–ก.ย.)
              </option>
              {fiscalYearMonths.map((m) => (
                <option key={m.value} value={m.value} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  แฟ้มเดือน: {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, เลขที่รับ (เช่น 70-001), เหตุผล..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>

          {/* Leave type filter */}
          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">ทุกประเภทการลา</option>
              {LEAVE_TYPES.map((t) => (
                <option key={t.id} value={t.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Department filter */}
          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">ทุกกลุ่มงาน</option>
              {departments.map((dept) => (
                <option key={dept} value={dept} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Staff filter */}
          <div>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">บุคลากรทุกคน</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {s.name} ({s.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Count summary bar & Sort toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div>
            พบข้อมูลการลาในปีงบประมาณ <b>{activeFiscalYear}</b> ทั้งหมด{' '}
            <b className="text-slate-800 dark:text-slate-200">{filteredRecords.length}</b> รายการ (รวมวันลาที่ใช้จริง{' '}
            <b className="text-indigo-600 dark:text-indigo-400">{totalFilteredDays}</b> วัน
            {cancelledCount > 0 && (
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                {' '}• ยกเลิกวันลา {cancelledCount} รายการ
              </span>
            )}
            )
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px]">
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'date_desc' | 'date_asc' | 'ref_asc' | 'ref_desc')}
                className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold focus:outline-hidden cursor-pointer"
                title="เลือกรูปแบบการเรียงลำดับข้อมูล"
              >
                <option value="date_desc" className="bg-white dark:bg-slate-900">เรียง: วันที่ลาล่าสุดอยู่บน</option>
                <option value="date_asc" className="bg-white dark:bg-slate-900">เรียง: วันที่ลาเก่าไปใหม่ (ต.ค.–ก.ย.)</option>
                <option value="ref_asc" className="bg-white dark:bg-slate-900">เรียง: เลขที่รับ น้อย → มาก (001 → ล่าสุด)</option>
                <option value="ref_desc" className="bg-white dark:bg-slate-900">เรียง: เลขที่รับ มาก → น้อย (ล่าสุด → 001)</option>
              </select>
            </div>
            {hasSubFilters && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedType('all');
                  setSelectedDept('all');
                  setSelectedStaffId('all');
                  setSelectedMonth('all');
                }}
                className="text-xs text-rose-500 hover:text-rose-700 font-medium cursor-pointer"
              >
                ล้างตัวกรองการค้นหา
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              ไม่พบรายการบันทึกการลาในปีงบประมาณ {activeFiscalYear}
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              ลองปรับเปลี่ยนคำค้นหา หรือสลับปีงบประมาณด้านบนเพื่อดูข้อมูลปีอื่น
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
                  <th
                    onClick={() => setSortOrder((prev) => (prev === 'ref_asc' ? 'ref_desc' : 'ref_asc'))}
                    className="py-3 px-4 whitespace-nowrap cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 select-none"
                    title="คลิกเพื่อเรียงตามเลขที่รับ (น้อย→มาก / มาก→น้อย)"
                  >
                    <span className="inline-flex items-center gap-1">
                      <span>เลขที่รับ (อ้างอิงแฟ้ม)</span>
                      <ArrowUpDown className={`w-3 h-3 ${sortOrder === 'ref_asc' || sortOrder === 'ref_desc' ? 'text-indigo-600 dark:text-indigo-400' : 'opacity-40'}`} />
                    </span>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">เดือน/ปี (ตัวคั่นแฟ้ม)</th>
                  <th className="py-3 px-4">บุคลากร</th>
                  <th className="py-3 px-4">ประเภทการลา</th>
                  <th className="py-3 px-4">ช่วงวันที่ลา</th>
                  <th className="py-3 px-4 text-center">จำนวนวัน</th>
                  <th className="py-3 px-4">เหตุผล / หมายเหตุ</th>
                  <th className="py-3 px-4 text-center">สถานะ</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map((r) => {
                  const staff = staffMap.get(r.staffId);
                  const leaveType = LEAVE_TYPE_MAP.get(r.leaveTypeId);
                  const isCancelled = r.status === 'rejected';

                  return (
                    <tr
                      key={r.id}
                      className={`transition-colors ${
                        isCancelled
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50/70 dark:hover:bg-rose-950/35'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {/* Ref ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {r.refId ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono font-bold text-xs">
                            {r.refId}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 font-medium">-</span>
                        )}
                      </td>

                      {/* Binder Month Divider */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold">
                          <FolderOpen className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          <span>{formatBinderMonthLabel(r.startDate)}</span>
                        </span>
                      </td>

                      {/* Staff */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">{staff?.name || '-'}</div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {staff?.department} • {staff?.position}
                        </div>
                      </td>

                      {/* Leave Type */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                            leaveType?.color.badge || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${leaveType?.color.dot}`} />
                          {leaveType?.name || r.leaveTypeId}
                        </span>
                      </td>

                      {/* Date Range */}
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                        <div className={isCancelled ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                          {formatThaiDateShort(r.startDate)}
                          {r.startDate !== r.endDate && (
                            <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                              ถึง {formatThaiDateShort(r.endDate)}
                            </span>
                          )}
                        </div>
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          ปีงบฯ {getFiscalYear(r.startDate)}
                        </span>
                      </td>

                      {/* Days count */}
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900 dark:text-white">
                        {isCancelled ? (
                          <div className="flex flex-col items-center">
                            <span className="line-through text-slate-400 dark:text-slate-500 font-medium">
                              {r.daysCount} วัน
                            </span>
                            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              (คืนวันลาแล้ว)
                            </span>
                          </div>
                        ) : (
                          <span>{r.daysCount} วัน</span>
                        )}
                      </td>

                      {/* Reason */}
                      <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                        {r.reason || <span className="text-slate-300 dark:text-slate-600">-</span>}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            r.status === 'rejected'
                              ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                              : r.status === 'approved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {r.status === 'rejected' ? (
                            <>
                              <Ban className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                              ยกเลิกวันลา
                            </>
                          ) : r.status === 'approved' ? (
                            <>
                              <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              อนุมัติ
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              รอตรวจสอบ
                            </>
                          )}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {onToggleCancelRecord && (
                            isCancelled ? (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `ต้องการกู้คืนวันลาของ ${staff?.name || 'บุคลากรนี้'} (${formatThaiDateShort(r.startDate)} จำนวน ${r.daysCount} วัน) กลับเป็นสถานะ "อนุมัติ" ใช่หรือไม่?`
                                    )
                                  ) {
                                    onToggleCancelRecord(r.id, 'approved');
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors cursor-pointer"
                                title="กู้คืนสถานะเป็นอนุมัติ (หักวันลากลับคืน)"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>กู้คืน</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `ยืนยัน "ยกเลิกวันลา" ของ ${staff?.name || 'บุคลากรนี้'} (${formatThaiDateShort(r.startDate)} จำนวน ${r.daysCount} วัน) ใช่หรือไม่?\nระบบจะคืนวันลา ${r.daysCount} วันกลับเข้าโควตาให้อัตโนมัติ และซ่อนออกจากปฏิทิน (คงเลขที่รับเดิมไว้)`
                                    )
                                  ) {
                                    onToggleCancelRecord(r.id, 'rejected');
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 rounded-lg transition-colors cursor-pointer"
                                title="ยกเลิกวันลาและคืนสิทธิ์วันลาในระบบ"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>ยกเลิกวันลา</span>
                              </button>
                            )
                          )}
                          {onEditRecord && (
                            <button
                              onClick={() => onEditRecord(r)}
                              className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors cursor-pointer"
                              title="แก้ไขรายการ / กรอกเลขที่รับ (Ref ID)"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {onOpenPrintLeave && (
                            <button
                              onClick={() => onOpenPrintLeave(r)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors cursor-pointer"
                              title="พิมพ์ใบลามาตรฐานสำนักงาน"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (window.confirm('คุณต้องการลบรายการบันทึกการลานี้ใช่หรือไม่?')) {
                                onDeleteRecord(r.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                            title="ลบรายการ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
