import { Glyph, Mark } from "./marks";
import type { GlyphName } from "./marks";

const face = "M343 106H793L829 130V310L808 332H340L315 307V130Z";
const corner = "M-4 0H4M0-4V4";
const gridRows = [151, 165, 183, 205, 231, 262, 300, 345, 398, 461, 506];

export function HeaderRegister() {
  return <svg className="hero-register" viewBox="0 0 1200 250" preserveAspectRatio="xMidYMin slice" fill="none" aria-hidden="true" focusable="false"><g stroke="#484a46" strokeWidth=".65">{Array.from({length:28},(_,i) => {
    const x=18+((i*89)%1164), y=24+((i*41)%194);
    return <g transform={`translate(${x} ${y})`} key={i} opacity={.24+(i%4)*.12}>{i%3===0?<path d="M3 0H0v14h3m8-14h3v5m0 4v5h-3M5 5h4v4H5z"/>:i%3===1?<path d="m0 7 9-6 9 6-9 6-9-6Zm0 4 9 6 9-6"/>:<path d="M0 7h9m-4-4v8m8-8h8m-8 7h8m-8 7h7"/>}</g>;
  })}</g></svg>;
}

export function AllocationPass() {
  return <div className="hero-machine" aria-hidden="true">
    <div className="hero-mobile-poster" />
    <svg viewBox="0 0 1144 502" className="hero-art" fill="none" focusable="false">
      <defs>
        <radialGradient id="register-fade" cx=".5" cy=".65" r=".59"><stop stopColor="white"/><stop offset=".83" stopColor="white" stopOpacity=".65"/><stop offset="1" stopColor="black"/></radialGradient>
        <mask id="register-mask"><rect width="1144" height="502" fill="url(#register-fade)"/></mask>
        <linearGradient id="pass-blue" x1="320" y1="85" x2="821" y2="357" gradientUnits="userSpaceOnUse"><stop stopColor="#398df5"/><stop offset=".57" stopColor="#2874e5"/><stop offset="1" stopColor="#1e57ba"/></linearGradient>
        <linearGradient id="pass-edge" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#cad0c9"/><stop offset="1" stopColor="#778681"/></linearGradient>
        <linearGradient id="pass-ink" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#09172a"/><stop offset="1" stopColor="#143453"/></linearGradient>
        <radialGradient id="pass-shadow"><stop stopColor="#020306" stopOpacity=".94"/><stop offset="1" stopColor="#020306" stopOpacity="0"/></radialGradient>
        <pattern id="pass-hatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#b7dbff" strokeOpacity=".23" strokeWidth=".45"/></pattern>
        <pattern id="pass-serial" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M.5 0v11m3-11v11m3-11v11" stroke="#0a2246" strokeWidth=".7"/></pattern>
        <pattern id="pass-grain" width="144" height="144" patternUnits="userSpaceOnUse"><image href="/textures/pass-grain.png" width="144" height="144"/></pattern>
      </defs>
      <g mask="url(#register-mask)">
        <path d="M79 420 482 140h179l404 280M0 466h1144" stroke="#4b4c4b" strokeOpacity=".44"/>
        {Array.from({ length: 53 }, (_, i) => <path key={i} d={`M${-850 + i * 55} 501 ${458 + i * 4.1} 132`} stroke="#383938" strokeWidth={i % 4 === 0 ? 1 : .55} opacity={i % 4 === 0 ? .78 : .5}/>)}
        {gridRows.map((y, i) => <path key={y} d={`M${Math.max(0, 164 - i * 26)} ${y}H${Math.min(1144, 980 + i * 26)}`} stroke="#3b3b39" strokeWidth={i % 3 === 0 ? 1 : .55}/>)}
        <g className="art-mono" fontSize="8" fill="#6e777b"><text x="142" y="344">REG / GRID 045</text><text x="970" y="275">SUI / 0x06</text><text x="903" y="456">[ CHECKOUT BOUNDARY ]</text></g>
        <g stroke="#6e7471" strokeWidth=".65" opacity=".76"><path d={corner} transform="translate(141 358)"/><path d={corner} transform="translate(975 287)"/><path d={corner} transform="translate(275 237)"/><path d={corner} transform="translate(91 425)"/><path d={corner} transform="translate(1021 436)"/><path d={corner} transform="translate(849 145)"/></g>
      </g>
      <g stroke="#75746e" strokeWidth=".65" opacity=".55"><path d="M64 278h95l41-38h95M839 252h48l34-39h101" strokeDasharray="3 4"/><path d="M116 278v-12m-6 6h12M918 250h13m-6-6v12"/></g>
      <ellipse cx="578" cy="369" rx="342" ry="99" fill="url(#pass-shadow)"/>
      <path d="M706 344h128l54 47h78" stroke="#2971b9" strokeWidth="1" strokeDasharray="2 4"/>
      <path className="hero-trace" pathLength="1" d="M706 344h128l54 47h78" stroke="#52a7ff" strokeWidth="1.5"/>
      <g className="hero-slot" transform="translate(972 375)"><rect width="29" height="29" fill="#123a61" stroke="#59aaff"/><path d="M8 8h13v13H8z" fill="#53aaff" opacity=".65"/><path d="M-6 0v-6h6m29 0h6v6m0 29v6h-6m-29 0h-6v-6" stroke="#52a7ff"/><text x="-5" y="51" fill="#91b8da" fontSize="9" className="art-mono">SLOT 04 / HELD</text></g>
      <g className="pass-deck">
        <path d={face} transform="translate(0 44)" fill="#131818" stroke="#344644"/>
        <path d={face} transform="translate(0 37)" fill="#a6c2c2" stroke="#657d7d"/>
        <path d="M345 367h456l14-12m-468 1h438" stroke="#cfdfdc" strokeOpacity=".49"/>
        <path d={face} transform="translate(0 27)" fill="#827c6a" stroke="#3d3b33"/>
        <path d={face} transform="translate(0 21)" fill="#bfbaa6" stroke="#97958a"/>
        <path d="M341 347h468l15-15" stroke="#d9d1bc" strokeOpacity=".72"/>
        <path d={face} transform="translate(0 12)" fill="#15304c" stroke="#102039" strokeWidth="1.6"/>
        <path d={face} fill="url(#pass-blue)" stroke="#6cafef" strokeWidth=".8"/>
        <path d={face} fill="url(#pass-grain)" opacity=".16"/>
        <path d="M350 116h440l28 19v171l-15 15H345l-19-18V135l24-19Z" stroke="#b1d7ff" strokeOpacity=".37" strokeWidth=".7"/>
        <path d="M333 154h485M333 298h485m-218-143v143M693 116v36" stroke="#09254c" strokeOpacity=".38" strokeWidth=".8"/>
        <path d="M357 132h-7v14h7m7-14h7v5m0 4v5h-7m-5-10h4v5h-4z" stroke="#0b2950" strokeWidth=".85"/>
        <g className="art-mono" fill="#0a2248" fontSize="9"><text x="382" y="140" letterSpacing="1">ALLOCA ALLOCATION REGISTER</text><text x="714" y="140" letterSpacing=".7">SERIES 01 / R–0004</text><text x="350" y="178" letterSpacing="1.2">AUTHORITY / 01</text><text x="350" y="271" letterSpacing=".5">CHECKOUT REQUIRES CUSTOMER SIGNATURE</text><text x="350" y="314">INVENTORY / 04</text><text x="459" y="314">TERM / 05:00</text><text x="732" y="314">SUI TESTNET</text></g>
        <text x="347" y="235" fill="#091d3b" fontSize="51" className="art-display" letterSpacing="-2.5">Reserve only.</text>
        <path d="M351 252h204" stroke="#0e3260" strokeOpacity=".5" strokeDasharray="2 2"/>
        <path d="M616 174h185v105H616z" fill="#14396b" fillOpacity=".32" stroke="#11335f" strokeOpacity=".5"/>
        <path d="M622 180h172v92H622z" fill="url(#pass-hatch)" stroke="#78aaf8" strokeOpacity=".36"/>
        <g className="pass-inlay" transform="translate(650 184)">
          <path d="M7 0h105l9 10v69H0V7Z" fill="url(#pass-ink)" stroke="#76b5ff" strokeWidth="1.15"/>
          <path d="M8 6h101l6 7v60H6V11Z" stroke="#3b6793" strokeWidth=".65"/>
          <path d="M49 21H38v27h11m20-27h11v9m0 10v8H69m-15-18h10v10H54z" stroke="#79b6ff" strokeWidth="1.7"/>
          <text x="60" y="64" textAnchor="middle" fill="#b4d6f2" className="art-mono" fontSize="7" letterSpacing="1.3">PERMIT MATCHED</text>
        </g>
        <path d="M551 302h119v15H551z" fill="url(#pass-serial)" opacity=".63"/>
        {[340, 806].map((x) => <g key={x} fill="#163b69" opacity=".75"><circle cx={x} cy="135" r="2"/><circle cx={x} cy="308" r="2"/></g>)}
        <path d="M344 336h464M341 355h463M360 373h427" stroke="#e4ebec" opacity=".2" strokeWidth=".65"/>
      </g>
      <path d="M81 477h38m-19-4v8m922-4h38m-19-4v8" stroke="#55554f" strokeWidth=".7"/>
      <text x="136" y="480" className="art-mono" fontSize="9" fill="#6d6d68" letterSpacing=".9">FIGURE 01 — ALLOCATION PASS</text>
      <text x="1007" y="480" textAnchor="end" className="art-mono" fontSize="9" fill="#6d6d68" letterSpacing=".9">ILLUSTRATIVE RECORD</text>
    </svg>
  </div>;
}

