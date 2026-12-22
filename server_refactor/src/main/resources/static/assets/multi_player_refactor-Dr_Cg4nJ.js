import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css              *//* empty css             *//* empty css                    */import{g as F,c as Y,a as Q,r as X,b as Z,f as ee,p as te,e as A}from"./roomElements-Bhebp_5h.js";import{s as ne}from"./marks-Cne0XVOE.js";const re="/api/rooms",p=document.getElementById("app"),l="kbd kbd-xl text-pink-200 bg-black",O="kbd text-pink-200 bg-black",T=15,K="Copy game link";let v=null,u=null,k=null,C=!1,M=!1,B=!1,c=null,E=Promise.resolve(),P=!1,w=null;function ae(e){return{...e,players:e.players.map(t=>({...t,gameScore:typeof t.gameScore=="number"?t.gameScore:0,totalScore:typeof t.totalScore=="number"?t.totalScore:0})),currentTurn:e.currentTurn?{...e.currentTurn,gameScore:typeof e.currentTurn.gameScore=="number"?e.currentTurn.gameScore:0,totalScore:typeof e.currentTurn.totalScore=="number"?e.currentTurn.totalScore:0}:null}}function y(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}function oe(){return localStorage.getItem("refactor-recent-room-name")}function se(e,t){localStorage.setItem("refactor-recent-room",e),localStorage.setItem("refactor-recent-room-name",t)}function ie(){return new URLSearchParams(window.location.search).get("room")}function j(){const e=localStorage.getItem("refactor-chat-user");if(e)return JSON.parse(e);const t={username:`Player${Math.floor(Math.random()*900+100)}`};return localStorage.setItem("refactor-chat-user",JSON.stringify(t)),t}function q(e){const t=e.trim().slice(0,T);if(!t)throw new Error("Username is required");const n={username:t};return localStorage.setItem("refactor-chat-user",JSON.stringify(n)),n}function g(e,t){const n=c==null?void 0:c.players.filter(o=>o.username.toLowerCase()===t.toLowerCase());if(!n||n.length<2)return t;const r=n.findIndex(o=>o.playerId===e);return r<0?t:`${t} (${r+1})`}function le(e){const t=j(),n=y(e);return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>
    <h1 class="game-title">WORDLE</h1>
    <section class="room-panel">
      <h2>Co-op</h2>
      <p class="subtitle">Create a room or enter a friend’s room name to join.</p>
      ${e?`<p class="mt-2 text-sm italic text-black/70">Recent room: <span class="font-bold">${n}</span></p>`:""}
      <div class="room-fields">
        <label>Username
          <input id="username-input" autocomplete="nickname" value="${y(t.username)}"
            placeholder="Username" maxlength="${T}" />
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
  `}function ce(){let e="";for(let t=0;t<6;t++)for(let n=0;n<5;n++)e+=`
        <div
          id="cell-${t}-${n}"
          class="word-row bg-black text-pink-300"
        ></div>
      `;return e}function de(){return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>

    <header class="room-header">
      <h1 class="game-title">WORDLE</h1>
    </header>

    ${Z}
    <div id="gameConnection" role="status" class="bg-white text-black text-center"></div>

    <section class="coop-players">
      <h2 class="room-heading">Co-op</h2>
      <div id="playerQueue" class="player-grid" aria-label="Players" aria-live="polite"></div>
    </section>

    <div class="game-play">
      <div id="mainTainer" class="game-board">
        ${ce()}
      </div>

      <div class="game-keyboard">
        <div class="key-row">
          <kbd data-key="Q" class="${l}">Q</kbd>
          <kbd data-key="W" class="${l}">W</kbd>
          <kbd data-key="E" class="${l}">E</kbd>
          <kbd data-key="R" class="${l}">R</kbd>
          <kbd data-key="T" class="${l}">T</kbd>
          <kbd data-key="Y" class="${l}">Y</kbd>
          <kbd data-key="U" class="${l}">U</kbd>
          <kbd data-key="I" class="${l}">I</kbd>
          <kbd data-key="O" class="${l}">O</kbd>
          <kbd data-key="P" class="${l}">P</kbd>
        </div>
        <div class="key-row">
          <kbd data-key="A" class="${l}">A</kbd>
          <kbd data-key="S" class="${l}">S</kbd>
          <kbd data-key="D" class="${l}">D</kbd>
          <kbd data-key="F" class="${l}">F</kbd>
          <kbd data-key="G" class="${l}">G</kbd>
          <kbd data-key="H" class="${l}">H</kbd>
          <kbd data-key="J" class="${l}">J</kbd>
          <kbd data-key="K" class="${l}">K</kbd>
          <kbd data-key="L" class="${l}">L</kbd>
        </div>
        <div class="key-row">
          <kbd id="enter" class="${O}">Enter</kbd>
          <kbd data-key="Z" class="${l}">Z</kbd>
          <kbd data-key="X" class="${l}">X</kbd>
          <kbd data-key="C" class="${l}">C</kbd>
          <kbd data-key="V" class="${l}">V</kbd>
          <kbd data-key="B" class="${l}">B</kbd>
          <kbd data-key="N" class="${l}">N</kbd>
          <kbd data-key="M" class="${l}">M</kbd>
          <kbd id="backspace" class="${O}">&lBarr;</kbd>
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
        <button id="copy-room-link-btn" class="text-link">${K}</button>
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
  `}function W(e=oe()??""){p&&(v==null||v.stop(),u==null||u.stop(),v=u=null,k=null,w=null,c=null,p.className="room-entry",p.innerHTML=le(e),fe())}function ue(){p&&(p.className="coop-room",p.innerHTML=de(),we(),xe(),he())}function me(e){p&&(p.className="bg-transparent w-full min-h-screen sm:w-3/4 mx-auto p-4 sm:p-6",p.innerHTML=`
    <div class="bg-white/80 border border-red-600 rounded-md p-6 text-center text-black">
      <h1 class="text-xl font-bold text-red-600">Co-op</h1>
      <p class="mt-3">${y(e)}</p>
      <div class="mt-6">
        <a href="../multi_player_refactor/" class="btn bg-black text-pink-300">Back to Co-op</a>
      </div>
    </div>
  `)}function be(e,t){var o,s;const n=c;c=e,z();const r=e.status!==(n==null?void 0:n.status)||((o=e.currentTurn)==null?void 0:o.playerId)!==((s=n==null?void 0:n.currentTurn)==null?void 0:s.playerId)||JSON.stringify(e.players)!==JSON.stringify(n==null?void 0:n.players);r&&Ie(e),e.board.rows.forEach((i,a)=>{const d=(t==null?void 0:t.revealRowIndex)===a;i.cells.forEach((m,b)=>{var R,S;const f=document.getElementById(`cell-${a}-${b}`);if(!f)return;const J=((S=(R=n==null?void 0:n.board.rows[a])==null?void 0:R.cells[b])==null?void 0:S.letter)??"";f.classList.remove("box"),f.dataset.mark=d?"empty":m.status,f.textContent=m.letter||"",m.letter!==J&&m.letter&&(f.classList.add("animate-pulse"),window.setTimeout(()=>f.classList.remove("animate-pulse"),250))})}),(t==null?void 0:t.revealRowIndex)==null&&document.querySelectorAll(".kbd[data-key]").forEach(i=>{i.dataset.mark=e.board.keyboard[i.dataset.key]??"empty"}),(t==null?void 0:t.revealRowIndex)!=null&&(E=E.then(()=>ke(e,t.revealRowIndex))),ve(e),(r||e.resetConfirmedPlayerIds.join()!==(n==null?void 0:n.resetConfirmedPlayerIds.join()))&&Ce(e),Te(e)}async function H(e,t){const n=await fetch(re+e,t?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}:void 0);if(n.status===404)throw new Error("That room does not exist.");if(n.status===409)throw new Error(e===""?"That room already exists. Join it or choose a different room name.":"That room is full. Returning players can reopen it in their original browser.");if(!n.ok)throw new Error("Unable to open that room right now.");return n.json()}async function _(e,t){const n=await H(e,t);X("coop",n.roomId,n),V(n.roomId,n,!0)}async function G(e,t){async function n(){const r=F("coop",e);if(r){V(e,r);return}await _(`/${encodeURIComponent(e)}/join`,{username:t??j().username})}return navigator.locks?navigator.locks.request(`coop-join:${e}`,n):n()}function fe(){const e=document.querySelector("#create-room-btn"),t=document.querySelector("#open-room-btn");async function n(r){if(!(e.disabled||t.disabled)){e.disabled=t.disabled=!0;try{const o=document.querySelector("#room-id-input").value.trim();if(!o)throw new Error("Enter a room name.");const{username:s}=q(document.querySelector("#username-input").value);if(r)await _("",{roomName:o,hostUsername:s});else{const i=new URLSearchParams({roomName:o}),a=await H(`/by-name?${i}`);await G(a.roomId,s)}}catch(o){I(o instanceof Error?o.message:"Unable to open that room right now.")}finally{e.disabled=t.disabled=!1}}}e.onclick=()=>n(!0),t.onclick=()=>n(!1)}function I(e){const t=document.getElementById("toastContainer");if(!t)return;const n=document.createElement("div");n.className="alert border border-red-500 bg-white text-red-500 shadow-lg",n.textContent=e,t.appendChild(n),window.setTimeout(()=>{n.remove()},4e3)}function V(e,t,n=!1){k=t.playerId,window.history.replaceState({},"",`${location.pathname}?room=${encodeURIComponent(e)}`),ue(),v=Y("/ws/chat",e,t,n,g),u=Q({path:"/ws/game",roomId:e,member:t,onStatus(r){C=r,document.querySelector("#restart-vote-btn").disabled=!r,document.getElementById("gameConnection").textContent=r?"":"Connecting to room…"},onEnd(r){ee("coop",e,t),history.replaceState({},"",location.pathname),W(),r==="expired"&&I("Your saved seat is no longer available. Try joining the room again.")},onMessage(r){var m;if(r.type==="error"){I(r.message);return}const o=ae(r.snapshot);c||se(e,o.roomName);const s=o.players.find(b=>b.playerId===t.playerId),i=(m=c==null?void 0:c.players.find(b=>b.playerId===t.playerId))==null?void 0:m.username;s&&s.username!==i&&q(s.username);const a=c==null?void 0:c.currentTurn,d=pe(c,o);if(be(o,{revealRowIndex:d}),r.type==="invalidGuess"&&Ee(o),r.pointsAwarded>0&&r.scoringUsername){const b=a?g(a.playerId,r.scoringUsername):r.scoringUsername;Se(b,r.pointsAwarded)}}})}function pe(e,t){if(!e)return null;for(let n=0;n<t.board.rows.length;n++){const r=e.board.rows[n],o=t.board.rows[n],s=r.cells.every(d=>d.status==="empty"),i=o.cells.some(d=>d.status!=="empty"),a=o.cells.every((d,m)=>d.letter===r.cells[m].letter);if(s&&i&&a)return n}return null}async function ke(e,t){var r,o;const n=e.board.rows[t];for(let s=0;s<n.cells.length;s++){const i=n.cells[s],a=document.getElementById(`cell-${t}-${s}`);if(a){if(a.classList.add("box"),await ge(500),((o=(r=c==null?void 0:c.board.rows[t])==null?void 0:r.cells[s])==null?void 0:o.status)!==i.status)return;a.dataset.mark=i.status,a.classList.remove("box"),ye(i)}}}function ye(e){const t=L(e.letter);!t||e.status==="empty"||(t.dataset.mark=ne(t.dataset.mark,e.status))}function ge(e){return new Promise(t=>{window.setTimeout(t,e)})}function ve(e){if(document.querySelectorAll(".current-cell-spinner").forEach(a=>{a.classList.remove("current-cell-spinner")}),document.querySelectorAll(".current-cell-trace").forEach(a=>{a.remove()}),x(e.status))return;const t=e.board.activeRowIndex,n=e.board.rows[t];if(!n)return;const r=n.cells.findIndex(a=>!a.letter),o=r>=0?r:n.cells.length-1,s=document.getElementById(`cell-${t}-${o}`);if(!s)return;s.classList.add("current-cell-spinner");const i=document.createElement("span");i.className="current-cell-trace",i.setAttribute("aria-hidden","true"),i.innerHTML=`
    <svg viewBox="0 0 72 72" preserveAspectRatio="none">
      <rect x="3" y="3" width="66" height="66"></rect>
    </svg>
  `,s.appendChild(i)}function we(){M||(document.addEventListener("mousedown",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&h()&&t.classList.add("bg-pink-200")}),document.addEventListener("mouseup",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&t.classList.remove("bg-pink-200")}),document.addEventListener("keydown",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!h())return;const n=$(e.key);n&&((r=L(n))==null||r.classList.add("bg-pink-200"))}),document.addEventListener("keyup",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!h())return;const n=$(e.key);n&&((r=L(n))==null||r.classList.remove("bg-pink-200"))}),M=!0)}function xe(){B||(document.addEventListener("keydown",e=>{const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]"))return;const n=$(e.key);if(!n)return;const r=t==null?void 0:t.closest("button, a");r&&n==="ENTER"||(r==null||r.blur(),U(n))}),document.addEventListener("click",e=>{var r;const t=e.target;if(!(t!=null&&t.classList.contains("kbd")))return;const n=((r=t.dataset.key)==null?void 0:r.toUpperCase())??(t.id==="enter"?"ENTER":t.id==="backspace"?"BACKSPACE":null);n&&U(n)}),B=!0)}function U(e){if(!C||!h())return;const t=e==="ENTER"?{type:"submit"}:e==="BACKSPACE"?{type:"backspace"}:{type:"append",letter:e};z(),u==null||u.send(t)}function $(e){const t=e.toUpperCase();return t==="BACKSPACE"?"BACKSPACE":t==="ENTER"?"ENTER":t.length===1&&t>="A"&&t<="Z"?t:null}function L(e){return Array.from(document.querySelectorAll(".kbd")).find(t=>{var r;const n=(r=t.dataset.key)==null?void 0:r.toUpperCase();return n?n===e:t.id.toUpperCase()===e})}function z(){document.querySelectorAll(".kbd").forEach(e=>{e.classList.remove("bg-pink-200")})}function he(){P||(document.addEventListener("click",async e=>{var r,o;const t=e.target;if(!t)return;if(t.id==="copy-room-link-btn"){if(!c)return;const s=`${window.location.origin}/multi_player_refactor/?room=${c.roomId}`;try{await navigator.clipboard.writeText(s),t.textContent="Copied",window.setTimeout(()=>{t.textContent=K},1200)}catch{window.prompt("Copy this game link",s)}return}if(t.id==="review-scoreboard-btn"){document.querySelector("#gameOverModal").showModal();return}if(t.id==="leave-room-btn"){u==null||u.leave();return}if(!c||!u||!C)return;let n;if(t.id==="take-turn-btn")n={type:"takeTurn"};else if(t.id==="update-username-btn"){const s=(r=c.players.find(a=>a.playerId===k))==null?void 0:r.username,i=(o=window.prompt("Update your username",s))==null?void 0:o.trim().slice(0,T);if(!i)return;n={type:"renameUser",username:i}}else if(t.id==="restart-vote-btn")n={type:"resetVote",confirmed:t.getAttribute("aria-pressed")!=="true"};else if(t.id==="modal-reset-vote-checkbox")n={type:"resetVote",confirmed:t.checked};else return;u.send(n)}),P=!0)}function Ee(e){const t=e.board.activeRowIndex;for(let n=0;n<e.wordLength;n++){const r=document.getElementById(`cell-${t}-${n}`);r==null||r.classList.add("animate-wiggle"),window.setTimeout(()=>r==null?void 0:r.classList.remove("animate-wiggle"),1e3)}}function Ce(e){const t=e.players.filter(a=>a.connected),n=t.filter(a=>e.resetConfirmedPlayerIds.includes(a.playerId)),r=n.some(a=>a.playerId===k);document.getElementById("gameStatusTitle").textContent=e.status==="COMPLETED"?"Solved!":e.status==="FAILED"?"Out of guesses":"Restart game";const o=`${n.length} of ${t.length} votes`,s=n.map(a=>g(a.playerId,a.username)).join(", ");document.getElementById("restartStatus").textContent=t.length===1?"Only you are online.":s?`${o} · ${s}`:o;const i=document.getElementById("restart-vote-btn");i.setAttribute("aria-pressed",String(r)),i.textContent=r?"Cancel vote":t.length===1?"Start new puzzle":"Vote to restart"}function x(e){return e==="COMPLETED"||e==="FAILED"}function h(){var e;return c?C&&!x(c.status)&&((e=c.currentTurn)==null?void 0:e.playerId)===k:!1}function Ie(e){const t=document.getElementById("playerQueue"),n=[...e.players].sort((a,d)=>a.turnOrder-d.turnOrder),r=x(e.status)?null:e.currentTurn,o=n.filter(a=>a.connected),s=r&&(o.find(a=>a.turnOrder>r.turnOrder)??o[0]),i=n.map(a=>{const d=a.playerId===k,m=a.connected&&a.playerId===(r==null?void 0:r.playerId),b=a.connected?m?d?"Your turn":"Playing":a===s?"Up next":r?"Waiting":"":"Away",f=te({...a,username:g(a.playerId,a.username)},d,b,m);return f.append(A("span","player-score",`${a.gameScore} game · ${a.totalScore} total`)),f});if(t.replaceChildren(...i),r&&!r.connected){const a=A("button","btn bg-black text-pink-300","Take over this turn");a.id="take-turn-btn",t.append(a)}}function $e(e){const n=[...e.players].sort((o,s)=>s.gameScore-o.gameScore||s.totalScore-o.totalScore||o.turnOrder-s.turnOrder).map((o,s)=>`
    <div class="flex items-center justify-between rounded-md border ${s===0?"border-pink-300 bg-white":"border-black bg-white/70"}">
      <div class="flex items-center gap-3 p-3">
        <span class="text-sm font-bold p-2 ${s===0?"text-pink-300":"text-black"}">#${s+1}</span>
        <span class="font-bold text-black">${y(g(o.playerId,o.username))}</span>
      </div>
      <div class="p-2 text-right">
        <div class="text-sm font-bold text-black">${o.gameScore} game pts</div>
        <div class="text-xs text-black/70">${o.totalScore} total pts</div>
      </div>
    </div>
  `).join(""),r=document.getElementById("modalScoreList");r&&(r.innerHTML=n)}function Le(e){const t=e.players.map(r=>`
      <label class="label cursor-default justify-start gap-4">
        <input type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${e.resetConfirmedPlayerIds.includes(r.playerId)?"checked":""} disabled />
        <span class="label-text text-black">${y(g(r.playerId,r.username))}</span>
      </label>
    `).join(""),n=document.getElementById("modalResetVoteList");n&&(n.innerHTML=t)}function Te(e){const t=document.getElementById("gameOverModal");if(!t)return;const n=document.getElementById("gameOverModalTitle"),r=document.getElementById("gameOverWord"),o=document.getElementById("gameOverDefinition"),s=document.getElementById("modal-reset-vote-checkbox");n&&(n.textContent=e.status==="COMPLETED"?"You got it!":e.status==="FAILED"?"Nice try!":"Restart Game"),r&&(r.textContent=e.revealedWord??e.status),o&&(o.innerHTML=e.wordDefinition.length?e.wordDefinition.map(d=>`<span class="italic">${y(D(d))}</span>`).join(" "):"Definition unavailable"),s&&k&&(s.checked=e.resetConfirmedPlayerIds.includes(k)),Le(e),$e(e);const i=document.getElementById("gameAnswer"),a=`${e.roomId}:${e.status}:${e.revealedWord??""}`;x(e.status)&&a!==w&&(E=E.then(async()=>{if(!t.isConnected||w!==a)return;document.getElementById("answerWord").textContent=e.revealedWord??"Unknown";const d=e.wordDefinition.map(D).join(`
`);document.getElementById("answerDefinition").textContent=!d||d==="Definition unavailable."?"Unavailable.":d,i.hidden=!1,e.status==="COMPLETED"&&Re(),t.open||t.showModal()}),w=a),x(e.status)||(w=null,i.hidden=!0,t.open&&t.close())}function Re(){if(typeof confetti!="function")return;const e=15*1e3,t=Date.now()+e,n={startVelocity:30,spread:360,ticks:60,zIndex:0},r=window.setInterval(()=>{const o=t-Date.now();if(o<=0){window.clearInterval(r);return}const s=50*(o/e);confetti({...n,particleCount:s,origin:{x:N(.1,.3),y:Math.random()-.2}}),confetti({...n,particleCount:s,origin:{x:N(.7,.9),y:Math.random()-.2}})},250)}function N(e,t){return Math.random()*(t-e)+e}function Se(e,t){const n=document.getElementById("toastContainer");if(!n)return;const r=document.createElement("div");r.className="alert border-2 border-pink-300 bg-white text-black shadow-lg",r.innerHTML=`
    <div class="flex items-center">
      <span class="font-bold">${y(e)}&nbsp;</span>
      <span class="text-xl font-extrabold">+</span>
      <span class="text-xl font-extrabold text-green-300">${t}</span>
      <span class="font-bold">&nbsp;points!</span>
    </div>
  `,n.appendChild(r),window.setTimeout(()=>{r.remove()},2600)}function D(e){const t=e.trim();if(!t)return t;const n=t.endsWith(".")?t:`${t}.`;return`${n.charAt(0).toUpperCase()}${n.slice(1)}`}async function Ae(){const e=ie();if(!e){W();return}try{await G(e)}catch(t){me(t instanceof Error?t.message:"Unable to open that room right now.")}}Ae();
