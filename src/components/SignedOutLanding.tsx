import { GoogleSignInButton } from './GoogleSignInButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-screen bg-light-surface flex flex-col items-center justify-center p-gutter-lg">
      <div className="w-full max-w-xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-sm p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Brand */}
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
              monitor_heart
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface leading-tight">
              ICU KPI Pulse
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              แผนกผู้ป่วยวิกฤต (ICU) • โรงพยาบาลราชธานีหนองแค
            </p>
          </div>
        </div>

        {/* Intro */}
        <div className="flex flex-col gap-gutter-sm border-t border-light-outline-variant pt-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface text-balance">
            เชื่อมต่อ Google Sheets เพื่อจัดเก็บและบันทึกตัวชี้วัดคุณภาพ
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
            เข้าสู่ระบบด้วยบัญชี Google เพื่อสร้างหรือเชื่อมต่อสเปรดชีตสำหรับจัดเก็บตัวชี้วัดทั้ง 14 ข้อ
            แยกตามสิทธิ์ประกันสังคม เงินสด และ UCEP พร้อมรายละเอียดและแนวทางการแก้ไขที่บันทึกไว้ใน Google Sheets ของคุณโดยตรง
          </p>
        </div>

        {/* Capabilities list (clean, unboxed rows) */}
        <div className="flex flex-col gap-gutter-sm bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant">
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary text-headline-sm shrink-0 mt-0.5"
              aria-hidden="true"
            >
              table_view
            </span>
            <p className="font-body text-body-sm text-light-on-surface">
              สร้างไฟล์ Google Sheets ใหม่หรือเลือกเชื่อมสเปรดชีตที่มีอยู่เดิมเพื่อดึงข้อมูลจริงมาแสดงผลทันที
            </p>
          </div>
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary text-headline-sm shrink-0 mt-0.5"
              aria-hidden="true"
            >
              sync
            </span>
            <p className="font-body text-body-sm text-light-on-surface">
              บันทึกข้อมูลรายเดือนและแผนปรับปรุงคุณภาพลงใน Google Sheets โดยมีการยืนยันก่อนบันทึกทุกครั้ง
            </p>
          </div>
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-primary text-headline-sm shrink-0 mt-0.5"
              aria-hidden="true"
            >
              shield
            </span>
            <p className="font-body text-body-sm text-light-on-surface">
              เข้าถึงเฉพาะบริการ Google Sheets ตามสิทธิ์ที่คุณอนุญาตเท่านั้น
            </p>
          </div>
        </div>

        {/* Error / Notice */}
        {notice && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-error/40 flex items-start gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-headline-sm shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-sm">{notice}</span>
          </div>
        )}

        {/* Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-xs">
          <GoogleSignInButton
            onClick={onSignIn}
            disabled={isSigningIn}
            label={isSigningIn ? 'กำลังเข้าสู่ระบบ...' : 'Sign in with Google'}
          />
          <span className="font-body text-body-sm text-light-on-surface-variant">
            ใช้บัญชี Google เพื่อเชื่อมต่อ Google Sheets
          </span>
        </div>
      </div>
    </div>
  );
}