export function RegisterScene({ phase, icon, mode = "flow" }: { phase: number; icon: GlyphName; mode?: "flow" | "feature" | "evidence" }) {
  return <div className={`register-scene register-scene--${mode}`} aria-hidden="true">
    <svg viewBox="0 0 600 325" fill="none" focusable="false">
      <g stroke="#454745" strokeWidth=".67"><path d="M38 246h522M44 218h510M66 189h472M88 165h427M111 142h380M136 116h324"/>{Array.from({length:25},(_,i)=><path key={i} d={`M${-100+i*33} 246 ${128+i*14.3} 107`} opacity={i%5===0?1:.52}/>)}</g>
      <path d="M55 229h78l41-33h79l34-31h120l43-36h94" stroke="#535b61" strokeWidth="1" strokeDasharray="3 5"/>
      <path className="scene-trace" pathLength="1" d="M56 228h77l41-32h79l34-31h120l43-36h94" stroke="#61adf9" strokeWidth="1.6"/>
      {[{x:112,y:223},{x:208,y:190},{x:396,y:160},{x:500,y:124}].map(({x,y},i)=><g key={x}><rect x={x} y={y} width="12" height="11" fill={phase%4===i?"#428fee":"#242a2e"} stroke={phase%4===i?"#a0cfff":"#535b61"}/><text x={x} y={y+27} className="art-mono" fontSize="8" fill="#858883">0{i+1}</text></g>)}
      {mode === "flow" ? <g transform="translate(232 78)"><path d="M9 8h122l11 12v87H0V18Z" fill="#141615" stroke="#676c65"/><path d="M13 0h122l11 12v87H4V10Z" fill={phase%2===0?"#c9c8ba":"#294f80"} stroke={phase%2===0?"#eee9d9":"#7497c1"}/><path d="M13 66h123M13 73h123m-123 7h64" stroke={phase%2===0?"#82857d":"#6f8faa"} strokeWidth=".7"/><path d="M22 20h106v33H22z" fill="none" stroke={phase%2===0?"#86897e":"#6580a3"} strokeWidth=".8"/><text x="22" y="91" className="art-mono" fontSize="7" fill={phase%2===0?"#3f4943":"#d3e6f4"}>ALLOCA / RECORD 0{phase+1}</text></g>
      : mode === "feature" ? <g transform="translate(184 65)">
        <path d="M18 12h211l14 15v128H0V30Z" fill="#10171b" stroke="#4c6175"/><path d="M23 0h208l14 14v127H5V18Z" fill="#253f5f" stroke="#6f98c4"/>
        <path d="M16 17h218v112H16zM16 112h218" stroke="#78a2c8" opacity=".5"/><text x="27" y="32" className="art-mono" fontSize="8" fill="#c1d7ed">CAPABILITY REGISTER / 0{phase+1}</text>
        {Array.from({length:6},(_,i)=><g key={i} transform={`translate(${27+i*33} 52)`}><rect width="25" height="38" fill={phase===i?"#508fcb":"#223752"} stroke={phase===i?"#b5d8f7":"#6886a2"}/><path d="M7 10h11m-11 5h8m-8 5h11" stroke={phase===i?"#d1e7ff":"#859eb4"} opacity=".8"/></g>)}
        <text x="28" y="123" className="art-mono" fontSize="7" fill="#c0d6e9">SCOPED / DELEGATED AUTHORITY</text>
      </g> : <g transform="translate(181 63)">
        <path d="M8 12h219l12 11v134H0V18Z" fill="#575648" stroke="#7a7a6e"/><path d="M16 0h213l12 11v136H6V7Z" fill="#d2cebe" stroke="#f0e8d2"/>
        <path d="M17 13h211v123H17zm0 38h211m-211 68h211M168 51v68" stroke="#929182" strokeWidth=".7"/>
        <text x="28" y="36" className="art-mono" fontSize="9" fill="#3d494a" letterSpacing=".5">YETI FLURRY / EVIDENCE RECORD</text>
        <path d="M28 70h96m-96 8h121m-121 8h68m-68 16h112" stroke="#9c9887" strokeWidth="1.2"/><text x="28" y="130" className="art-mono" fontSize="7" fill="#4b514b">RECORD 0{phase+1} / SUI TESTNET</text>
        <circle cx="196" cy="84" r="20" stroke="#3b6589" strokeDasharray="3 2"/><path d="M187 85l6 6 12-14" stroke="#315979" strokeWidth="1.4"/>
      </g>}
      <g stroke="#696e68" strokeWidth=".7"><path d="M50 42H174m251 235h123" strokeDasharray="2 5"/><path d={corner} transform="translate(52 57)"/><path d={corner} transform="translate(542 263)"/></g>
      <text x="50" y="30" className="art-mono" fontSize="9" fill="#aaa99f">STATE / 0{phase+1}</text><text x="549" y="294" textAnchor="end" className="art-mono" fontSize="9" fill="#aaa99f">SCOPED ALLOCATION</text>
    </svg>
    {mode === "flow" && <div className={`scene-inset ${phase%2===0?"scene-inset--ink":""}`}><Glyph name={icon} size={25}/></div>}
  </div>;
}

