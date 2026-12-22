import React, { useState, useMemo } from 'react';
import {
  Search,
  FileSpreadsheet,
  FileText,
  Printer,
  Pencil,
  FolderOpen,
  ShieldAlert,
  ShieldCheck,
  PieChart,
  X,
} from 'lucide-react';
import type { Staff, LeaveRecord } from '../types';
import { WORK_GROUPS, LEAVE_TYPE_MAP } from '../utils/constants';
import { calculateStaffSummaries, exportSummaryToExcel, exportSummaryToCsv } from '../utils/storage';
import {
  getFiscalYear,
  getCurrentFiscalYear,
  formatFiscalYearLabel,
  formatThaiDateFull,
  formatBinderMonthLabel,
} from '../utils/dateUtils';

/**
 * โครงสร้าง Props ของหน้าจอสรุปยอดวันลาคงเหลือ (LeaveBalanceView)
 */
interface LeaveBalanceViewProps {
  staffList: Staff[];                                         // รายชื่อบุคลากรทั้งหมด
  records: LeaveRecord[];                                     // รายการประวัติการลาทั้งหมด
  onEditRecord?: (record: LeaveRecord) => void;               // เปิด Modal แก้ไขรายการลา (กรอก Ref ID ย้อนหลัง)
  onOpenPrintLeave?: (record: LeaveRecord) => void;           // เปิด Modal พิมพ์ใบลา
  selectedFiscalYear?: number | 'all';                       // ปีงบประมาณที่เลือกจาก Navbar หรือ State ส่วนกลาง
  availableFiscalYears?: number[];                            // รายการปีงบประมาณที่มีข้อมูล
  onSelectFiscalYear?: (fy: number | 'all') => void;          // ฟังก์ชันสลับปีงบประมาณ
}

/**
 * คอมโพเนนต์หน้าจอสรุปยอดวันลาคงเหลือและสถิติ (LeaveBalanceView)
 * แยกข้อมูลปีงบประมาณ 2569 และ 2570 ออกจากกันอย่างชัดเจน
 */
