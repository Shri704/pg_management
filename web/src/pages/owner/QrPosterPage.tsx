import React, { useState, useEffect } from 'react';
import { authService } from '../../services/auth.service';
import { apiRequest } from '../../lib/api';
import {
  QrCode,
  Printer,
  Copy,
  Check,
  Wifi,
  Phone,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Lock,
  Plus,
  Trash2,
  FileUp,
  Type,
  Calendar,
  ToggleLeft,
  SlidersHorizontal,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

export interface CustomCheckinField {
  id: string;
  label: string;
  type: 'text' | 'file' | 'date' | 'yes_no';
  required: boolean;
}

export interface CheckinFormConfig {
  requireCollegeOrCompanyId: boolean;
  requireGuardianLetter: boolean;
  includeAlternatePhone: boolean;
  includeEmail: boolean;
  includeVehicleNumber: boolean;
  includeBloodGroup: boolean;
  includeFoodPreference: boolean;
  extraFields: CustomCheckinField[];
}

export const DEFAULT_CHECKIN_FORM_CONFIG: CheckinFormConfig = {
  requireCollegeOrCompanyId: false,
  requireGuardianLetter: false,
  includeAlternatePhone: true,
  includeEmail: true,
  includeVehicleNumber: false,
  includeBloodGroup: false,
  includeFoodPreference: false,
  extraFields: [],
};

export interface EncodedQrPayload {
  n?: string; // pgName
  b?: string; // branch
  p?: string; // wardenPhone
  c?: string; // curfewTime
  r?: string; // houseRules
  f: CheckinFormConfig;
}

export function encodeQrConfig(payload: EncodedQrPayload): string {
  try {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeQrConfig(encoded: string): EncodedQrPayload | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 ? '='.repeat(4 - (base64.length % 4)) : '';
    const binary = atob(base64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as EncodedQrPayload;
  } catch {
    return null;
  }
}

const MANDATORY_DEFAULTS = [
  { label: 'Full Name & Mobile Number', kind: 'Text', tag: 'Mandatory' },
  { label: 'Resident Photo / Selfie', kind: 'Mandatory File', tag: 'File Upload' },
  { label: 'Government ID Proof (Aadhaar / Passport / Voter ID)', kind: 'Mandatory File', tag: 'File Upload' },
  { label: 'Permanent Address & Emergency Contact', kind: 'Text', tag: 'Police KYC' },
];

export const QrPosterPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [copied, setCopied] = useState(false);

  // Each PG owner has their own unique propertyId
  const ownerPropertyId =
    currentUser?.propertyId ||
    (currentUser?.phone ? `prop-${currentUser.phone}` : 'prop-default');

  const STORAGE_KEY = `pg_checkin_form_config_${ownerPropertyId}`;

  // Step 1: Configure Check-in Form & Poster -> Step 2: Generated QR Code & Poster
  const [step, setStep] = useState<'configure' | 'generated'>('configure');
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState('');

  // Poster customization state
  const [pgName, setPgName] = useState(currentUser?.orgName || 'My PG Accommodation');
  const [branch, setBranch] = useState('Main Branch - Reception & Entry Gate');
  const [wifiSsid, setWifiSsid] = useState(
    `${(currentUser?.orgName || 'PG').replace(/\s+/g, '_')}_5G`
  );
  const [wifiPassword, setWifiPassword] = useState('Welcome@2026');
  const [wardenPhone, setWardenPhone] = useState(currentUser?.phone || '');
  const [curfewTime, setCurfewTime] = useState('10:30 PM');
  const [securityDeposit, setSecurityDeposit] = useState('5000');
  const [houseRules, setHouseRules] = useState(
    '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only. 3. Smoking is strictly prohibited.'
  );

  // Check-in Form Builder State
  const [formConfig, setFormConfig] = useState<CheckinFormConfig>(DEFAULT_CHECKIN_FORM_CONFIG);

  // Add Extra Field / Extra File state
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'file' | 'date' | 'yes_no'>('file');
  const [newFieldRequired, setNewFieldRequired] = useState(true);

  // Load saved config on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.formConfig) setFormConfig({ ...DEFAULT_CHECKIN_FORM_CONFIG, ...parsed.formConfig });
        if (parsed.pgName) setPgName(parsed.pgName);
        if (parsed.branch) setBranch(parsed.branch);
        if (parsed.wifiSsid) setWifiSsid(parsed.wifiSsid);
        if (parsed.wifiPassword) setWifiPassword(parsed.wifiPassword);
        if (parsed.wardenPhone) setWardenPhone(parsed.wardenPhone);
        if (parsed.curfewTime) setCurfewTime(parsed.curfewTime);
        if (parsed.houseRules) setHouseRules(parsed.houseRules);
      }
    } catch {}
  }, [STORAGE_KEY]);

  const handleToggleOption = (key: keyof Omit<CheckinFormConfig, 'extraFields'>) => {
    setFormConfig((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddExtraField = () => {
    if (!newFieldLabel.trim()) return;
    const newItem: CustomCheckinField = {
      id: `custom_${Date.now()}`,
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
    };
    setFormConfig((prev) => ({
      ...prev,
      extraFields: [...prev.extraFields, newItem],
    }));
    setNewFieldLabel('');
  };

  const handleRemoveExtraField = (id: string) => {
    setFormConfig((prev) => ({
      ...prev,
      extraFields: prev.extraFields.filter((f) => f.id !== id),
    }));
  };

  const handleGenerateQr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    // If owner typed a custom field name and clicked "Generate QR" directly without clicking "+ Add", include it automatically
    let finalFormConfig = formConfig;
    if (newFieldLabel.trim()) {
      const autoAdded: CustomCheckinField = {
        id: `custom_${Date.now()}`,
        label: newFieldLabel.trim(),
        type: newFieldType,
        required: newFieldRequired,
      };
      finalFormConfig = {
        ...formConfig,
        extraFields: [...formConfig.extraFields, autoAdded],
      };
      setFormConfig(finalFormConfig);
      setNewFieldLabel('');
    }

    // 1. Save locally for instant preview
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          pgName,
          branch,
          wifiSsid,
          wifiPassword,
          wardenPhone,
          curfewTime,
          securityDeposit,
          houseRules,
          formConfig: finalFormConfig,
        })
      );
    } catch {}

    // 2. Sync to Backend API so ANY resident scanning the QR on another phone gets this exact form
    try {
      await apiRequest(`/checkin/form-config/${ownerPropertyId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: pgName,
          address_line1: branch,
          contact_phone: wardenPhone,
          gate_closing_time: curfewTime,
          rules_and_regulations: houseRules,
          checkin_form_config: finalFormConfig,
        }),
      });
    } catch (err) {
      console.warn('Backend form config sync note:', err);
    } finally {
      setSaving(false);
      setStep('generated');
      setSaveToast('Check-in form saved & unique QR code generated!');
      setTimeout(() => setSaveToast(''), 4000);
    }
  };

  // Encode form config directly in QR URL so scanned forms ALWAYS show the exact owner-added fields even if backend restarts
  const encodedCfg = encodeQrConfig({
    n: pgName,
    b: branch,
    p: wardenPhone,
    c: curfewTime,
    r: houseRules,
    f: formConfig,
  });

  // Unique QR check-in URL for THIS specific PG owner
  const checkinUrl = encodedCfg
    ? `${window.location.origin}/checkin/${ownerPropertyId}?cfg=${encodedCfg}`
    : `${window.location.origin}/checkin/${ownerPropertyId}`;
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(
    checkinUrl
  )}&color=0F172A&bgcolor=FFFFFF&margin=1`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(checkinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const totalExtraFiles =
    (formConfig.requireCollegeOrCompanyId ? 1 : 0) +
    (formConfig.requireGuardianLetter ? 1 : 0) +
    formConfig.extraFields.filter((f) => f.type === 'file').length;

  const optionalBuiltIns: {
    key: keyof Omit<CheckinFormConfig, 'extraFields'>;
    label: string;
    desc: string;
    isFile?: boolean;
  }[] = [
    {
      key: 'requireCollegeOrCompanyId',
      label: 'College / Company ID Card Upload',
      desc: 'Ask resident to upload their college or office ID photo',
      isFile: true,
    },
    {
      key: 'requireGuardianLetter',
      label: 'Parent Consent / Police Verification Document',
      desc: 'Extra document upload for guardian letter or clearance',
      isFile: true,
    },
    {
      key: 'includeAlternatePhone',
      label: 'Alternate Phone Number',
      desc: 'Secondary mobile number for backup contact',
    },
    {
      key: 'includeEmail',
      label: 'Email Address',
      desc: 'For digital rent receipts and notices',
    },
    {
      key: 'includeVehicleNumber',
      label: 'Vehicle Number / Parking Info',
      desc: 'Bike or car registration number if parking is needed',
    },
    {
      key: 'includeBloodGroup',
      label: 'Blood Group & Medical Notes',
      desc: 'Helpful during medical emergencies',
    },
    {
      key: 'includeFoodPreference',
      label: 'Food Preference (Veg / Non-Veg)',
      desc: 'Ask meal preference for PG mess planning',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{step === 'configure' ? 'Step 1 of 2 • Check-in Form Builder' : 'Step 2 of 2 • Ready to Print'}</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <QrCode className="w-6 h-6 text-blue-600" />
            <span>Wall QR & Check-in Form Generator</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Choose what fields and documents residents must submit when they scan your PG's QR code.
          </p>
        </div>

        {step === 'generated' && (
          <button
            onClick={() => setStep('configure')}
            className="self-start sm:self-center px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
          >
            <ArrowLeft size={14} />
            <span>Edit Check-in Form</span>
          </button>
        )}
      </div>

      {saveToast && (
        <div className="print:hidden p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* STEP 1: CHECK-IN FORM BUILDER (BEFORE GENERATING QR CODE)       */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {step === 'configure' && (
        <form onSubmit={handleGenerateQr} className="space-y-5">
          {/* 1A. Mandatory Default Files & Fields (Locked ON) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-4 md:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Lock size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Default Mandatory Fields & Files (Always Included)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Required by default for resident identity & police verification compliance
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                Always Required
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {MANDATORY_DEFAULTS.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 truncate">{item.label}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      item.kind === 'Mandatory File'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 1B. Optional Built-in Documents & Fields */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-4 md:p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <SlidersHorizontal size={16} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Optional Documents & Resident Details
                </h2>
                <p className="text-[11px] text-slate-500">
                  Toggle ON any extra fields or file uploads you want residents to submit
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {optionalBuiltIns.map((opt) => {
                const enabled = formConfig[opt.key];
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleToggleOption(opt.key)}
                    className={`p-3.5 rounded-2xl border text-left transition flex items-start justify-between gap-3 ${
                      enabled
                        ? 'bg-blue-50/70 border-blue-400 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                        {opt.isFile && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-indigo-100 text-indigo-700">
                            File
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition ${
                        enabled
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {enabled && <Check size={13} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1C. Add Custom Extra Fields or Extra File Uploads */}
          <div className="bg-white rounded-3xl border border-indigo-200 p-4 md:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Plus size={16} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Add Your Own Extra Fields or Extra File Uploads
                </h2>
                <p className="text-[11px] text-slate-500">
                  Need anything else (e.g. Offer Letter, Parent Aadhaar, Local Guardian Name)? Add it here.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Field or Document Name
                </label>
                <input
                  type="text"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="e.g. Company Offer Letter / Parent ID"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Type</label>
                <select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="file">File / Document Upload</option>
                  <option value="text">Text Input</option>
                  <option value="yes_no">Yes / No Choice</option>
                  <option value="date">Date</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center gap-2 py-2">
                <input
                  id="req-toggle"
                  type="checkbox"
                  checked={newFieldRequired}
                  onChange={(e) => setNewFieldRequired(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <label htmlFor="req-toggle" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Required
                </label>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddExtraField}
                  disabled={!newFieldLabel.trim()}
                  className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition disabled:opacity-40"
                >
                  <Plus size={14} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Added Extra Fields List */}
            {formConfig.extraFields.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Added Custom Fields ({formConfig.extraFields.length})
                </p>
                {formConfig.extraFields.map((field) => (
                  <div
                    key={field.id}
                    className="p-3 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-white border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                        {field.type === 'file' ? (
                          <FileUp size={14} />
                        ) : field.type === 'date' ? (
                          <Calendar size={14} />
                        ) : field.type === 'yes_no' ? (
                          <ToggleLeft size={14} />
                        ) : (
                          <Type size={14} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{field.label}</p>
                        <p className="text-[10px] text-slate-500 uppercase font-semibold">
                          {field.type === 'file'
                            ? 'File Upload'
                            : field.type === 'yes_no'
                            ? 'Yes / No'
                            : field.type}{' '}
                          • {field.required ? 'Mandatory' : 'Optional'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveExtraField(field.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Remove field"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 1D. PG Poster Details */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-4 md:p-6 shadow-xs">
            <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-3">
              PG Details on Poster & Check-in Header
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">PG Brand Name</label>
                <input
                  type="text"
                  value={pgName}
                  onChange={(e) => setPgName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Branch / Location</label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Warden Helpline</label>
                <input
                  type="text"
                  value={wardenPhone}
                  onChange={(e) => setWardenPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Wi-Fi Name (SSID)</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Wi-Fi Password</label>
                <input
                  type="text"
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gate Closing Curfew</label>
                <input
                  type="text"
                  value={curfewTime}
                  onChange={(e) => setCurfewTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-2 md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  PG House Rules & Admission Terms
                </label>
                <textarea
                  rows={2}
                  value={houseRules}
                  onChange={(e) => setHouseRules(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Submit & Generate QR CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 text-white p-4 md:p-5 rounded-3xl shadow-lg">
            <div className="text-xs text-slate-300">
              <strong className="text-white block text-sm">Ready to generate your PG QR Code?</strong>
              Includes 2 default mandatory files + {totalExtraFiles} extra file upload(s) +{' '}
              {formConfig.extraFields.filter((f) => f.type !== 'file').length} custom field(s).
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50 shrink-0"
            >
              <QrCode size={16} />
              <span>{saving ? 'Generating QR...' : 'Save Form & Generate QR Code'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* STEP 2: GENERATED QR CODE & PRINTABLE A4 WALL POSTER            */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {step === 'generated' && (
        <div className="space-y-5">
          {/* Action Bar */}
          <div className="print:hidden flex flex-wrap items-center gap-2.5">
            <a
              href={checkinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
            >
              <ExternalLink size={14} />
              <span>Preview Check-in Form</span>
            </a>
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copied ? 'Link Copied!' : 'Copy Check-in Link'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-2 shadow-md shadow-blue-500/20"
            >
              <Printer size={15} />
              <span>Print A4 Wall Poster</span>
            </button>
          </div>

          {/* Unique Link Banner */}
          <div className="print:hidden p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-slate-500 block text-[11px]">Your PG's Unique Check-in URL:</span>
              <span className="font-mono font-bold text-blue-900 select-all break-all">{checkinUrl}</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 whitespace-nowrap shrink-0">
              {2 + totalExtraFiles} Files • {formConfig.extraFields.length} Extra Fields
            </span>
          </div>

          {/* Printable Poster Canvas */}
          <div className="flex justify-center">
            <div
              id="printable-poster"
              className="w-full max-w-xl bg-white border-2 border-slate-800 rounded-3xl p-6 md:p-10 shadow-xl text-center space-y-6 print:border-none print:shadow-none print:p-4"
            >
              {/* Header */}
              <div className="border-b-2 border-slate-100 pb-5">
                <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Official Resident Admission</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">{pgName}</h2>
                <p className="text-xs font-semibold text-slate-500 mt-1">{branch}</p>
              </div>

              {/* Call to action */}
              <div>
                <h3 className="text-base md:text-lg font-extrabold text-slate-900">
                  Scan with Phone Camera to Check-In
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  No app store download needed • Opens directly in your mobile browser
                </p>
              </div>

              {/* QR Code Container */}
              <div className="flex justify-center my-4">
                <div className="p-4 bg-white rounded-3xl border-2 border-blue-600 shadow-lg inline-block">
                  <img
                    src={qrCodeImageUrl}
                    alt={`${pgName} Check-in QR Code`}
                    className="w-52 h-52 md:w-56 md:h-56 object-contain"
                    crossOrigin="anonymous"
                  />
                </div>
              </div>

              {/* 3 Step Instruction Pills */}
              <div className="grid grid-cols-3 gap-2.5 text-left">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                    1
                  </div>
                  <p className="text-xs font-bold text-slate-800">Scan QR</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Use camera or Google Lens</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                    2
                  </div>
                  <p className="text-xs font-bold text-slate-800">Fill Details</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Details & ID documents</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                    3
                  </div>
                  <p className="text-xs font-bold text-slate-800">Get Keys</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Warden assigns your bed</p>
                </div>
              </div>

              {/* Facilities & Support Bar */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-around gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-blue-400" />
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block">Wi-Fi: {wifiSsid}</span>
                    <span className="font-bold">Pass: {wifiPassword}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block">Warden Helpline</span>
                    <span className="font-bold">+91 {wardenPhone}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-semibold pt-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Curfew: {curfewTime} • Verified Digital Check-in by PG Manager</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