export function DropIllustration({ alt = false }: { alt?: boolean }) {
  return <svg viewBox="0 0 440 190" className="drop-illustration" fill="none" aria-hidden="true">
    <path d="M0 147h440m-440-23h440M0 166h440M45 190 146 74m64 116 10-115m75 115L258 75m142 115L302 74m-190 116L175 74" stroke="#534f4a" strokeWidth=".7" opacity=".6"/>
    <path d="m121 113 102-47 102 44-103 51-101-48Zm7 9v20l94 48 97-47v-20m-97 39v28" fill="#242624" stroke="#636961"/>
    <path d="m133 110 89-40 89 39-89 41-89-40Z" fill={alt?"#515044":"#2c5e9b"} stroke={alt?"#9e9a7e":"#6aa2d9"}/>
    <path d="m183 105 32-15 29 13-30 14-31-12Zm10 25 23-10 23 10m11-31 18 8-17 8" stroke={alt?"#d5cfb1":"#b2d8ff"} strokeWidth=".8"/>
    <path d="M81 64h58l42 15m125 60 37-20h47M24 45h4m-2-2v4m358 21h4m-2-2v4" stroke="#91968e" strokeWidth=".65" strokeDasharray="3 3"/>
    <text x="32" y="29" className="art-mono" fontSize="8" fill="#9b9c95" letterSpacing="1">ALLOCA / DROP REGISTER</text>
    <text x="389" y="161" textAnchor="end" className="art-mono" fontSize="8" fill="#9b9c95">ILLUSTRATION</text>
  </svg>;
}

