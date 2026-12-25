import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Calendar, AlertTriangle, CheckCircle2, Clock, Sparkles, FileText, Wand2, Search, ChevronDown, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import type { Staff, LeaveRecord, LeaveTypeId, LeavePeriod } from '../types';
import { LEAVE_TYPES, LEAVE_TYPE_MAP } from '../utils/constants';
import {
  toDateString,
  formatThaiDateShort,
  formatBinderMonthLabel,
  suggestNextRefId,
  getLeaveDaysBreakdown,
  getFiscalYear,
  findOverlappingLeaveConflicts,
} from '../utils/dateUtils';
import { calculateStaffSummaries } from '../utils/storage';

/**
 * โครงสร้าง Props ของหน้าต่าง Modal บันทึก/แก้ไขข้อมูลการลา
 */
interface LeaveFormModalProps {
  isOpen: boolean;                                                          // สถานะเปิด/ปิด Modal
  onClose: () => void;                                                      // ฟังก์ชันปิด Modal
  onSave: (record: Omit<LeaveRecord, 'id' | 'createdAt'>) => void;          // ฟังก์ชันบันทึกข้อมูลการลา
  staffList: Staff[];                                                       // รายชื่อบุคลากรทั้งหมด
  existingRecords: LeaveRecord[];                                           // ประวัติการลาเดิมสำหรับคำนวณโควตาคงเหลือ
  initialRecord?: LeaveRecord | null;                                       // ข้อมูลการลาเดิม (กรณีเปิดเพื่อแก้ไข)
  defaultDate?: string;                                                     // วันที่เริ่มต้นเริ่มต้น (กรณีคลิกจากปฏิทิน)
}

/**
 * คอมโพเนนต์หน้าต่าง Modal บันทึก/แก้ไขข้อมูลการลา (LeaveFormModal)
 * มีฟังก์ชันเด่น:
 * 1. ตรวจสอบโควตาวันลาคงเหลือของบุคลากรที่เลือกแบบเรียลไทม์ แยกตามปีงบประมาณของวันที่ลา
 * 2. คำนวณวันลาอัตโนมัติ โดยหักวันหยุดเสาร์-อาทิตย์ และวันหยุดนักขัตฤกษ์ พ.ศ. 2569–2571
 * 3. แสดงแถบรายละเอียดชื่อวันหยุดราชการที่ได้รับการยกเว้น
 * 4. แจ้งเตือนหากขอลาข้ามปีงบประมาณ หรือลาเกินสิทธิ์คงเหลือ
 */