export const LeaveBalanceView: React.FC<LeaveBalanceViewProps> = ({
  staffList,
  records,
  onEditRecord,
  onOpenPrintLeave,
  selectedFiscalYear: selectedFiscalYearProp,
  availableFiscalYears: availableFiscalYearsProp,
  onSelectFiscalYear: onSelectFiscalYearProp,
}) => {
  // ปีงบประมาณปัจจุบัน
  const currentFY = getCurrentFiscalYear();
  const [localFiscalYear, setLocalFiscalYear] = useState<number>(currentFY);
  // ปีงบประมาณที่ใช้งานจริง (แยกขาดรายปี ไม่นำมารวมกัน)
  const selectedFiscalYear =
    selectedFiscalYearProp && selectedFiscalYearProp !== 'all'
      ? selectedFiscalYearProp
      : localFiscalYear;

  // จัดการการเปลี่ยนปีงบประมาณ
  const handleFiscalYearChange = (fy: number) => {
    if (onSelectFiscalYearProp) {
      onSelectFiscalYearProp(fy);
    } else {
      setLocalFiscalYear(fy);
    }
  };

  // ช่องค้นหาชื่อบุคลากรหรือตำแหน่ง
  const [searchQuery, setSearchQuery] = useState('');
  // ตัวกรองกลุ่มงาน / ฝ่าย
  const [selectedDept, setSelectedDept] = useState<string>('all');
  // บุคลากรที่ถูกคลิกเพื่อดูรายการวันลาในปีงบประมาณที่เลือก
  const [viewingStaff, setViewingStaff] = useState<Staff | null>(null);

  // รายการปีงบประมาณทั้งหมดที่มีข้อมูล
  const fiscalYears = useMemo(() => {
    if (availableFiscalYearsProp) return availableFiscalYearsProp;
    const years = new Set<number>([currentFY, 2570, 2569]);
    records.forEach((r) => {
      years.add(getFiscalYear(r.startDate));
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [records, currentFY, availableFiscalYearsProp]);

  // คำนวณสรุปสถิติวันลาของบุคลากรทุกคนตามปีงบประมาณที่เลือก
  const summaries = useMemo(() => {
    return calculateStaffSummaries(staffList, records, selectedFiscalYear);
  }, [staffList, records, selectedFiscalYear]);

  // รายชื่อกลุ่มงานทั้งหมดที่ไม่ซ้ำกัน
  const departments = useMemo(() => {
    return Array.from(new Set([...WORK_GROUPS, ...staffList.map((s) => s.department)]));
  }, [staffList]);

  // กรองสรุปสถิติวันลาตามคำค้นหาและกลุ่มงาน
  const filteredSummaries = useMemo(() => {
    return summaries.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        s.staff.name.toLowerCase().includes(q) ||
        s.staff.position.toLowerCase().includes(q) ||
        s.staff.department.toLowerCase().includes(q);

      const matchDept = selectedDept === 'all' || s.staff.department === selectedDept;

      return matchQuery && matchDept;
    });
  }, [summaries, searchQuery, selectedDept]);

  // คำนวณยอดรวมสถิติทั้งองค์กรในปีงบประมาณที่เลือก
  const totals = useMemo(() => {
    let totalQuota = 0;
    let totalUsed = 0;
    let totalRemaining = 0;

    summaries.forEach((s) => {
      totalQuota += s.totalQuota;
      totalUsed += s.totalUsed;
      totalRemaining += s.totalRemaining;
    });

    return { totalQuota, totalUsed, totalRemaining };
  }, [summaries]);

  // รายการลาของบุคลากรที่คลิกเลือก (เฉพาะในปีงบประมาณที่เลือก)
  const viewingStaffRecords = useMemo(() => {
    if (!viewingStaff) return [];
    return records
      .filter(
        (r) =>
          r.staffId === viewingStaff.id &&
          r.status !== 'rejected' &&
          getFiscalYear(r.startDate) === selectedFiscalYear
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [viewingStaff, records, selectedFiscalYear]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-5 animate-in fade-in duration-200 pr-1">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">สรุปยอดวันลาคงเหลือและสถิติ</h2>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {formatFiscalYearLabel(selectedFiscalYear, true)}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            คลิกที่รายชื่อหรือจำนวนวันลาของบุคลากรเพื่อดูรายละเอียดวันที่ลาเฉพาะในปีงบประมาณ {selectedFiscalYear}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <span>พิมพ์รายงาน</span>
          </button>
          <button
            onClick={() => exportSummaryToExcel(summaries)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ส่งออก Excel (ปีงบฯ {selectedFiscalYear})</span>
          </button>
          <button
            onClick={() => exportSummaryToCsv(summaries)}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* Top 3 Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
              โควตารวมทั้งหมด (ปีงบฯ {selectedFiscalYear})
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
              <PieChart className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{totals.totalQuota}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">วัน</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">จากบุคลากร {staffList.length} คน</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
              ใช้วันลาแล้วรวม (ปีงบฯ {selectedFiscalYear})
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">{totals.totalUsed}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">วัน</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">เฉพาะในปีงบประมาณ {selectedFiscalYear}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
              วันลาคงเหลือรวม (ปีงบฯ {selectedFiscalYear})
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totals.totalRemaining}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">วัน</span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">สามารถใช้ลาได้ตามสิทธิ์</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 no-print">
        <div className="flex flex-1 items-center gap-3 w-full sm:w-auto flex-wrap">
          {/* Fiscal Year Pill Buttons */}
          <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 gap-1">
            {fiscalYears.map((fy) => {
              const isSelected = selectedFiscalYear === fy;
              return (
                <button
                  key={fy}
                  type="button"
                  onClick={() => handleFiscalYearChange(fy)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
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

          {/* Search box */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, ตำแหน่ง, รหัส..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>

          {/* Department filter */}
          <div className="w-48">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">ทุกกลุ่มงาน ({staffList.length})</option>
              {departments.map((dept) => (
                <option key={dept} value={dept} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          แสดง <b className="text-slate-800 dark:text-slate-200">{filteredSummaries.length}</b> คน (ปีงบฯ {selectedFiscalYear})
        </div>
      </div>

      {/* Leave Balances Master Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">บุคลากร</th>
                <th className="py-3 px-3 text-center bg-rose-50/40 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-x border-slate-100 dark:border-slate-800">
                  ลาป่วย <br />
                  <span className="text-[10px] font-normal text-rose-600 dark:text-rose-400">ใช้ / โควตา (คงเหลือ)</span>
                </th>
                <th className="py-3 px-3 text-center bg-blue-50/40 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 border-r border-slate-100 dark:border-slate-800">
                  ลากิจ <br />
                  <span className="text-[10px] font-normal text-blue-600 dark:text-blue-400">ใช้ / โควตา (คงเหลือ)</span>
                </th>
                <th className="py-3 px-3 text-center bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-r border-slate-100 dark:border-slate-800">
                  ลาพักผ่อน <br />
                  <span className="text-[10px] font-normal text-emerald-600 dark:text-emerald-400">ใช้ / โควตา (คงเหลือ)</span>
                </th>
                <th className="py-3 px-3 text-center bg-purple-50/40 dark:bg-purple-950/30 text-purple-800 dark:text-purple-300 border-r border-slate-100 dark:border-slate-800">
                  อื่นๆ <br />
                  <span className="text-[10px] font-normal text-purple-600 dark:text-purple-400">ใช้ไป</span>
                </th>
                <th className="py-3 px-4 text-center">รวมใช้ทั้งหมด (ปีงบฯ {selectedFiscalYear})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSummaries.map((s) => {
                const sickQuota = s.quotas['sick'] ?? 60;
                const sickUsed = s.usedByType['sick'] || 0;
                const sickRemain = s.remainingByType['sick'] ?? sickQuota;

                const bizQuota = s.quotas['business'] ?? 45;
                const bizUsed = s.usedByType['business'] || 0;
                const bizRemain = s.remainingByType['business'] ?? bizQuota;

                const vacQuota = s.quotas['vacation'] ?? 10;
                const vacUsed = s.usedByType['vacation'] || 0;
                const vacRemain = s.remainingByType['vacation'] ?? vacQuota;

                const otherUsed =
                  (s.usedByType['maternity'] || 0) +
                  (s.usedByType['ordination'] || 0) +
                  (s.usedByType['other'] || 0);

                return (
                  <tr
                    key={s.staff.id}
                    onClick={() => setViewingStaff(s.staff)}
                    className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    title={`คลิกเพื่อดูรายละเอียดวันลาของ ${s.staff.name} ในปีงบประมาณ ${selectedFiscalYear}`}
                  >
                    {/* Staff info */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{s.staff.name}</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500">
                        {s.staff.department} • {s.staff.position}
                      </div>
                    </td>

                    {/* Sick Leave */}
                    <td className="py-3 px-3 text-center border-x border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        <span className="text-rose-600 dark:text-rose-400">{sickUsed}</span> / {sickQuota}
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        เหลือ {sickRemain} วัน
                      </div>
                    </td>

                    {/* Business Leave */}
                    <td className="py-3 px-3 text-center border-r border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        <span className="text-blue-600 dark:text-blue-400">{bizUsed}</span> / {bizQuota}
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        เหลือ {bizRemain} วัน
                      </div>
                    </td>

                    {/* Vacation Leave */}
                    <td className="py-3 px-3 text-center border-r border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        <span className="text-emerald-600 dark:text-emerald-400">{vacUsed}</span> / {vacQuota}
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        เหลือ {vacRemain} วัน
                      </div>
                      {Boolean(s.carriedOverVacationDays) && (
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                          (สะสมยกมา {s.carriedOverVacationDays} วัน)
                        </div>
                      )}
                    </td>

                    {/* Other leaves */}
                    <td className="py-3 px-3 text-center border-r border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-slate-700 dark:text-slate-300">{otherUsed} วัน</div>
                    </td>

                    {/* Total Used and Remaining */}
                    <td className="py-3 px-4 text-center">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{s.totalUsed} วัน</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500">จากโควตา {s.totalQuota} วัน</div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">คงเหลือรวม {s.totalRemaining} วัน</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Staff Leave Details Filtered by Fiscal Year */}
      {viewingStaff && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingStaff(null);
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-start justify-center p-4 pt-12 sm:pt-16 no-print"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>ประวัติการลาของ {viewingStaff.name}</span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-500 text-white">
                    ปีงบประมาณ {selectedFiscalYear}
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {viewingStaff.department} • {viewingStaff.position}
                </p>
              </div>
              <button
                onClick={() => setViewingStaff(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Fiscal Year Switcher inside Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  เลือกดูตามปีงบประมาณ (แยกไม่ปนกัน):
                </span>
                <div className="flex items-center gap-1.5">
                  {fiscalYears.map((fy) => (
                    <button
                      key={fy}
                      type="button"
                      onClick={() => handleFiscalYearChange(fy)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedFiscalYear === fy
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      ปีงบฯ {fy}
                    </button>
                  ))}
                </div>
              </div>

              {viewingStaffRecords.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                  ไม่มีประวัติการลาของ <b>{viewingStaff.name}</b> ใน <b>ปีงบประมาณ {selectedFiscalYear}</b>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                        <th className="py-2.5 px-3 whitespace-nowrap">เลขที่รับ</th>
                        <th className="py-2.5 px-2 whitespace-nowrap text-center">ตัวคั่นแฟ้ม</th>
                        <th className="py-2.5 px-3">ประเภทการลา</th>
                        <th className="py-2.5 px-3">ช่วงวันที่ลา</th>
                        <th className="py-2.5 px-3 text-center">จำนวนวัน</th>
                        <th className="py-2.5 px-3">เหตุผล</th>
                        <th className="py-2.5 px-3 text-right">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {viewingStaffRecords.map((r) => {
                        const lt = LEAVE_TYPE_MAP.get(r.leaveTypeId);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {r.refId ? (
                                <span className="inline-flex px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono font-bold text-[11px]">
                                  {r.refId}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-center whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-[10px] font-semibold">
                                <FolderOpen className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                <span>{formatBinderMonthLabel(r.startDate)}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${lt?.color.badge || ''}`}>
                                {lt?.name || r.leaveTypeId}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                              {formatThaiDateFull(r.startDate)}
                              {r.startDate !== r.endDate && ` - ${formatThaiDateFull(r.endDate)}`}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-slate-900 dark:text-white">
                              {r.daysCount} วัน
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                              {r.reason || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                {onEditRecord && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingStaff(null);
                                      onEditRecord(r);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold text-[11px] cursor-pointer"
                                    title="แก้ไข / กรอกเลขที่รับ (Ref ID)"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {onOpenPrintLeave && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewingStaff(null);
                                      onOpenPrintLeave(r);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>พิมพ์</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="text-slate-500">
                  รวมวันลาในปีงบประมาณ {selectedFiscalYear}: <b className="text-slate-900 dark:text-white">{viewingStaffRecords.reduce((s, r) => s + r.daysCount, 0)} วัน</b> ({viewingStaffRecords.length} รายการ)
                </span>
                <button
                  type="button"
                  onClick={() => setViewingStaff(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
