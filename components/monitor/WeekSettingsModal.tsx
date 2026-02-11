import React, { useState, useRef } from 'react';
import { Modal } from '../Modal';
import { ConfirmModal } from '../ConfirmModal';
import { clamp, downloadText, importFromJson, toISODate } from '../../utils';
import { AppPersistedStateV1, DoctorContact, ReminderSettings } from '../../types';
import { useAppState } from '../../appState';
import { useToast } from '../Toast';
import { Download, Upload, AlertCircle, Phone, Save, FileText } from 'lucide-react';

export function WeekSettingsModal({
  initialWeek,
  reminders,
  doctor,
  onClose,
  onSave,
  onSaveReminders,
  onSaveDoctor,
}: {
  initialWeek: number;
  reminders: ReminderSettings;
  doctor: DoctorContact;
  onClose: () => void;
  onSave: (week: number) => void;
  onSaveReminders: (next: ReminderSettings) => void;
  onSaveDoctor: (next: DoctorContact) => void;
}) {
  const { getAllData, importData } = useAppState();
  const { showToast } = useToast();
  const [week, setWeek] = useState(initialWeek);
  // Reminders state removed as feature is deprecated
  const [doctorName, setDoctorName] = useState(doctor.name);
  const [doctorPhone, setDoctorPhone] = useState(doctor.phone);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [pendingImportData, setPendingImportData] = useState<AppPersistedStateV1 | null>(null);

  const handleExport = () => {
    const data = getAllData();
    const json = JSON.stringify(data, null, 2);
    downloadText(`fetal-kick-backup-${toISODate(new Date())}.json`, json, 'application/json');
    showToast('备份已下载，请妥善保存', 'success');
  };

  const handleGenerateReport = () => {
      const data = getAllData();
      const records = data.kickRecords || [];
      // Group by day (using local date string for simplicity in report)
      const days: Record<string, any> = {};
      
      records.forEach(r => {
          const d = new Date(r.timestamp);
          const dateStr = d.toLocaleDateString();
          if (!days[dateStr]) days[dateStr] = { date: dateStr, ts: d.getTime(), morning: '', noon: '', afternoon: '', evening: '', night: '' };
          
          const h = d.getHours();
          const val = `${r.count}`; 
          
          // Append if multiple records in same slot
          const append = (current: string, val: string) => current ? `${current}, ${val}` : val;

          if (h >= 5 && h < 11) days[dateStr].morning = append(days[dateStr].morning, val);
          else if (h >= 11 && h < 13) days[dateStr].noon = append(days[dateStr].noon, val);
          else if (h >= 13 && h < 18) days[dateStr].afternoon = append(days[dateStr].afternoon, val);
          else if (h >= 18 && h < 23) days[dateStr].evening = append(days[dateStr].evening, val);
          else days[dateStr].night = append(days[dateStr].night, val);
      });

      const rows = Object.values(days)
        .sort((a: any, b: any) => b.ts - a.ts)
        .slice(0, 14); // Last 2 weeks

      const html = `
        <html>
          <head>
            <title>胎动监测记录表</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #333; }
              h1 { text-align: center; margin-bottom: 10px; }
              .meta { text-align: center; color: #666; margin-bottom: 30px; font-size: 14px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
              th, td { border: 1px solid #ccc; padding: 12px 8px; text-align: center; }
              th { background: #f5f5f5; font-weight: bold; }
              tr:nth-child(even) { background: #fafafa; }
              .note { margin-top: 30px; font-size: 12px; color: #999; text-align: center; }
              @media print {
                  body { padding: 0; }
                  button { display: none; }
              }
            </style>
          </head>
          <body>
            <h1>胎动监测记录表</h1>
            <div class="meta">生成日期: ${new Date().toLocaleDateString()} &nbsp;|&nbsp; 孕周: ${week}周</div>
            <table>
              <thead>
                <tr>
                  <th width="20%">日期</th>
                  <th width="16%">早间 (05-11)</th>
                  <th width="16%">午间 (11-13)</th>
                  <th width="16%">午后 (13-18)</th>
                  <th width="16%">晚间 (18-23)</th>
                  <th width="16%">深夜 (23-05)</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((row: any) => `
                  <tr>
                    <td>${row.date}</td>
                    <td>${row.morning || '-'}</td>
                    <td>${row.noon || '-'}</td>
                    <td>${row.afternoon || '-'}</td>
                    <td>${row.evening || '-'}</td>
                    <td>${row.night || '-'}</td>
                  </tr>
                `).join('')}
                ${rows.length === 0 ? '<tr><td colspan="6" style="padding: 20px; color: #999;">暂无记录</td></tr>' : ''}
              </tbody>
            </table>
            <div class="note">此表仅供参考，不作为医学诊断依据。数值代表每次监测的有效胎动次数。</div>
            <div style="text-align: center; margin-top: 40px;">
                <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; cursor: pointer;">打印 / 另存为 PDF</button>
            </div>
          </body>
        </html>
      `;
      
      const win = window.open('', '_blank');
      if (win) {
          win.document.write(html);
          win.document.close();
      }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Clear input value so same file can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
        const data = await importFromJson<AppPersistedStateV1>(file);
        if (data.version !== 1) {
            showToast('数据版本不兼容或文件损坏', 'error');
            return;
        }
        setPendingImportData(data);
    } catch (err) {
        showToast('导入失败，请检查文件格式', 'error');
    }
  };

  return (
    <>
      <Modal
        title="应用设置"
        onClose={onClose}
        footer={
          <button
            onClick={() => {
              onSave(clamp(week, 1, 42));
              // Save empty reminders to clean up state
              onSaveReminders({ enabled: false, times: [] });
              onSaveDoctor({
                name: doctorName.trim(),
                phone: doctorPhone.trim(),
              });
              onClose();
            }}
            className="w-full py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Save size={18} />
            保存设置
          </button>
        }
      >
        <div className="space-y-8">
          {/* 1. Week selector */}
          <div className="flex flex-col items-center gap-4">
            <div className="text-text-sub text-sm font-medium">当前孕周</div>
            <div className="flex items-center gap-6">
              <button
                onClick={() => setWeek((p) => clamp(p - 1, 1, 42))}
                className="w-12 h-12 rounded-full bg-secondary text-primary-dark hover:bg-primary hover:text-white transition-colors flex items-center justify-center text-2xl font-bold shadow-sm active:scale-95"
              >
                -
              </button>
              <div className="flex flex-col items-center w-24">
                <span className="text-5xl font-bold text-text-main font-display">{week}</span>
                <span className="text-xs text-text-sub font-medium mt-1">周</span>
              </div>
              <button
                onClick={() => setWeek((p) => clamp(p + 1, 1, 42))}
                className="w-12 h-12 rounded-full bg-secondary text-primary-dark hover:bg-primary hover:text-white transition-colors flex items-center justify-center text-2xl font-bold shadow-sm active:scale-95"
              >
                +
              </button>
            </div>
            <p className="text-[10px] text-text-sub/60">支持 1–42 周调节</p>
          </div>

          {/* 2. Data Management (Promoted to 2nd position) */}
          <div className="border-t border-secondary/60 pt-6">
            <div className="flex items-center gap-2 mb-3">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                <h3 className="text-sm font-bold text-text-main">数据备份与恢复</h3>
            </div>
            
            <div className="bg-background-light rounded-xl p-4 border border-secondary">
               <div className="flex gap-2 text-xs text-text-sub leading-relaxed mb-4">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-primary" />
                  <p>数据仅保存在当前手机。为防止误删 App 导致记录丢失，建议定期下载备份文件。</p>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <button
                      onClick={handleGenerateReport}
                      className="col-span-2 flex items-center justify-center gap-2 py-3 bg-white border border-secondary rounded-xl text-xs font-bold text-primary-dark shadow-sm hover:bg-secondary/30 active:scale-95 transition-all"
                  >
                      <FileText size={16} /> 生成产检报表
                  </button>
                  <button
                      onClick={handleExport}
                      className="flex items-center justify-center gap-2 py-3 bg-white border border-secondary rounded-xl text-xs font-bold text-primary-dark shadow-sm hover:bg-secondary/30 active:scale-95 transition-all"
                  >
                      <Download size={16} /> 导出备份
                  </button>
                  <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 py-3 bg-white border border-secondary rounded-xl text-xs font-bold text-primary-dark shadow-sm hover:bg-secondary/30 active:scale-95 transition-all"
                  >
                      <Upload size={16} /> 导入恢复
                  </button>
                  <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json"
                      onChange={handleImportFileChange}
                      className="hidden"
                  />
               </div>
            </div>
          </div>

          {/* 3. Emergency Contact (Rebranded) */}
          <div className="border-t border-secondary/60 pt-6">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className="w-1 h-4 bg-[#FF758F] rounded-full"></div>
                    <h3 className="text-sm font-bold text-text-main">紧急联系卡</h3>
                </div>
                {doctorPhone && (
                    <a href={`tel:${doctorPhone}`} className="text-xs text-primary font-bold flex items-center gap-1 bg-secondary/30 px-2 py-1 rounded-lg hover:bg-secondary transition-colors">
                        <Phone size={12} /> 拨打
                    </a>
                )}
            </div>
            <div className="text-xs text-text-sub mb-4">
              预设你的产检医院或医生电话，遇到突发状况时可快速查看或拨打。
            </div>
            <div className="grid grid-cols-1 gap-3">
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-text-sub">名称</span>
                <input
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full pl-12 pr-3 py-2.5 rounded-xl bg-background-light border border-secondary text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                  placeholder="如：XX医院急诊 / 老公"
                />
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-text-sub">电话</span>
                <input
                  value={doctorPhone}
                  onChange={(e) => setDoctorPhone(e.target.value)}
                  className="w-full pl-12 pr-3 py-2.5 rounded-xl bg-background-light border border-secondary text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                  placeholder="输入号码，保存后可一键拨打"
                  type="tel"
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {pendingImportData && (
          <ConfirmModal
          title="确认覆盖当前数据？"
          message={`即将导入的数据包含 ${pendingImportData.kicks.length} 条胎动记录。导入后，当前的所有记录将被覆盖且无法找回。`}
          confirmText="确认覆盖"
          onConfirm={() => {
            importData(pendingImportData);
            setPendingImportData(null);
            showToast('数据恢复成功', 'success');
            onClose();
          }}
          onClose={() => {
            setPendingImportData(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
        />
      )}
    </>
  );
}

