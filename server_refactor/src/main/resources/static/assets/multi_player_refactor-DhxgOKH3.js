import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css              *//* empty css             *//* empty css                    */import{g as Y,c as Q,a as X,r as Z,b as ee,f as te,p as ne,e as O}from"./roomElements-AI-rcPGL.js";import{c as re,s as ae}from"./reveal-DUzjubF0.js";const oe="/api/rooms",f=document.getElementById("app"),i="kbd kbd-xl text-pink-200 bg-black",M="kbd text-pink-200 bg-black",S=15,j="Copy game link";let x=null,m=null,p=null,I=!1,B=!1,U=!1,d=null;const k=re();let P=!1,h=null;function se(e){return{...e,players:e.players.map(t=>({...t,gameScore:typeof t.gameScore=="number"?t.gameScore:0,totalScore:typeof t.totalScore=="number"?t.totalScore:0})),currentTurn:e.currentTurn?{...e.currentTurn,gameScore:typeof e.currentTurn.gameScore=="number"?e.currentTurn.gameScore:0,totalScore:typeof e.currentTurn.totalScore=="number"?e.currentTurn.totalScore:0}:null}}function y(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}function ie(){return localStorage.getItem("refactor-recent-room-name")}function le(e,t){localStorage.setItem("refactor-recent-room",e),localStorage.setItem("refactor-recent-room-name",t)}function ce(){return new URLSearchParams(window.location.search).get("room")}function q(){const e=localStorage.getItem("refactor-chat-user");if(e)return JSON.parse(e);const t={username:`Player${Math.floor(Math.random()*900+100)}`};return localStorage.setItem("refactor-chat-user",JSON.stringify(t)),t}function W(e){const t=e.trim().slice(0,S);if(!t)throw new Error("Username is required");const n={username:t};return localStorage.setItem("refactor-chat-user",JSON.stringify(n)),n}function v(e,t){const n=d==null?void 0:d.players.filter(o=>o.username.toLowerCase()===t.toLowerCase());if(!n||n.length<2)return t;const r=n.findIndex(o=>o.playerId===e);return r<0?t:`${t} (${r+1})`}function de(e){const t=q(),n=y(e);return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>
    <h1 class="game-title">WORDLE</h1>
    <section class="room-panel">
      <h2>Co-op</h2>
      <p class="subtitle">Create a room or enter a friend’s room name to join.</p>
      ${e?`<p class="mt-2 text-sm italic text-black/70">Recent room: <span class="font-bold">${n}</span></p>`:""}
      <div class="room-fields">
        <label>Username
          <input id="username-input" autocomplete="nickname" value="${y(t.username)}"
            placeholder="Username" maxlength="${S}" />
        </label>
        <label>Room name
          <input id="room-id-input" value="${n}" placeholder="Room name" maxlength="40" />
        </label>
        <button id="create-room-btn" class="btn bg-black text-pink-300">Create room</button>
        <button id="open-room-btn" class="btn bg-black text-pink-300">Join existing room</button>
      </div>
      <nav class="room-links">
        <a href="../multiplayer/" class="text-link">← Change mode</a>
        <a href="../multi_player_refactor/" class="text-link">Reset</a>
      </nav>
    </section>
  `}function ue(){let e="";for(let t=0;t<6;t++)for(let n=0;n<5;n++)e+=`
        <div
          id="cell-${t}-${n}"
          class="word-row bg-black text-pink-300"
        ></div>
      `;return e}function me(){return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>

    <header class="room-header">
      <h1 class="game-title">WORDLE</h1>
    </header>

    ${ee}
    <div id="gameConnection" role="status" class="bg-white text-black text-center"></div>

    <section class="coop-players">
      <h2 class="room-heading">Co-op</h2>
      <div id="playerQueue" class="player-grid" aria-label="Players" aria-live="polite"></div>
    </section>

    <div class="game-play">
      <div id="mainTainer" class="game-board">
        ${ue()}
      </div>

      <div class="game-keyboard">
        <div class="key-row">
          <kbd data-key="Q" class="${i}">Q</kbd>
          <kbd data-key="W" class="${i}">W</kbd>
          <kbd data-key="E" class="${i}">E</kbd>
          <kbd data-key="R" class="${i}">R</kbd>
          <kbd data-key="T" class="${i}">T</kbd>
          <kbd data-key="Y" class="${i}">Y</kbd>
          <kbd data-key="U" class="${i}">U</kbd>
          <kbd data-key="I" class="${i}">I</kbd>
          <kbd data-key="O" class="${i}">O</kbd>
          <kbd data-key="P" class="${i}">P</kbd>
        </div>
        <div class="key-row">
          <kbd data-key="A" class="${i}">A</kbd>
          <kbd data-key="S" class="${i}">S</kbd>
          <kbd data-key="D" class="${i}">D</kbd>
          <kbd data-key="F" class="${i}">F</kbd>
          <kbd data-key="G" class="${i}">G</kbd>
          <kbd data-key="H" class="${i}">H</kbd>
          <kbd data-key="J" class="${i}">J</kbd>
          <kbd data-key="K" class="${i}">K</kbd>
          <kbd data-key="L" class="${i}">L</kbd>
        </div>
        <div class="key-row">
          <kbd id="enter" class="${M}">Enter</kbd>
          <kbd data-key="Z" class="${i}">Z</kbd>
          <kbd data-key="X" class="${i}">X</kbd>
          <kbd data-key="C" class="${i}">C</kbd>
          <kbd data-key="V" class="${i}">V</kbd>
          <kbd data-key="B" class="${i}">B</kbd>
          <kbd data-key="N" class="${i}">N</kbd>
          <kbd data-key="M" class="${i}">M</kbd>
          <kbd id="backspace" class="${M}">&lBarr;</kbd>
        </div>
      </div>
    </div>

    <section id="gameStatusPanel" class="room-panel">
      <h2 id="gameStatusTitle">Restart game</h2>
      <div id="gameAnswer" hidden>
        <p><strong>Word:</strong> <span id="answerWord"></span></p>
        <p><strong>Definition:</strong> <span id="answerDefinition" class="italic"></span></p>
        <button id="review-scoreboard-btn" class="room-action btn bg-white text-black border border-black"
          aria-haspopup="dialog" aria-controls="gameOverModal">Review scoreboard</button>
      </div>
      <p id="restartStatus" role="status"></p>
      <button id="restart-vote-btn" class="room-action btn bg-black text-pink-300" aria-pressed="false" disabled>Vote to restart</button>
      <footer class="room-links">
        <button id="copy-room-link-btn" class="text-link">${j}</button>
        <button id="update-username-btn" class="text-link">Edit name</button>
        <button id="leave-room-btn" class="text-link">Leave room</button>
      </footer>
    </section>

    <dialog id="gameOverModal" class="modal text-black" aria-labelledby="gameOverModalTitle">
      <div class="modal-box bg-white border-4 border-pink-200">
        <h3 id="gameOverModalTitle" class="text-xl font-bold text-green-400">Game Over</h3>
        <p class="py-4">The word was: <span class="text-2xl sm:text-4xl text-pink-200 font-bold" id="gameOverWord"></span>!</p>
        <p class="text-lg font-bold text-green-400">Definition:</p>
        <p id="gameOverDefinition" class="py-1"></p>
        <div class="mt-4">
          <div class="font-bold text-black mb-2">Final Scores</div>
          <div id="modalScoreList" class="flex flex-col gap-2"></div>
        </div>
        <div class="mt-4">
          <div class="font-bold text-black mb-2">Restart Confirmations</div>
        <div id="modalResetVoteList" class="flex flex-col gap-2"></div>
        </div>
        <div class="mt-4 flex flex-col sm:flex-row gap-3">
          <label class="label cursor-pointer justify-start gap-4">
            <input id="modal-reset-vote-checkbox" type="checkbox" class="checkbox border-pink-300 [--chkbg:theme(colors.pink.300)] [--chkfg:black]" />
            <span class="label-text text-black">Vote To Restart Game</span>
          </label>
        </div>
        <div class="modal-action">
          <form method="dialog">
            <button class="btn bg-white text-black border-4 border-pink-200 hover:text-pink-200">Close</button>
          </form>
        </div>
      </div>
    </dialog>
  `}function _(e=ie()??""){f&&(x==null||x.stop(),m==null||m.stop(),x=m=null,p=null,h=null,d=null,k.reset(),f.className="room-entry",f.innerHTML=de(e),ke())}function be(){f&&(f.className="coop-room",f.innerHTML=me(),we(),xe(),he())}function fe(e){f&&(f.className="bg-transparent w-full min-h-screen sm:w-3/4 mx-auto p-4 sm:p-6",f.innerHTML=`
    <div class="bg-white/80 border border-red-600 rounded-md p-6 text-center text-black">
      <h1 class="text-xl font-bold text-red-600">Co-op</h1>
      <p class="mt-3">${y(e)}</p>
      <div class="mt-6">
        <a href="../multi_player_refactor/" class="btn bg-black text-pink-300">Back to Co-op</a>
      </div>
    </div>
  `)}function pe(e,t){var s,l;const n=d;d=e,J();const r=e.status!==(n==null?void 0:n.status)||((s=e.currentTurn)==null?void 0:s.playerId)!==((l=n==null?void 0:n.currentTurn)==null?void 0:l.playerId)||JSON.stringify(e.players)!==JSON.stringify(n==null?void 0:n.players);r&&Ie(e),k.active&&e.board.rows[0].cells[0].status==="empty"&&k.reset(),e.board.rows.forEach((a,c)=>{const b=(t==null?void 0:t.revealRowIndex)===c;a.cells.forEach((u,w)=>{var R,A;const g=document.getElementById(`cell-${c}-${w}`);if(!g||k.pending(g))return;const F=((A=(R=n==null?void 0:n.board.rows[c])==null?void 0:R.cells[w])==null?void 0:A.letter)??"";g.dataset.mark=b?"empty":u.status,g.textContent=u.letter||"",u.letter!==F&&u.letter&&(g.classList.add("animate-pulse"),window.setTimeout(()=>g.classList.remove("animate-pulse"),250))})});const o=t==null?void 0:t.revealRowIndex;if(o!=null){const{cells:a}=e.board.rows[o],c=a.map((b,u)=>document.getElementById(`cell-${o}-${u}`));k.start(c,(b,u)=>{b.dataset.mark=a[u].status,ge(a[u])})}k.active||document.querySelectorAll(".kbd[data-key]").forEach(a=>{a.dataset.mark=e.board.keyboard[a.dataset.key]??"empty"}),ve(e),(r||e.resetConfirmedPlayerIds.join()!==(n==null?void 0:n.resetConfirmedPlayerIds.join()))&&Ce(e),Te(e)}async function H(e,t){const n=await fetch(oe+e,t?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}:void 0);if(n.status===404)throw new Error("That room does not exist.");if(n.status===409)throw new Error(e===""?"That room already exists. Join it or choose a different room name.":"That room is full. Returning players can reopen it in their original browser.");if(!n.ok)throw new Error("Unable to open that room right now.");return n.json()}async function G(e,t){const n=await H(e,t);Z("coop",n.roomId,n),z(n.roomId,n,!0)}async function V(e,t){async function n(){const r=Y("coop",e);if(r){z(e,r);return}await G(`/${encodeURIComponent(e)}/join`,{username:t??q().username})}return navigator.locks?navigator.locks.request(`coop-join:${e}`,n):n()}function ke(){const e=document.querySelector("#create-room-btn"),t=document.querySelector("#open-room-btn");async function n(r){if(!(e.disabled||t.disabled)){e.disabled=t.disabled=!0;try{const o=document.querySelector("#room-id-input").value.trim();if(!o)throw new Error("Enter a room name.");const{username:s}=W(document.querySelector("#username-input").value);if(r)await G("",{roomName:o,hostUsername:s});else{const l=new URLSearchParams({roomName:o}),a=await H(`/by-name?${l}`);await V(a.roomId,s)}}catch(o){$(o instanceof Error?o.message:"Unable to open that room right now.")}finally{e.disabled=t.disabled=!1}}}e.onclick=()=>n(!0),t.onclick=()=>n(!1)}function $(e){const t=document.getElementById("toastContainer");if(!t)return;const n=document.createElement("div");n.className="alert border border-red-500 bg-white text-red-500 shadow-lg",n.textContent=e,t.appendChild(n),window.setTimeout(()=>{n.remove()},4e3)}function z(e,t,n=!1){p=t.playerId,window.history.replaceState({},"",`${location.pathname}?room=${encodeURIComponent(e)}`),be(),x=Q("/ws/chat",e,t,n,v),m=X({path:"/ws/game",roomId:e,member:t,onStatus(r){I=r,document.querySelector("#restart-vote-btn").disabled=!r,document.getElementById("gameConnection").textContent=r?"":"Connecting to room…"},onEnd(r){te("coop",e,t),history.replaceState({},"",location.pathname),_(),r==="expired"&&$("Your saved seat is no longer available. Try joining the room again.")},onMessage(r){var b;if(r.type==="error"){$(r.message);return}const o=se(r.snapshot);d||le(e,o.roomName);const s=o.players.find(u=>u.playerId===t.playerId),l=(b=d==null?void 0:d.players.find(u=>u.playerId===t.playerId))==null?void 0:b.username;s&&s.username!==l&&W(s.username);const a=d==null?void 0:d.currentTurn,c=ye(d,o);if(pe(o,{revealRowIndex:c}),r.type==="invalidGuess"&&Ee(o),r.pointsAwarded>0&&r.scoringUsername){const u=a?v(a.playerId,r.scoringUsername):r.scoringUsername;Re(u,r.pointsAwarded)}}})}function ye(e,t){if(!e)return null;for(let n=0;n<t.board.rows.length;n++){const r=e.board.rows[n],o=t.board.rows[n],s=r.cells.every(c=>c.status==="empty"),l=o.cells.some(c=>c.status!=="empty"),a=o.cells.every((c,b)=>c.letter===r.cells[b].letter);if(s&&l&&a)return n}return null}function ge(e){const t=T(e.letter);!t||e.status==="empty"||(t.dataset.mark=ae(t.dataset.mark,e.status))}function ve(e){if(document.querySelectorAll(".current-cell-spinner").forEach(a=>{a.classList.remove("current-cell-spinner")}),document.querySelectorAll(".current-cell-trace").forEach(a=>{a.remove()}),E(e.status))return;const t=e.board.activeRowIndex,n=e.board.rows[t];if(!n)return;const r=n.cells.findIndex(a=>!a.letter),o=r>=0?r:n.cells.length-1,s=document.getElementById(`cell-${t}-${o}`);if(!s)return;s.classList.add("current-cell-spinner");const l=document.createElement("span");l.className="current-cell-trace",l.setAttribute("aria-hidden","true"),l.innerHTML=`
    <svg viewBox="0 0 72 72" preserveAspectRatio="none">
      <rect x="3" y="3" width="66" height="66"></rect>
    </svg>
  `,s.appendChild(l)}function we(){B||(document.addEventListener("mousedown",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&C()&&t.classList.add("bg-pink-200")}),document.addEventListener("mouseup",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&t.classList.remove("bg-pink-200")}),document.addEventListener("keydown",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!C())return;const n=L(e.key);n&&((r=T(n))==null||r.classList.add("bg-pink-200"))}),document.addEventListener("keyup",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!C())return;const n=L(e.key);n&&((r=T(n))==null||r.classList.remove("bg-pink-200"))}),B=!0)}function xe(){U||(document.addEventListener("keydown",e=>{const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]"))return;const n=L(e.key);if(!n)return;const r=t==null?void 0:t.closest("button, a");r&&n==="ENTER"||(r==null||r.blur(),N(n))}),document.addEventListener("click",e=>{var r;const t=e.target;if(!(t!=null&&t.classList.contains("kbd")))return;const n=((r=t.dataset.key)==null?void 0:r.toUpperCase())??(t.id==="enter"?"ENTER":t.id==="backspace"?"BACKSPACE":null);n&&N(n)}),U=!0)}function N(e){if(!I||!C())return;const t=e==="ENTER"?{type:"submit"}:e==="BACKSPACE"?{type:"backspace"}:{type:"append",letter:e};J(),m==null||m.send(t)}function L(e){const t=e.toUpperCase();return t==="BACKSPACE"?"BACKSPACE":t==="ENTER"?"ENTER":t.length===1&&t>="A"&&t<="Z"?t:null}function T(e){return Array.from(document.querySelectorAll(".kbd")).find(t=>{var r;const n=(r=t.dataset.key)==null?void 0:r.toUpperCase();return n?n===e:t.id.toUpperCase()===e})}function J(){document.querySelectorAll(".kbd").forEach(e=>{e.classList.remove("bg-pink-200")})}function he(){P||(document.addEventListener("click",async e=>{var r,o;const t=e.target;if(!t)return;if(t.id==="copy-room-link-btn"){if(!d)return;const s=`${window.location.origin}/multi_player_refactor/?room=${d.roomId}`;try{await navigator.clipboard.writeText(s),t.textContent="Copied",window.setTimeout(()=>{t.textContent=j},1200)}catch{window.prompt("Copy this game link",s)}return}if(t.id==="review-scoreboard-btn"){document.querySelector("#gameOverModal").showModal();return}if(t.id==="leave-room-btn"){m==null||m.leave();return}if(!d||!m||!I)return;let n;if(t.id==="take-turn-btn")n={type:"takeTurn"};else if(t.id==="update-username-btn"){const s=(r=d.players.find(a=>a.playerId===p))==null?void 0:r.username,l=(o=window.prompt("Update your username",s))==null?void 0:o.trim().slice(0,S);if(!l)return;n={type:"renameUser",username:l}}else if(t.id==="restart-vote-btn")n={type:"resetVote",confirmed:t.getAttribute("aria-pressed")!=="true"};else if(t.id==="modal-reset-vote-checkbox")n={type:"resetVote",confirmed:t.checked};else return;m.send(n)}),P=!0)}function Ee(e){const t=e.board.activeRowIndex;for(let n=0;n<e.wordLength;n++){const r=document.getElementById(`cell-${t}-${n}`);r==null||r.classList.add("animate-wiggle"),window.setTimeout(()=>r==null?void 0:r.classList.remove("animate-wiggle"),1e3)}}function Ce(e){const t=e.players.filter(a=>a.connected),n=t.filter(a=>e.resetConfirmedPlayerIds.includes(a.playerId)),r=n.some(a=>a.playerId===p);document.getElementById("gameStatusTitle").textContent=e.status==="COMPLETED"?"Solved!":e.status==="FAILED"?"Out of guesses":"Restart game";const o=`${n.length} of ${t.length} votes`,s=n.map(a=>v(a.playerId,a.username)).join(", ");document.getElementById("restartStatus").textContent=t.length===1?"Only you are online.":s?`${o} · ${s}`:o;const l=document.getElementById("restart-vote-btn");l.setAttribute("aria-pressed",String(r)),l.textContent=r?"Cancel vote":t.length===1?"Start new puzzle":"Vote to restart"}function E(e){return e==="COMPLETED"||e==="FAILED"}function C(){var e;return d?I&&!E(d.status)&&((e=d.currentTurn)==null?void 0:e.playerId)===p:!1}function Ie(e){const t=document.getElementById("playerQueue"),n=[...e.players].sort((a,c)=>a.turnOrder-c.turnOrder),r=E(e.status)?null:e.currentTurn,o=n.filter(a=>a.connected),s=r&&(o.find(a=>a.turnOrder>r.turnOrder)??o[0]),l=n.map(a=>{const c=a.playerId===p,b=a.connected&&a.playerId===(r==null?void 0:r.playerId),u=a.connected?b?c?"Your turn":"Playing":a===s?"Up next":r?"Waiting":"":"Away",w=ne({...a,username:v(a.playerId,a.username)},c,u,b);return w.append(O("span","player-score",`${a.gameScore} game · ${a.totalScore} total`)),w});if(t.replaceChildren(...l),r&&!r.connected){const a=O("button","btn bg-black text-pink-300","Take over this turn");a.id="take-turn-btn",t.append(a)}}function $e(e){const n=[...e.players].sort((o,s)=>s.gameScore-o.gameScore||s.totalScore-o.totalScore||o.turnOrder-s.turnOrder).map((o,s)=>`
    <div class="flex items-center justify-between rounded-md border ${s===0?"border-pink-300 bg-white":"border-black bg-white/70"}">
      <div class="flex items-center gap-3 p-3">
        <span class="text-sm font-bold p-2 ${s===0?"text-pink-300":"text-black"}">#${s+1}</span>
        <span class="font-bold text-black">${y(v(o.playerId,o.username))}</span>
      </div>
      <div class="p-2 text-right">
        <div class="text-sm font-bold text-black">${o.gameScore} game pts</div>
        <div class="text-xs text-black/70">${o.totalScore} total pts</div>
      </div>
    </div>
  `).join(""),r=document.getElementById("modalScoreList");r&&(r.innerHTML=n)}function Le(e){const t=e.players.map(r=>`
      <label class="label cursor-default justify-start gap-4">
        <input type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${e.resetConfirmedPlayerIds.includes(r.playerId)?"checked":""} disabled />
        <span class="label-text text-black">${y(v(r.playerId,r.username))}</span>
      </label>
    `).join(""),n=document.getElementById("modalResetVoteList");n&&(n.innerHTML=t)}function Te(e){const t=document.getElementById("gameOverModal");if(!t)return;const n=document.getElementById("gameOverModalTitle"),r=document.getElementById("gameOverWord"),o=document.getElementById("gameOverDefinition"),s=document.getElementById("modal-reset-vote-checkbox");n&&(n.textContent=e.status==="COMPLETED"?"You got it!":e.status==="FAILED"?"Nice try!":"Restart Game"),r&&(r.textContent=e.revealedWord??e.status),o&&(o.innerHTML=e.wordDefinition.length?e.wordDefinition.map(c=>`<span class="italic">${y(K(c))}</span>`).join(" "):"Definition unavailable"),s&&p&&(s.checked=e.resetConfirmedPlayerIds.includes(p)),Le(e),$e(e);const l=document.getElementById("gameAnswer"),a=`${e.roomId}:${e.status}:${e.revealedWord??""}`;E(e.status)&&a!==h&&(k.finished.then(()=>{if(!t.isConnected||h!==a)return;document.getElementById("answerWord").textContent=e.revealedWord??"Unknown";const c=e.wordDefinition.map(K).join(`
`);document.getElementById("answerDefinition").textContent=!c||c==="Definition unavailable."?"Unavailable.":c,l.hidden=!1,e.status==="COMPLETED"&&Se(),t.open||t.showModal()}),h=a),E(e.status)||(h=null,l.hidden=!0,t.open&&t.close())}function Se(){if(typeof confetti!="function")return;const e=15*1e3,t=Date.now()+e,n={startVelocity:30,spread:360,ticks:60,zIndex:0},r=window.setInterval(()=>{const o=t-Date.now();if(o<=0){window.clearInterval(r);return}const s=50*(o/e);confetti({...n,particleCount:s,origin:{x:D(.1,.3),y:Math.random()-.2}}),confetti({...n,particleCount:s,origin:{x:D(.7,.9),y:Math.random()-.2}})},250)}function D(e,t){return Math.random()*(t-e)+e}function Re(e,t){const n=document.getElementById("toastContainer");if(!n)return;const r=document.createElement("div");r.className="alert border-2 border-pink-300 bg-white text-black shadow-lg",r.innerHTML=`
    <div class="flex items-center">
      <span class="font-bold">${y(e)}&nbsp;</span>
      <span class="text-xl font-extrabold">+</span>
      <span class="text-xl font-extrabold text-green-300">${t}</span>
      <span class="font-bold">&nbsp;points!</span>
    </div>
  `,n.appendChild(r),window.setTimeout(()=>{r.remove()},2600)}function K(e){const t=e.trim();if(!t)return t;const n=t.endsWith(".")?t:`${t}.`;return`${n.charAt(0).toUpperCase()}${n.slice(1)}`}async function Ae(){const e=ce();if(!e){_();return}try{await V(e)}catch(t){fe(t instanceof Error?t.message:"Unable to open that room right now.")}}Ae();