export const LeaveFormModal: React.FC<LeaveFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  staffList,
  existingRecords,
  initialRecord,
  defaultDate,
}) => {
  // กำหนดวันที่เริ่มต้นเริ่มต้น (ถ้ามี defaultDate ส่งมาจากปฏิทินให้ใช้ค่านั้น มิฉะนั้นใช้วันนี้)
  const todayStr = useMemo(() => defaultDate || toDateString(new Date()), [defaultDate]);

  // ฟิลด์ข้อมูลในฟอร์ม
  const [staffId, setStaffId] = useState<string>('');
  const [staffSearchQuery, setStaffSearchQuery] = useState<string>('');
  const [isStaffDropdownOpen, setIsStaffDropdownOpen] = useState<boolean>(false);
  const staffDropdownRef = useRef<HTMLDivElement>(null);
  const staffSearchInputRef = useRef<HTMLInputElement>(null);
  const [leaveTypeId, setLeaveTypeId] = useState<LeaveTypeId>('sick');
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const period: LeavePeriod = 'full'; // ลาเต็มวัน
  const [skipWeekends, setSkipWeekends] = useState<boolean>(true); // ไม่นับรวมวันหยุดเสาร์-อาทิตย์และวันหยุดราชการ
  const [reason, setReason] = useState<string>('');
  const [refId, setRefId] = useState<string>(''); // เลขที่อ้างอิงแฟ้ม (Ref ID - Optional)
  const [isRefIdEdited, setIsRefIdEdited] = useState<boolean>(false);
  const [status, setStatus] = useState<'approved' | 'pending' | 'rejected'>('approved');

  // รีเซ็ตหรือกำหนดค่าเริ่มต้นในฟอร์มเมื่อ Modal เปิด
  useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (initialRecord) {
        // กรณีแก้ไขข้อมูลเดิม
        setStaffId(initialRecord.staffId);
        setStaffSearchQuery('');
        setIsStaffDropdownOpen(false);
        setLeaveTypeId(initialRecord.leaveTypeId);
        setStartDate(initialRecord.startDate);
        setEndDate(initialRecord.endDate);
        setSkipWeekends(initialRecord.skipWeekends);
        setReason(initialRecord.reason);
        setRefId(initialRecord.refId || '');
        setIsRefIdEdited(true);
        setStatus(initialRecord.status);
      } else {
        // กรณีบันทึกข้อมูลใหม่: แนะนำเลขที่อ้างอิงแฟ้ม (Ref ID) ถัดไปให้อัตโนมัติ (แก้ไขหรือลบออกเองได้)
        setStaffId('');
        setStaffSearchQuery('');
        setIsStaffDropdownOpen(false);
        setLeaveTypeId('sick');
        const d = defaultDate || toDateString(new Date());
        setStartDate(d);
        setEndDate(d);
        setSkipWeekends(true);
        setReason('');
        setRefId(suggestNextRefId(getFiscalYear(d), existingRecords));
        setIsRefIdEdited(false);
        setStatus('approved');
      }
    }
  }, [isOpen, initialRecord, staffList, defaultDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // ปิด Dropdown รายชื่อบุคลากรเมื่อคลิกด้านนอก
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (staffDropdownRef.current && !staffDropdownRef.current.contains(event.target as Node)) {
        setIsStaffDropdownOpen(false);
      }
    };
    if (isStaffDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => staffSearchInputRef.current?.focus(), 20);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isStaffDropdownOpen]);

  const selectedStaff = useMemo(() => {
    return staffList.find((s) => s.id === staffId) || null;
  }, [staffList, staffId]);

  const filteredStaffList = useMemo(() => {
    const q = staffSearchQuery.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q)
    );
  }, [staffList, staffSearchQuery]);

  // คำนวณปีงบประมาณของวันที่เริ่มลาและสิ้นสุดลา
  const startFiscalYear = useMemo(() => getFiscalYear(startDate), [startDate]);
  const endFiscalYear = useMemo(() => getFiscalYear(endDate), [endDate]);
  const isCrossFiscalYear = startFiscalYear !== endFiscalYear;

  // หากเป็นการบันทึกใหม่และผู้ใช้ยังไม่ได้แก้ไข Ref ID เอง ให้ปรับเลขแนะนำตามปีงบประมาณของวันที่เริ่มลาอัตโนมัติ
  useEffect(() => {
    if (isOpen && !initialRecord && !isRefIdEdited) {
      setRefId(suggestNextRefId(startFiscalYear, existingRecords));
    }
  }, [isOpen, initialRecord, isRefIdEdited, startFiscalYear, existingRecords]);

  // คำนวณสรุปสถิติวันลาของบุคลากรทุกคนแยกตามปีงบประมาณของวันที่เริ่มลา (ไม่นำปีงบประมาณอื่นมาปน)
  const staffSummaries = useMemo(() => {
    return calculateStaffSummaries(staffList, existingRecords, startFiscalYear);
  }, [staffList, existingRecords, startFiscalYear]);

  // สรุปสถิติวันลาของบุคลากรที่เลือกในฟอร์มปัจจุบัน
  const currentSummary = useMemo(() => {
    return staffSummaries.find((s) => s.staff.id === staffId);
  }, [staffSummaries, staffId]);

  // วันลาคงเหลือสำหรับประเภทการลาที่กำลังเลือก (หากเป็นการแก้ไขในปีงบฯ เดียวกัน ให้บวกคืนวันลาของใบลาเดิม)
  const remainingDays = useMemo(() => {
    if (!currentSummary) return 0;
    let extra = 0;
    if (
      initialRecord &&
      initialRecord.staffId === staffId &&
      initialRecord.leaveTypeId === leaveTypeId &&
      getFiscalYear(initialRecord.startDate) === startFiscalYear
    ) {
      extra = initialRecord.daysCount;
    }
    return (currentSummary.remainingByType[leaveTypeId] ?? 0) + extra;
  }, [currentSummary, leaveTypeId, initialRecord, staffId, startFiscalYear]);

  // คำนวณรายละเอียดวันลาจริง และวันหยุดนักขัตฤกษ์ที่ตกอยู่ในช่วงวันที่เลือก
  const breakdown = useMemo(() => {
    return getLeaveDaysBreakdown(startDate, endDate, period, skipWeekends);
  }, [startDate, endDate, period, skipWeekends]);

  // จำนวนวันลาสุทธิที่คำนวณได้
  const calculatedDays = breakdown.calculatedDays;

  // ตรวจสอบว่าจำนวนวันลาที่ขอเกินโควตาสิทธิ์คงเหลือหรือไม่
  const isOverQuota = calculatedDays > remainingDays;

  // ตรวจสอบการลาซ้ำซ้อน / ทับซ้อนกับรายการลาเดิมของบุคลากรคนเดียวกัน (ไม่รวมรายการที่ถูกยกเลิก/ไม่อนุมัติ)
  const overlappingConflicts = useMemo(() => {
    return findOverlappingLeaveConflicts(
      {
        staffId,
        startDate,
        endDate,
        period,
        skipWeekends,
      },
      existingRecords,
      initialRecord?.id
    );
  }, [staffId, startDate, endDate, period, skipWeekends, existingRecords, initialRecord]);

  const hasOverlapConflict = overlappingConflicts.length > 0;

  // ตรวจสอบเลขที่อ้างอิงแฟ้ม (Ref ID) ซ้ำกับรายการอื่นในระบบ (ป้องกันการกรอกเลขซ้ำ)
  const duplicateRefIdConflict = useMemo(() => {
    const normalized = refId.trim().toLowerCase();
    if (!normalized) return null;
    const match = existingRecords.find(
      (r) => r.id !== initialRecord?.id && (r.refId || '').trim().toLowerCase() === normalized
    );
    if (!match) return null;
    const matchStaff = staffList.find((s) => s.id === match.staffId);
    return {
      record: match,
      staffName: matchStaff?.name || 'บุคลากร',
    };
  }, [refId, existingRecords, initialRecord, staffList]);

  const hasDuplicateRefId = Boolean(duplicateRefIdConflict);

  const formatPeriodLabel = (p?: LeavePeriod) => {
    if (p === 'morning') return 'ครึ่งวันเช้า';
    if (p === 'afternoon') return 'ครึ่งวันบ่าย';
    return 'เต็มวัน';
  };

  // เมื่อเปลี่ยนวันที่เริ่มลา หากวันที่สิ้นสุดน้อยกว่า ให้ปรับวันที่สิ้นสุดตามอัตโนมัติ
  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (endDate < val) {
      setEndDate(val);
    }
  };

  // ตรวจสอบความถูกต้องและส่งบันทึกข้อมูล
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId) {
      alert('กรุณาเลือกบุคลากร');
      return;
    }
    if (isCrossFiscalYear) {
      alert(
        `ไม่สามารถบันทึกวันลาข้ามปีงบประมาณได้ (เริ่มในปีงบฯ ${startFiscalYear} และสิ้นสุดในปีงบฯ ${endFiscalYear})\nกรุณาแยกบันทึกใบลาออกเป็นแต่ละปีงบประมาณ (ตัดรอบที่วันที่ 30 กันยายน และ 1 ตุลาคม)`
      );
      return;
    }
    if (hasOverlapConflict || hasDuplicateRefId) {
      return;
    }
    if (calculatedDays <= 0) {
      alert('จำนวนวันลาต้องมากกว่า 0 วัน (กรุณาตรวจสอบช่วงวันที่)');
      return;
    }

    // กรณีขอลาเกินสิทธิ์ แสดงกล่องข้อความยืนยันก่อนบันทึก
    if (isOverQuota) {
      const confirmOver = window.confirm(
        `คำเตือน: จำนวนวันลาที่ขอ (${calculatedDays} วัน) เกินสิทธิ์คงเหลือของปีงบประมาณ ${startFiscalYear} (${remainingDays} วัน)\nคุณยังคงต้องการบันทึกการลานี้หรือไม่?`
      );
      if (!confirmOver) return;
    }

    onSave({
      staffId,
      leaveTypeId,
      startDate,
      endDate,
      period: 'full',
      daysCount: calculatedDays,
      skipWeekends,
      reason: reason.trim(),
      refId: refId.trim() || undefined,
      status,
    });

    // แสดงเอฟเฟกต์พลุกระดาษ (Confetti) เพื่อความสวยงาม
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {
      // safe fallback
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-start justify-center p-4 pt-8 sm:pt-14"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">
                  {initialRecord ? 'แก้ไขบันทึกการลา' : 'บันทึกการลาใหม่'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-2xs">
                  ปีงบฯ {startFiscalYear}
                </span>
              </div>
              <p className="text-xs text-indigo-100">
                คำนวณโควตาแยกตามปีงบประมาณ {startFiscalYear} อัตโนมัติ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Step 1: Select Staff (Searchable Combobox) */}
          <div ref={staffDropdownRef} className="relative">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              บุคลากรผู้ขอลา <span className="text-rose-500">*</span>
            </label>
            <div
              onClick={() => setIsStaffDropdownOpen((prev) => !prev)}
              className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm flex items-center justify-between gap-2 cursor-pointer transition-all ${
                isStaffDropdownOpen
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-white dark:bg-slate-900'
                  : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="min-w-0 flex-1 truncate">
                {selectedStaff ? (
                  <span className="text-slate-900 dark:text-slate-100 font-medium">
                    {selectedStaff.name}{' '}
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                      ({selectedStaff.department} • {selectedStaff.position})
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500">
                    -- คลิกเพื่อพิมพ์ค้นหาและเลือกบุคลากร --
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {selectedStaff && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStaffId('');
                      setStaffSearchQuery('');
                      setIsStaffDropdownOpen(true);
                    }}
                    className="p-0.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="ล้างการเลือกบุคลากร"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                    isStaffDropdownOpen ? 'rotate-180 text-indigo-500' : ''
                  }`}
                />
              </div>
            </div>

            {isStaffDropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                {/* Search Input inside Dropdown */}
                <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      ref={staffSearchInputRef}
                      type="text"
                      value={staffSearchQuery}
                      onChange={(e) => setStaffSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setIsStaffDropdownOpen(false);
                        } else if (e.key === 'Enter' && filteredStaffList.length > 0) {
                          e.preventDefault();
                          setStaffId(filteredStaffList[0].id);
                          setStaffSearchQuery('');
                          setIsStaffDropdownOpen(false);
                        }
                      }}
                      placeholder="พิมพ์ชื่อ, นามสกุล, กลุ่มงาน หรือตำแหน่ง..."
                      className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                    {staffSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setStaffSearchQuery('');
                          staffSearchInputRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Staff List */}
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredStaffList.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      ไม่พบรายชื่อบุคลากรที่ตรงกับ “{staffSearchQuery}”
                    </div>
                  ) : (
                    filteredStaffList.map((staff) => {
                      const isSelected = staff.id === staffId;
                      return (
                        <button
                          key={staff.id}
                          type="button"
                          onClick={() => {
                            setStaffId(staff.id);
                            setStaffSearchQuery('');
                            setIsStaffDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{staff.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {staff.department} • {staff.position}
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Select Leave Type */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                ประเภทการลา <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                สิทธิ์คงเหลือของปีงบประมาณ {startFiscalYear}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LEAVE_TYPES.map((type) => {
                const isSelected = leaveTypeId === type.id;
                const quotaRemain = currentSummary?.remainingByType[type.id] ?? type.defaultQuota;
                const usedInFY = currentSummary?.usedByType[type.id] ?? 0;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setLeaveTypeId(type.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/60 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{type.shortName}</span>
                      <span className={`w-2 h-2 rounded-full ${type.color.dot}`} />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">{type.name}</div>
                    <div className="mt-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-400 flex items-center justify-between">
                      <span>เหลือ {quotaRemain} วัน</span>
                      {staffId && <span className="text-[10px] text-slate-400">(ใช้ {usedInFY})</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Dates & Period */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                วันที่เริ่มลา <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900"
                required
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                {formatThaiDateShort(startDate)} (ปีงบฯ {startFiscalYear})
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                วันที่สิ้นสุดลา <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900"
                required
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                {formatThaiDateShort(endDate)} (ปีงบฯ {endFiscalYear})
              </span>
            </div>
          </div>

          {/* Overlapping / Duplicate Leave Conflict Red Alert Banner */}
          {hasOverlapConflict && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 dark:bg-red-950/60 border-2 border-red-300 dark:border-red-700 rounded-xl flex items-start gap-2.5 text-xs text-red-900 dark:text-red-100 shadow-xs animate-in fade-in"
            >
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="font-bold text-red-700 dark:text-red-300 text-sm">
                  พบวันลาซ้ำซ้อน / ทับซ้อนกับรายการเดิม (ไม่สามารถบันทึกได้)
                </div>
                <p className="text-red-800 dark:text-red-200">
                  บุคลากรที่เลือกมีประวัติการลาในช่วงวันที่ดังกล่าวอยู่แล้ว กรุณาตรวจสอบและแก้ไขช่วงวันที่ก่อนบันทึก:
                </p>
                <ul className="space-y-1 pt-0.5">
                  {overlappingConflicts.map(({ record, conflictDates }) => {
                    const typeInfo = LEAVE_TYPE_MAP.get(record.leaveTypeId);
                    const dateDisplay =
                      conflictDates.length === 1
                        ? formatThaiDateShort(conflictDates[0])
                        : `${formatThaiDateShort(conflictDates[0])} – ${formatThaiDateShort(conflictDates[conflictDates.length - 1])} (${conflictDates.length} วัน)`;
                    return (
                      <li
                        key={record.id}
                        className="px-2.5 py-1.5 rounded-lg bg-red-100/80 dark:bg-red-900/50 border border-red-200 dark:border-red-800 flex flex-wrap items-center justify-between gap-1.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-red-900 dark:text-red-100">
                            วันที่ซ้ำซ้อน: {dateDisplay}
                          </span>
                          <span className="text-red-700 dark:text-red-300">•</span>
                          <span className="font-semibold text-red-800 dark:text-red-200">
                            ประเภท: {typeInfo?.name || record.leaveTypeId}
                          </span>
                          <span className="text-[11px] text-red-700 dark:text-red-300">
                            ({formatPeriodLabel(record.period)})
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                          {record.status === 'pending' ? 'รอตรวจสอบ' : 'อนุมัติแล้ว'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}

          {/* Cross Fiscal Year Warning */}
          {isCrossFiscalYear && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">ไม่สามารถบันทึกวันลาข้ามปีงบประมาณได้</span>
                <p className="mt-0.5">
                  วันที่เริ่มลาอยู่ใน <b>ปีงบประมาณ {startFiscalYear}</b> แต่วันที่สิ้นสุดอยู่ใน <b>ปีงบประมาณ {endFiscalYear}</b> กรุณาแยกบันทึกรายการลาของแต่ละปีงบประมาณออกจากกัน
                </p>
              </div>
            </div>
          )}

          {/* Options: Skip weekends & holidays */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={skipWeekends}
                  onChange={(e) => setSkipWeekends(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-600"
                />
                <span className="font-medium">ไม่นับรวมวันหยุดเสาร์ - อาทิตย์ และวันหยุดราชการ</span>
              </label>

              {/* Calculated Days pill */}
              <div className="flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-xs font-semibold">
                <Clock className="w-3.5 h-3.5" />
                <span>คำนวณวันลา: {calculatedDays} วัน</span>
              </div>
            </div>

            {/* Holiday Deduction Details Banner */}
            {skipWeekends && breakdown.holidaysList.length > 0 && (
              <div className="p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-900 dark:text-amber-200 animate-in fade-in">
                <div className="flex items-center gap-1.5 font-bold">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>ระบบหักวันหยุดราชการออกอัตโนมัติ ({breakdown.holidaysCount} วัน):</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {breakdown.holidaysList.map((h, i) => (
                    <span
                      key={`${h.date}-${i}`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 text-[11px] font-semibold border border-amber-200/80 dark:border-amber-800/60 shadow-2xs"
                    >
                      <span>{h.name}</span>
                      <span className="text-[10px] opacity-75 font-normal">({formatThaiDateShort(h.date)})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Weekend & Holiday Summary Note */}
            {skipWeekends && (breakdown.weekendDaysCount > 0 || breakdown.holidaysCount > 0) && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between px-1">
                <span>
                  ช่วงวันที่เลือก: ทั้งหมด {breakdown.totalCalendarDays} วัน
                  {breakdown.weekendDaysCount > 0 && ` • เสาร์-อาทิตย์ ${breakdown.weekendDaysCount} วัน`}
                  {breakdown.holidaysCount > 0 && ` • วันหยุดราชการ ${breakdown.holidaysCount} วัน`}
                </span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  (นับวันลาจริง: {calculatedDays} วัน)
                </span>
              </div>
            )}
          </div>

          {/* Quota warning or status info */}
          {!staffId ? (
            <div className="p-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>💡 กรุณาเลือกบุคลากรเพื่อตรวจสอบโควตาวันลาคงเหลือของปีงบประมาณ {startFiscalYear}</span>
            </div>
          ) : isOverQuota ? (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">คำเตือน: ลาเกินโควตาคงเหลือ (ปีงบฯ {startFiscalYear})</span>
                <p className="mt-0.5">
                  โควตาคงเหลือของปีงบประมาณ {startFiscalYear} คือ <b>{remainingDays} วัน</b> แต่ขอลา <b>{calculatedDays} วัน</b> (เกินมา {calculatedDays - remainingDays} วัน)
                </p>
              </div>
            </div>
          ) : (
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>โควตาปีงบฯ {startFiscalYear} เพียงพอ (คงเหลือ {remainingDays} วัน)</span>
              </div>
              <span className="font-medium">หลังลาจะเหลือ {Math.max(0, remainingDays - calculatedDays)} วัน</span>
            </div>
          )}

          {/* Ref ID (เลขที่อ้างอิงแฟ้มกระดาษ - Optional) */}
          <div className="p-3.5 bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>เลขที่อ้างอิงแฟ้ม (Ref ID)</span>
                <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">(แก้ไขหรือเว้นว่างได้)</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setRefId(suggestNextRefId(startFiscalYear, existingRecords));
                  setIsRefIdEdited(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold transition-colors cursor-pointer"
                title={`แนะนำเลขที่อ้างอิงแฟ้มถัดไปสำหรับปีงบประมาณ ${startFiscalYear}`}
              >
                <Wand2 className="w-3 h-3" />
                <span>แนะนำเลขอัตโนมัติ ({suggestNextRefId(startFiscalYear, existingRecords)})</span>
              </button>
            </div>
            <input
              type="text"
              value={refId}
              onChange={(e) => {
                setRefId(e.target.value);
                setIsRefIdEdited(true);
              }}
              placeholder={`เช่น ${suggestNextRefId(startFiscalYear, existingRecords)} (เว้นว่างได้หากยังไม่ได้รับเลข)`}
              className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-lg text-sm font-mono text-slate-800 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                hasDuplicateRefId
                  ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
                  : 'border-slate-300 dark:border-slate-700 focus:ring-indigo-500'
              }`}
            />
            {duplicateRefIdConflict && (
              <div
                role="alert"
                className="p-2.5 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-700 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px] text-red-800 dark:text-red-200"
              >
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>
                    <b>เลขที่อ้างอิงซ้ำ!</b> เลข <b className="font-mono">{refId.trim()}</b> ถูกใช้แล้วกับ{' '}
                    <b>{duplicateRefIdConflict.staffName}</b> ({formatThaiDateShort(duplicateRefIdConflict.record.startDate)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRefId(suggestNextRefId(startFiscalYear, existingRecords));
                    setIsRefIdEdited(false);
                  }}
                  className="px-2 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold text-[11px] cursor-pointer shrink-0"
                >
                  ใช้เลขถัดไป ({suggestNextRefId(startFiscalYear, existingRecords)})
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>ใช้เชื่อมโยงใบลากับแฟ้มเอกสารจริง (รูปแบบ [ปีงบฯ 2 หลัก]-[รัน 3 หลัก])</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                ตัวคั่นแฟ้ม: {formatBinderMonthLabel(startDate)}
              </span>
            </div>
          </div>

          {/* Reason input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              เหตุผลการลา / หมายเหตุ
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="ระบุเหตุผลการลา เช่น ไปพบแพทย์, ทำธุระจำเป็น, พักผ่อน..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>

          {/* Status selector */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">สถานะการบันทึก:</span>
            <div className="flex items-center gap-2">
              {(['approved', 'pending'] as const).map((st) => (
                <label key={st} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={status === st}
                    onChange={() => setStatus(st)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{st === 'approved' ? 'อนุมัติแล้ว' : 'รอตรวจสอบ'}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={hasOverlapConflict || isCrossFiscalYear || hasDuplicateRefId}
              className={`px-6 py-2 text-white text-sm font-semibold rounded-xl shadow-sm transition-all ${
                hasOverlapConflict || isCrossFiscalYear || hasDuplicateRefId
                  ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70'
                  : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow cursor-pointer'
              }`}
            >
              บันทึกข้อมูล
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
