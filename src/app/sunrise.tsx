export function Sunrise() {
  return (
    <div className="dawn" aria-hidden="true">
      <div className="sun-disc"/>
      <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
        <path fill="#9caecf" d="M0 20 Q240 25 475 96 T950 110 T1440 36 V240 H0Z"/>
        <path fill="#617fac" d="M0 82 Q180 48 440 130 T980 109 T1440 72 V240 H0Z"/>
        <path fill="#304e80" d="M0 93 C240 70 470 231 804 144 S1200 74 1440 115 V240 H0Z"/>
        <path fill="#10294e" d="M0 121 C320 216 480 106 810 153 S1230 200 1440 108 V240 H0Z"/>
      </svg>
    </div>
  );
}