export function ClosingArt() {
  return <svg viewBox="0 0 610 450" fill="none" aria-hidden="true" className="closing-art">
    <g stroke="#737670" opacity=".38" strokeWidth=".7">{Array.from({length:18},(_,i)=><path key={i} d={`M${-220+i*38} 443 ${100+i*19} 0`}/>)}{Array.from({length:11},(_,i)=><path key={i} d={`M0 ${6+i*47} ${598} ${98+i*41}`}/>)}</g>
    <path d="M56 272h89l71-65h96l78-64h155" stroke="#476184" strokeDasharray="2 4"/>
    {[{x:140,y:266},{x:308,y:201},{x:455,y:137}].map(({x,y})=><rect key={x} x={x} y={y} width="10" height="10" fill="#486e9b"/>)}
    <g transform="translate(139 131)"><path d="M4 8h297l16 14v153H0V12Z" fill="#2e312e" stroke="#161615"/><path d="M14 0h296l15 14v153H8V5Z" fill="#202322" stroke="#101211"/><path d="M19 11h293v142H19z" stroke="#5f6258" strokeWidth=".6"/><Mark x="30" y="22" width="19" height="19" color="#a9c8ed"/><text x="59" y="36" fill="#eceae0" className="art-mono" fontSize="10" letterSpacing=".4">ALLOCA / ALLOCATION RECORD</text><path d="M29 54h270M29 132h269" stroke="#51534d" strokeWidth=".7"/><text x="31" y="85" fill="#d9e7f6" className="art-display" fontSize="26">Reserve. Review. Sign.</text><text x="32" y="110" fill="#9ea9b5" className="art-mono" fontSize="8" letterSpacing=".35">THE CUSTOMER KEEPS THE LAST MOVE.</text><text x="32" y="145" fill="#a7a79f" className="art-mono" fontSize="7">FIG. 02 / CUSTOMER CHECKOUT</text></g>
  </svg>;
}
