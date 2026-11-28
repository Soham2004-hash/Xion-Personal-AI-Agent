function RobotAvatar({ status = 'idle', size = 'large' }) {
  return (
    <div className={`robot-avatar ${size} ${status}`} aria-label={`XION ${status}`}>
      <div className="robot-aura" />
      <div className="robot-sparkles">
        <span className="robot-spark spark-one">✦</span>
        <span className="robot-spark spark-two">✧</span>
        <span className="robot-spark spark-three">✦</span>
        <span className="robot-spark spark-four">✧</span>
        <span className="robot-spark spark-five">✦</span>
        <span className="robot-spark spark-six">✧</span>
      </div>

      <svg className="robot-head" viewBox="0 0 240 240" fill="none">
        <defs>
          <linearGradient id="robotShell" x1="35" y1="25" x2="205" y2="215">
            <stop stopColor="#B69AFF" />
            <stop offset="0.5" stopColor="#7655D9" />
            <stop offset="1" stopColor="#30235F" />
          </linearGradient>
          <linearGradient id="robotFace" x1="60" y1="65" x2="180" y2="185">
            <stop stopColor="#252B49" />
            <stop offset="1" stopColor="#101522" />
          </linearGradient>
          <linearGradient id="robotEye" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#A7FFFF" />
            <stop offset="1" stopColor="#8D74FF" />
          </linearGradient>
        </defs>

        <path d="M47 99 Q25 99 29 128 Q31 148 52 146" stroke="#A58AFF" strokeWidth="9" strokeLinecap="round"/>
        <path d="M193 99 Q215 99 211 128 Q209 148 188 146" stroke="#A58AFF" strokeWidth="9" strokeLinecap="round"/>
        <rect x="43" y="36" width="154" height="168" rx="55" fill="url(#robotShell)" stroke="#C7B5FF" strokeWidth="2"/>
        <rect x="56" y="53" width="128" height="137" rx="44" fill="url(#robotFace)" stroke="#7863B9" strokeWidth="2"/>

        <path d="M77 105 Q91 91 107 105" stroke="#B7A5FF" strokeWidth="4" strokeLinecap="round" opacity=".7"/>
        <path d="M133 105 Q149 91 163 105" stroke="#B7A5FF" strokeWidth="4" strokeLinecap="round" opacity=".7"/>

        <rect x="75" y="113" width="35" height="23" rx="11.5" fill="url(#robotEye)"/>
        <rect x="130" y="113" width="35" height="23" rx="11.5" fill="url(#robotEye)"/>
        <path d="M93 119 V129 M148 119 V129" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round"/>

        <path d="M99 157 Q120 174 141 157" stroke="#7CEBEB" strokeWidth="4" strokeLinecap="round"/>
        <circle cx="120" cy="25" r="6" fill="#BBA6FF"/>
        <path d="M120 25 V37" stroke="#BBA6FF" strokeWidth="3"/>
        <circle cx="120" cy="25" r="11" stroke="#A58AFF" strokeOpacity=".5"/>
        <path d="M70 75 H170" stroke="#BCA8FF" strokeOpacity=".2" strokeWidth="2"/>
      </svg>
      <div className="robot-label">XION AI</div>
    </div>
  )
}

export default RobotAvatar
