import { Heart, Sparkle } from "lucide-react";

function Eye({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="blink">
        <ellipse rx="9" ry="12" fill="#422719" />
        <circle cx="-2" cy="-4" r="3" fill="white" stroke="none" />
      </g>
    </g>
  );
}

export default function PetIllustration() {
  return (
    <svg viewBox="0 0 620 480" role="img" aria-label="A golden puppy wearing a neckerchief snuggles with a ginger kitten" className="pet-art">
      <defs>
        <linearGradient id="fur" x2=".2" y2="1">
          <stop stopColor="#ffdb98" /><stop offset="1" stopColor="#efad5e" />
        </linearGradient>
        <linearGradient id="ear" x2=".3" y2="1">
          <stop stopColor="#db8f49" /><stop offset="1" stopColor="#bb6535" />
        </linearGradient>
        <g id="daisy" fill="#fff9e8">
          {[0,60,120,180,240,300].map(a => <ellipse key={a} cy="-10" rx="6" ry="9" transform={`rotate(${a})`} />)}
          <circle r="6" fill="#edac49" />
        </g>
      </defs>
      <path fill="#f1d9b5" d="M75 361C-3 225 106 89 212 92C306 94 323 6 450 54C578 102 514 182 571 258C639 348 532 449 418 433L167 436Q94 421 75 361"/>
      <ellipse cx="310" cy="433" rx="260" ry="17" fill="#ddbc91"/>
      <g stroke="#5b3727" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {/* Puppy */}
        <path className="wag" fill="url(#fur)" d="M172 358Q83 372 65 287C55 244 27 269 29 321Q32 412 139 412Z"/>
        <path fill="url(#fur)" d="M146 240C121 276 79 351 94 398Q99 438 156 429L326 427Q382 397 323 256Z"/>
        <path fill="#ffedd0" stroke="none" d="M191 278Q153 380 208 424H284Q326 374 288 275Z"/>
        <path fill="url(#fur)" d="M160 341L154 388Q126 392 130 415Q131 439 195 433Q216 431 211 410L205 370M276 370L271 403Q262 434 301 434Q355 439 354 413Q354 391 326 388L321 340"/>
        <path fill="none" d="M150 429Q147 418 155 411M172 432Q169 420 177 414M334 430Q337 418 329 411M312 433Q315 420 307 414"/>
        <path fill="#b65737" d="M145 229L140 280Q196 334 242 350Q305 320 335 275L331 229Z"/>
        <path fill="none" stroke="#ffcc96" strokeWidth="3" strokeDasharray="6 8" d="M156 276Q196 313 241 337Q294 311 321 274"/>
        <Heart x="226" y="287" size="30" stroke="none" fill="#ffe6b8"/>
        <path fill="url(#fur)" d="M108 191Q103 90 196 70Q184 60 178 61Q205 43 233 61Q238 45 255 43L251 64Q362 65 363 180C397 269 301 288 236 288C144 289 74 252 108 191Z"/>
        <path fill="url(#ear)" d="M160 98C125 73 85 107 64 164C40 232 86 255 118 217Q142 186 149 131M307 93C342 70 389 116 404 162C428 233 375 245 351 214Q334 191 322 132"/>
        <path stroke="#eeae68" fill="none" d="M85 161Q98 124 124 115M359 123Q375 140 380 161"/>
        <path fill="#fff1d5" stroke="none" d="M147 231C146 199 201 209 211 167Q235 101 258 166C266 206 322 192 325 230C329 292 149 299 147 231"/>
        <path fill="none" d="M162 137Q172 128 184 133M282 132Q295 127 305 137"/>
        <Eye x={176} y={173}/><Eye x={290} y={173}/>
        <g fill="#eb8e62" stroke="none"><ellipse cx="155" cy="202" rx="18" ry="9"/><ellipse cx="312" cy="202" rx="18" ry="9"/></g>
        <path fill="#f18f81" d="M211 225Q211 266 235 265Q260 265 259 225Z"/>
        <path fill="none" strokeWidth="3" d="M235 230V246"/>
        <path fill="#fff1d5" d="M194 216Q208 242 235 220Q260 242 277 216M235 218V201"/>
        <path fill="#452a22" d="M213 193C213 182 258 182 258 193Q255 207 235 208Q216 205 213 193Z"/>
        <path d="M222 192L231 191" stroke="#987362" strokeWidth="3"/>
        {/* Kitten */}
        <path fill="url(#ear)" d="M488 400Q565 401 546 337C527 289 566 282 581 327Q610 428 494 432Z"/>
        <path fill="#fff5dc" d="M367 326Q303 432 384 433H493Q553 434 493 319Z"/>
        <path fill="#cf793e" stroke="none" d="M460 345Q487 372 485 421Q538 417 490 333Z"/>
        <path fill="#fff6e2" d="M330 266L329 173Q330 151 355 168L397 200Q431 191 463 200L513 166Q532 154 530 183L526 263C557 342 480 360 428 359C359 359 304 326 330 266Z"/>
        <path fill="#e39350" stroke="none" d="M332 250L331 173Q333 157 351 168L396 202Q430 194 463 202L514 168Q531 160 528 181L524 260Q498 302 451 265L430 239Q370 303 332 250"/>
        <path fill="#ec9b84" strokeWidth="3" d="M347 213L346 184L373 205M486 205L514 184L512 214"/>
        <path fill="#b46032" stroke="none" d="M405 203L417 201Q417 241 405 203M425 200H438Q433 252 425 200M447 202L459 204Q445 241 447 202"/>
        <path fill="none" d="M368 269Q380 252 393 269M463 269Q477 252 489 269M428 292Q415 307 405 293M428 292Q441 307 451 293"/>
        <path fill="#c6705d" strokeWidth="3" d="M420 284Q428 280 436 284L428 292Z"/>
        <g fill="#f6b79c" stroke="none"><ellipse cx="375" cy="290" rx="15" ry="7"/><ellipse cx="480" cy="290" rx="15" ry="7"/></g>
        <path fill="none" strokeWidth="3" d="M353 289L306 281M353 301L309 313M502 289L550 281M502 301L546 313"/>
        <path fill="#fff6e2" d="M375 393Q349 403 361 424Q371 439 412 433L411 389M450 389L449 433Q496 439 502 418Q506 402 485 397"/>
        <path strokeWidth="3" d="M377 431V421M390 433V423M471 433V423M484 431V421"/>
      </g>
      <Heart className="bob" x="406" y="79" size="53" fill="#c9744d" stroke="#8d4e32" strokeWidth="1.4"/>
      <Sparkle className="twinkle" x="26" y="91" size="39" fill="#d49346" stroke="none"/>
      <Sparkle className="twinkle" x="536" y="122" size="42" fill="#bc8040" stroke="none"/>
      <Sparkle x="99" y="49" size="21" fill="#d9a360" stroke="none"/>
      <use href="#daisy" transform="translate(86 422) rotate(16) scale(1.2)"/>
      <use href="#daisy" transform="translate(53 431) scale(.72)"/>
      <use href="#daisy" transform="translate(551 418) rotate(26)"/>
    </svg>
  );
}
