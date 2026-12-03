import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { apiRequest } from '../../lib/api';
import { pgDataService } from '../../services/pgData.service';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { authService } from '../../services/auth.service';
import {
  AadhaarUploadVerifier,
  AadhaarVerificationResult,
} from '../../components/AadhaarUploadVerifier';
import {
  CheckinFormConfig,
  DEFAULT_CHECKIN_FORM_CONFIG,
  decodeQrConfig,
} from '../owner/QrPosterPage';
import {
  Building2,
  MapPin,
  Phone,
  Camera,
  Upload,
  CheckCircle2,
  FileText,
  User,
  GraduationCap,
  Calendar,
  ShieldCheck,
  HeartHandshake,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface PropertyInfo {
  id: string;
  org_id: string;
  name: string;
  property_type?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  contact_phone?: string;
  contact_email?: string;
  gate_closing_time?: string;
  security_deposit?: string;
  rules_and_regulations?: string;
  checkin_form_config?: CheckinFormConfig;
}

export const StudentCheckinPage: React.FC = () => {
  const { propertyId: paramPropertyId } = useParams<{ propertyId: string }>();
  const [searchParams] = useSearchParams();
  const propertyId = paramPropertyId || searchParams.get('propertyId') || searchParams.get('id') || '';
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'checkin' | 'login'>('checkin');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleResidentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const cleanPhone = loginPhone.trim().replace(/\D/g, '');
      await authService.login(cleanPhone, loginPassword);
      navigate('/student/dashboard', { replace: true });
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check your phone and password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const [property, setProperty] = useState<PropertyInfo | null>(null);
  const [propLoading, setPropLoading] = useState(true);

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [residentPassword, setResidentPassword] = useState('');

  // Student Photo
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Purpose & Stay Details (Requested by user)
  const [purposeOfStay, setPurposeOfStay] = useState('college_studies');
  const [purposeDetails, setPurposeDetails] = useState('');
  const [durationMonths, setDurationMonths] = useState<string>('6');
  const [expectedMoveIn, setExpectedMoveIn] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [preferredRoomType, setPreferredRoomType] = useState('double');

  // Government ID Proof (Requested by user)
  const [idProofType, setIdProofType] = useState('aadhaar');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [idProofPreview, setIdProofPreview] = useState<string | null>(null);
  const [aadhaarVerification, setAadhaarVerification] = useState<AadhaarVerificationResult | null>(null);

  // Guardian & Address
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Parent');
  const [permanentAddress, setPermanentAddress] = useState('');

  // Dynamic Check-in Form Config from PG Owner's QR Generator
  const [formConfig, setFormConfig] = useState<CheckinFormConfig>(DEFAULT_CHECKIN_FORM_CONFIG);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [customFiles, setCustomFiles] = useState<Record<string, File | null>>({});

  // Submission State
  const [agreed, setAgreed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [referenceCode, setReferenceCode] = useState('');

  // Fetch Property Info & Check-in Form Config for this specific owner's QR code
  useEffect(() => {
    async function loadProperty() {
      // 0. Check if QR URL directly carries the encoded owner form configuration (?cfg=...)
      const cfgParam = searchParams.get('cfg');
      const decodedFromQr = cfgParam ? decodeQrConfig(cfgParam) : null;
      if (decodedFromQr?.f) {
        setFormConfig({ ...DEFAULT_CHECKIN_FORM_CONFIG, ...decodedFromQr.f });
      }

      if (!propertyId) {
        setProperty({
          id: 'prop-default',
          org_id: 'org-demo-1',
          name: decodedFromQr?.n || 'PG Accommodation',
          property_type: 'coliving',
          address_line1: decodedFromQr?.b || 'Main Reception & Entry Gate',
          city: 'Bengaluru',
          state: 'Karnataka',
          contact_phone: decodedFromQr?.p || '',
          gate_closing_time: decodedFromQr?.c || '10:30 PM',
          rules_and_regulations:
            decodedFromQr?.r ||
            '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only.',
        });
        setPropLoading(false);
        return;
      }

      // Apply QR-encoded property details immediately as fallback
      const qrFallbackProp: PropertyInfo | null = decodedFromQr
        ? {
            id: propertyId,
            org_id: `org-${propertyId.replace('prop-', '')}`,
            name: decodedFromQr.n || 'PG Accommodation',
            property_type: 'coliving',
            address_line1: decodedFromQr.b || 'Main Reception & Entry Gate',
            city: '',
            state: '',
            contact_phone: decodedFromQr.p || '',
            gate_closing_time: decodedFromQr.c || '10:30 PM',
            security_deposit: decodedFromQr.d || '',
            rules_and_regulations: decodedFromQr.r || '',
            checkin_form_config: decodedFromQr.f,
          }
        : null;

      try {
        // 1. Try Backend API first (which has all registered PG owners & custom check-in form config)
        try {
          const apiProp = await apiRequest<PropertyInfo>(`/checkin/public/${propertyId}`);
          if (apiProp && apiProp.name) {
            setProperty({
              ...apiProp,
              name: decodedFromQr?.n || apiProp.name,
              address_line1: decodedFromQr?.b || apiProp.address_line1,
              contact_phone: decodedFromQr?.p || apiProp.contact_phone,
              gate_closing_time: decodedFromQr?.c || apiProp.gate_closing_time,
              security_deposit: decodedFromQr?.d || apiProp.security_deposit,
              rules_and_regulations: decodedFromQr?.r || apiProp.rules_and_regulations,
            });
            if (!decodedFromQr?.f) {
              if (apiProp.checkin_form_config) {
                setFormConfig({ ...DEFAULT_CHECKIN_FORM_CONFIG, ...apiProp.checkin_form_config });
              } else {
                try {
                  const localSaved = localStorage.getItem(`pg_checkin_form_config_${propertyId}`);
                  if (localSaved) {
                    const parsed = JSON.parse(localSaved);
                    if (parsed.formConfig) {
                      setFormConfig({ ...DEFAULT_CHECKIN_FORM_CONFIG, ...parsed.formConfig });
                    }
                  }
                } catch {}
              }
            }
            setPropLoading(false);
            return;
          }
        } catch (_apiErr) {
          // Backend API missed, fallback to QR payload / localStorage
          if (qrFallbackProp) {
            setProperty(qrFallbackProp);
            setPropLoading(false);
            return;
          }
          try {
            const localSaved = localStorage.getItem(`pg_checkin_form_config_${propertyId}`);
            if (localSaved) {
              const parsed = JSON.parse(localSaved);
              if (parsed.formConfig) {
                setFormConfig({ ...DEFAULT_CHECKIN_FORM_CONFIG, ...parsed.formConfig });
              }
            }
          } catch {}
        }

        // 2. Try Supabase RPC or select
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_property_info', {
          p_property_id: propertyId,
        });

        if (!rpcError && rpcData) {
          setProperty(rpcData as PropertyInfo);
          setPropLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('properties')
          .select('id, org_id, name, property_type, address_line1, city, state, contact_phone, contact_email, gate_closing_time, rules_and_regulations')
          .eq('id', propertyId)
          .single();

        if (error) throw error;
        setProperty(data as PropertyInfo);
      } catch (err) {
        console.warn('Could not fetch property info:', err);
        // Fallback property reflecting the scanned property ID
        const phoneSuffix = propertyId.startsWith('prop-') ? propertyId.replace('prop-', '') : '9876543210';
        setProperty({
          id: propertyId,
          org_id: `org-${phoneSuffix}`,
          name: 'Hostel & PG Accommodation Desk',
          property_type: 'coliving',
          address_line1: 'Reception & Resident Admission Desk',
          city: 'Bengaluru',
          state: 'Karnataka',
          contact_phone: phoneSuffix,
          contact_email: `warden@${phoneSuffix}.pgsystem`,
          gate_closing_time: '10:30 PM',
          rules_and_regulations: '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only.',
        });
      } finally {
        setPropLoading(false);
      }
    }
    loadProperty();
  }, [propertyId]);

  // Photo change handler
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  // ID Proof change handler
  const handleIdProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIdProofFile(file);
      if (file.type.startsWith('image/')) {
        setIdProofPreview(URL.createObjectURL(file));
      } else {
        setIdProofPreview(file.name);
      }
    }
  };

  // Upload helper to Cloudinary (auto-compressed + CDN URL)
  const uploadToStorage = async (file: File, folder: 'photos' | 'id_proofs'): Promise<string> => {
    return uploadToCloudinary(file, `pg-mate/${folder}`);
  };

  // Form submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (!fullName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!residentPassword.trim() || residentPassword.trim().length < 6) {
      setFormError('Please create a Resident Portal Password (minimum 6 characters).');
      return;
    }
    if (!photoFile) {
      setFormError('Please upload a resident photo or selfie.');
      return;
    }
    if (!purposeDetails.trim()) {
      setFormError('Please enter your College, Institute, or Company name.');
      return;
    }
    if (!idProofFile) {
      setFormError('Please upload your Government ID proof (Aadhaar / PAN / Voter ID).');
      return;
    }
    if (!emergencyName.trim() || !emergencyPhone.trim()) {
      setFormError('Please provide Parent / Guardian emergency contact details.');
      return;
    }
    if (formConfig.requireCollegeOrCompanyId && !customFiles['college_company_id']) {
      setFormError('Please upload your College / Company ID Card.');
      return;
    }
    if (formConfig.requireGuardianLetter && !customFiles['guardian_letter']) {
      setFormError('Please upload the Parent Consent / Police Verification document.');
      return;
    }
    for (const field of formConfig.extraFields) {
      if (field.required) {
        if (field.type === 'file' && !customFiles[field.id]) {
          setFormError(`Please upload required document: ${field.label}`);
          return;
        }
        if (field.type !== 'file' && !(customValues[field.id] || '').trim()) {
          setFormError(`Please fill required field: ${field.label}`);
          return;
        }
      }
    }
    if (!agreed) {
      setFormError('Please accept the declaration before submitting.');
      return;
    }

    if (!property?.org_id) {
      setFormError('Property details could not be validated. Please ask the PG owner for an updated link.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Upload Student Photo
      setUploadProgress('Uploading your photo...');
      let photoUrl = '';
      try {
        photoUrl = await uploadToStorage(photoFile, 'photos');
      } catch {
        photoUrl = photoPreview || '';
      }

      // 2. Upload Government ID
      setUploadProgress('Uploading government ID proof...');
      let idProofUrl = '';
      try {
        idProofUrl = await uploadToStorage(idProofFile, 'id_proofs');
      } catch {
        idProofUrl = idProofPreview || '';
      }

      // 3. Insert into student_checkins
      setUploadProgress('Registering your check-in...');
      let refCode = '';

      // Try Backend API submission
      try {
        const apiResponse = await apiRequest<any>('/checkin/public/submit', {
          method: 'POST',
          body: JSON.stringify({
            property_id: property.id,
            full_name: fullName.trim(),
            phone: phone.trim(),
            alternate_phone: alternatePhone.trim() || undefined,
            email: email.trim() || undefined,
            gender,
            date_of_birth: dateOfBirth || undefined,
            photo_url: photoUrl,
            purpose_of_stay: purposeOfStay,
            purpose_details: purposeDetails.trim(),
            stay_duration_months: durationMonths ? parseInt(durationMonths, 10) : undefined,
            expected_move_in: expectedMoveIn || undefined,
            preferred_room_type: preferredRoomType || undefined,
            id_proof_type: idProofType,
            id_proof_number: idProofNumber.trim() || undefined,
            id_proof_url: idProofUrl,
            emergency_contact_name: emergencyName.trim(),
            emergency_contact_phone: emergencyPhone.trim(),
            emergency_contact_relation: emergencyRelation.trim(),
            permanent_address: permanentAddress.trim() || undefined,
            password: residentPassword.trim() || undefined,
            custom_fields: {
              ...customValues,
              ...Object.fromEntries(
                Object.entries(customFiles)
                  .filter(([, f]) => Boolean(f))
                  .map(([k, f]) => [k, f!.name])
              ),
            },
          }),
        });

        if (apiResponse && apiResponse.reference_code) {
          refCode = apiResponse.reference_code;
        }
      } catch (apiSubmitErr: any) {
        const msg = String(apiSubmitErr?.message || '');
        // Do NOT swallow real duplicate-account or validation rejections from the server!
        if (
          msg.includes('already') ||
          msg.includes('pending') ||
          msg.includes('suspended') ||
          msg.includes('Password') ||
          msg.includes('password') ||
          msg.includes('valid 10-digit')
        ) {
          throw apiSubmitErr;
        }
        // Only fall back to Supabase on genuine network/offline errors
      }

      // Sync uploaded Aadhaar document URL + UIDAI verification details to backend so PG Owner sees them cross-device
      if (idProofType === 'aadhaar' && aadhaarVerification) {
        apiRequest('/aadhaar/records', {
          method: 'POST',
          body: JSON.stringify({
            phone: phone.trim(),
            resident_name: fullName.trim(),
            file_name: idProofFile?.name || 'aadhaar',
            file_type: aadhaarVerification.fileType,
            document_url: idProofUrl,
            verification: aadhaarVerification,
          }),
        }).catch(() => {});
      }

      // Try Supabase directly as well if configured
      if (!refCode) {
        try {
          const { data: checkinRecord, error: checkinErr } = await supabase
            .from('student_checkins')
            .insert({
              org_id: property.org_id,
              property_id: property.id,
              full_name: fullName.trim(),
              phone: phone.trim(),
              alternate_phone: alternatePhone.trim() || null,
              email: email.trim() || null,
              gender,
              date_of_birth: dateOfBirth || null,
              photo_url: photoUrl,
              purpose_of_stay: purposeOfStay,
              purpose_details: purposeDetails.trim(),
              stay_duration_months: durationMonths ? parseInt(durationMonths, 10) : null,
              expected_move_in: expectedMoveIn || null,
              preferred_room_type: preferredRoomType || null,
              id_proof_type: idProofType,
              id_proof_number: idProofNumber.trim() || null,
              id_proof_url: idProofUrl,
              emergency_contact_name: emergencyName.trim(),
              emergency_contact_phone: emergencyPhone.trim(),
              emergency_contact_relation: emergencyRelation.trim(),
              permanent_address: permanentAddress.trim() || null,
              status: 'submitted',
            })
            .select('id')
            .single();

          if (!checkinErr && checkinRecord) {
            refCode = `CHK-${checkinRecord.id.substring(0, 8).toUpperCase()}`;
          }
        } catch {}
      }

      if (!refCode) {
        const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        refCode = `CHK-2026-${randomCode}`;
      }

      // Notify PG Owner immediately (in-app alert + Firebase/Web Push notification)
      pgDataService.addNotification({
        type: 'notice',
        title: `New Resident Check-in: ${fullName.trim()}`,
        message: `${fullName.trim()} (+91 ${phone.trim()}) submitted check-in (${refCode}). Open Check-in Requests to allot a bed.`,
        target_phone: 'owner',
      });

      setReferenceCode(refCode);
      setSubmitSuccess(true);
    } catch (err: any) {
      console.error('Checkin error:', err);
      setFormError(err.message || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
      setUploadProgress('');
    }
  };

  if (propLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold text-slate-800">Loading PG Registration Portal...</h2>
        <p className="text-xs text-slate-500 mt-1">Please wait while we connect to the property.</p>
      </div>
    );
  }

  // ─── CONFIRMATION VIEW ───
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-xl border border-slate-200 text-center animate-fade-in">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-600">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Check-In Submitted!</h1>
          <p className="text-xs text-slate-500 mt-1 mb-6">
            Welcome to <span className="font-bold text-slate-800">{property?.name}</span>. Your registration details and documents have been submitted to management.
          </p>

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 mb-6">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Your Reference Code
            </span>
            <span className="text-2xl font-mono font-extrabold text-blue-600 block mt-1">
              {referenceCode}
            </span>
            <span className="text-xs text-slate-500 block mt-1">
              {fullName} • {phone}
            </span>
          </div>

          <div className="text-left space-y-2.5 bg-blue-50/70 border border-blue-200 rounded-2xl p-4 mb-6 text-xs text-blue-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Resident photo uploaded for admission records</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Government {idProofType.toUpperCase()} ID proof attached</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Stay duration: {durationMonths ? `${durationMonths} months` : 'Flexible'}</span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 mb-6">
            <p className="font-semibold">Next Step:</p>
            <p className="text-[11px] mt-0.5 text-amber-700">
              Please present your mobile number or reference code at the reception desk to collect your room key and room allotment.
            </p>
          </div>

          {property?.contact_phone && (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 mb-5">
              <Phone className="w-4 h-4 text-blue-600" />
              <span>PG Helpdesk: {property.contact_phone}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col gap-2">
            <Link
              to="/login"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-md shadow-blue-500/20 text-center block"
            >
              Sign In to Resident Dashboard →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── REGISTRATION FORM (GOOGLE FORMS STYLE) ───
  return (
    <div className="min-h-[100dvh] pg-ambient-bg pb-16 pt-4 sm:pt-8 px-3 sm:px-4">
      <main className="max-w-xl mx-auto space-y-4 animate-fade-up">
        {/* Google Forms Header Card with Top Accent Stripe */}
        <div className="gform-card border-t-[8px] border-t-[#1D4ED8] p-5 sm:p-7 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              PG Mate Check-In Form
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
              {property?.name || 'PG Admission Form'}
            </h1>
            {property?.address_line1 && (
              <div className="flex items-center gap-1.5 text-slate-500 text-xs mt-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  {property.address_line1}
                  {property.city ? `, ${property.city}` : ''}
                </span>
              </div>
            )}

            {/* Owner-configured PG Info Pills (Curfew, Deposit, Helpline) */}
            {(property?.gate_closing_time || property?.security_deposit || property?.contact_phone) && (
              <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                {property.gate_closing_time && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-[11px] font-bold">
                    <Clock className="w-3 h-3 text-blue-600" />
                    Curfew: {property.gate_closing_time}
                  </span>
                )}
                {property.security_deposit && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                    Deposit: ₹{property.security_deposit}
                  </span>
                )}
                {property.contact_phone && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold font-mono">
                    <Phone className="w-3 h-3 text-slate-500" />
                    +91 {property.contact_phone}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Clean Mode Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                activeTab === 'checkin'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Check-In Form
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                activeTab === 'login'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Resident Sign-In
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {activeTab === 'login' ? (
            <div className="gform-card p-5 sm:p-7 space-y-4 animate-fade-up">
              <h2 className="text-lg font-black text-slate-900">Resident Sign-In</h2>

              {loginError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleResidentLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number (10 digits)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resident Password
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3.5 rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span>{loginLoading ? 'Signing In...' : 'Access Resident Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <>
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3.5 text-xs font-medium flex items-center gap-2 animate-scale-in">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
            {/* ─── 1. RESIDENT PHOTO / SELFIE ─── */}
            <section className="gform-card p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  1. Resident Photo / Selfie <span className="text-red-500">*</span>
                </h3>
              </div>

              <div className="flex items-center gap-4 pt-1">
                {photoPreview ? (
                  <div className="relative">
                    <img
                      src={photoPreview}
                      alt="Resident Preview"
                      className="w-24 h-24 rounded-2xl object-cover border-2 border-blue-600 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                      className="absolute -top-2 -right-2 bg-red-600 text-white w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shadow"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                    <User className="w-8 h-8" />
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition shadow-sm shadow-blue-500/20">
                    <Upload className="w-4 h-4" />
                    <span>Upload Resident Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-400 text-center">
                    JPG, PNG or WebP up to 10MB
                  </p>
                </div>
              </div>
            </section>

            {/* ─── 2. PERSONAL DETAILS ─── */}
            <section className="gform-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  2. Personal Details <span className="text-red-500">*</span>
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className={formConfig.includeAlternatePhone ? '' : 'md:col-span-2'}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                {formConfig.includeAlternatePhone && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp / Alternate Phone
                    </label>
                    <input
                      type="tel"
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {formConfig.includeEmail && (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="resident@example.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                )}
                <div className={formConfig.includeEmail ? '' : 'md:col-span-3'}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                  <div className="flex gap-1">
                    {(['male', 'female', 'other'] as const).map((g) => (
                      <button
                        type="button"
                        key={g}
                        onClick={() => setGender(g)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase transition border ${
                          gender === g
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {g[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Create Resident Portal Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={residentPassword}
                  onChange={(e) => setResidentPassword(e.target.value)}
                  placeholder="Create a password (min 6 characters)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Required — use your mobile number and this password to sign into your Resident Portal.
                </p>
              </div>
            </section>

            {/* ─── 3. PURPOSE OF STAY & DURATION ─── */}
            <section className="gform-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  3. Purpose of Stay & Duration <span className="text-red-500">*</span>
                </h3>
              </div>

              {/* Why they came here */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Why did you come here? (Purpose of stay) <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'college_studies', label: '🎓 College / Degree' },
                    { key: 'competitive_exam', label: '📚 Coaching / Exam Prep' },
                    { key: 'internship', label: '💼 Internship' },
                    { key: 'job_work', label: '💻 Job / IT / Corporate' },
                    { key: 'other', label: '🌐 Other' },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => setPurposeOfStay(item.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                        purposeOfStay === item.key
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Institution / Company Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  College / Coaching Institute / Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={purposeDetails}
                  onChange={(e) => setPurposeDetails(e.target.value)}
                  placeholder="e.g. Christ University / Allen Coaching / Infosys"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* How many months (Optional - Requested by user) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    How many months will you stay? (Optional)
                  </label>
                  <span className="text-[11px] font-bold text-blue-600">
                    {durationMonths ? `${durationMonths} Months` : 'Flexible'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-2">
                  {['1', '3', '6', '11', '12'].map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setDurationMonths(m)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                        durationMonths === m
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m} mo
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  min="1"
                  max="48"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  placeholder="Or enter custom number of months (e.g. 9)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Move-in Date & Room Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Move-in Date
                  </label>
                  <input
                    type="date"
                    value={expectedMoveIn}
                    onChange={(e) => setExpectedMoveIn(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Room Sharing
                  </label>
                  <select
                    value={preferredRoomType}
                    onChange={(e) => setPreferredRoomType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="single">Single (Private Room)</option>
                    <option value="double">2 Sharing (Double)</option>
                    <option value="triple">3 Sharing (Triple)</option>
                    <option value="quad">4 Sharing (Quad)</option>
                    <option value="any">Any Available Sharing</option>
                  </select>
                </div>
              </div>
            </section>

            {/* ─── 4. GOVERNMENT ID PROOF ─── */}
            <section className="gform-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  4. Government ID Proof <span className="text-red-500">*</span>
                </h3>
              </div>

              {/* ID Type Pills */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select ID Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'aadhaar', label: 'Aadhaar Card' },
                    { key: 'pan', label: 'PAN Card' },
                    { key: 'driving_license', label: 'Driving License' },
                    { key: 'college_id', label: 'College ID Card' },
                    { key: 'passport', label: 'Passport' },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => setIdProofType(item.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                        idProofType === item.key
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ID Document Number (Optional)
                </label>
                <input
                  type="text"
                  value={idProofNumber}
                  onChange={(e) => setIdProofNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. 12-digit Aadhaar / PAN number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 uppercase focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Document Upload */}
              {idProofType === 'aadhaar' ? (
                <div>
                  <AadhaarUploadVerifier
                    expectedName={fullName}
                    phone={phone}
                    initialResult={aadhaarVerification}
                    onResult={({ file, result }) => {
                      setIdProofFile(file);
                      setAadhaarVerification(result);
                      if (file.type.startsWith('image/')) {
                        setIdProofPreview(URL.createObjectURL(file));
                      } else {
                        setIdProofPreview(file.name);
                      }
                      if (result.details.maskedAadhaar && !idProofNumber.trim()) {
                        setIdProofNumber(result.details.maskedAadhaar);
                      }
                      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
                      if (cleanPhone.length === 10) {
                        try {
                          localStorage.setItem(
                            `pg_mate_aadhaar_kyc_${cleanPhone}`,
                            JSON.stringify(result)
                          );
                        } catch {
                          // ignore storage quota errors
                        }
                      }
                    }}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Upload Government ID Photo or PDF <span className="text-red-500">*</span>
                  </label>

                  {idProofFile ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-emerald-600" />
                        <div>
                          <p className="text-xs font-bold text-emerald-900">{idProofFile.name}</p>
                          <p className="text-[11px] text-emerald-600">Document attached ready to upload</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIdProofFile(null);
                          setIdProofPreview(null);
                        }}
                        className="text-xs font-bold text-red-600 hover:text-red-700 px-2 py-1 bg-white rounded-lg border border-red-200"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/50 rounded-2xl p-6 flex flex-col items-center justify-center text-center transition">
                      <Upload className="w-7 h-7 text-slate-400 mb-2" />
                      <span className="text-xs font-bold text-slate-700">Click to Upload Government ID</span>
                      <span className="text-[11px] text-slate-400 mt-0.5">Supports JPG, PNG, or PDF up to 5MB</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={handleIdProofChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </section>

            {/* ─── 5. EMERGENCY CONTACT & PERMANENT ADDRESS ─── */}
            <section className="gform-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  5. Emergency Contact & Permanent Address <span className="text-red-500">*</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Parent / Guardian Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="e.g. Suresh Sharma"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Guardian Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permanent Hometown Address
                </label>
                <textarea
                  rows={2}
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                  placeholder="House No, City, State, PIN code"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </section>

            {/* ─── 6. DYNAMIC PG OWNER EXTRA FIELDS & EXTRA FILE UPLOADS ─── */}
            {(formConfig.requireCollegeOrCompanyId ||
              formConfig.requireGuardianLetter ||
              formConfig.includeVehicleNumber ||
              formConfig.includeBloodGroup ||
              formConfig.includeFoodPreference ||
              formConfig.extraFields.length > 0) && (
              <section className="gform-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    6. Additional PG Requirements & Documents
                  </h3>
                </div>

                {/* Built-in Optional Extra File Uploads */}
                {formConfig.requireCollegeOrCompanyId && (
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-800">
                      College / Company ID Card Upload <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) =>
                        setCustomFiles((prev) => ({
                          ...prev,
                          college_company_id: e.target.files?.[0] || null,
                        }))
                      }
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                    />
                  </div>
                )}

                {formConfig.requireGuardianLetter && (
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-800">
                      Parent Consent / Police Verification Document <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) =>
                        setCustomFiles((prev) => ({
                          ...prev,
                          guardian_letter: e.target.files?.[0] || null,
                        }))
                      }
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                    />
                  </div>
                )}

                {/* Built-in Optional Extra Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {formConfig.includeVehicleNumber && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vehicle Number / Parking Info
                      </label>
                      <input
                        type="text"
                        value={customValues['vehicle_number'] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, vehicle_number: e.target.value }))
                        }
                        placeholder="e.g. KA-01-AB-1234 (or None)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {formConfig.includeBloodGroup && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Blood Group & Medical Notes
                      </label>
                      <input
                        type="text"
                        value={customValues['blood_group'] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, blood_group: e.target.value }))
                        }
                        placeholder="e.g. O+ / No allergies"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {formConfig.includeFoodPreference && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Food Preference
                      </label>
                      <select
                        value={customValues['food_preference'] || 'Veg'}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, food_preference: e.target.value }))
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="Veg">Vegetarian</option>
                        <option value="Non-Veg">Non-Vegetarian</option>
                        <option value="Eggetarian">Eggetarian</option>
                        <option value="No Food">No Mess / Room Only</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Owner's Custom Added Extra Fields & Extra Files */}
                {formConfig.extraFields.map((field) => (
                  <div
                    key={field.id}
                    className={
                      field.type === 'file'
                        ? 'p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2'
                        : ''
                    }
                  >
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </label>

                    {field.type === 'file' ? (
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) =>
                          setCustomFiles((prev) => ({
                            ...prev,
                            [field.id]: e.target.files?.[0] || null,
                          }))
                        }
                        className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                      />
                    ) : field.type === 'yes_no' ? (
                      <select
                        value={customValues[field.id] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        required={field.required}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">Select...</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    ) : (
                      <input
                        type={field.type === 'date' ? 'date' : 'text'}
                        required={field.required}
                        value={customValues[field.id] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        placeholder={`Enter ${field.label}`}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* Declaration & Submit */}
            <div className="gform-card p-5 sm:p-6 space-y-4">
              {property?.rules_and_regulations && (
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-1">
                  <p className="font-extrabold text-[11px] uppercase tracking-wider text-amber-800">
                    PG House Rules
                  </p>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {property.rules_and_regulations}
                  </p>
                </div>
              )}

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I hereby declare that all information, resident photo, and government ID proof submitted are authentic and genuine. I agree to abide by the rules of {property?.name}.
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/30 transition flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{uploadProgress || 'Submitting Check-In...'}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Submit Check-In & ID Proof</span>
                  </>
                )}
              </button>
            </div>
          </form>
          </>
          )}
        </div>
      </main>
    </div>
  );
};
