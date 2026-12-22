import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css              *//* empty css             *//* empty css                    */import{g as B,c as Q,a as X,r as Z,b as ee,f as te,p as ne,e as x}from"./roomElements-CDEBkTK9.js";import{s as re}from"./marks-Cne0XVOE.js";const O="",k=document.getElementById("app"),d="kbd kbd-xl text-pink-200 bg-black",K="kbd text-pink-200 bg-black",M=15;let w=null,u=null,L=!1,j=!1,H=!1,m=null,$=Promise.resolve(),_=!1,v=null;function U(e){return{...e,players:e.players.map(t=>({...t,gameScore:typeof t.gameScore=="number"?t.gameScore:0,totalScore:typeof t.totalScore=="number"?t.totalScore:0})),currentTurn:e.currentTurn?{...e.currentTurn,gameScore:typeof e.currentTurn.gameScore=="number"?e.currentTurn.gameScore:0,totalScore:typeof e.currentTurn.totalScore=="number"?e.currentTurn.totalScore:0}:null}}function y(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}function oe(){return localStorage.getItem("refactor-recent-room-name")}function q(e,t){localStorage.setItem("refactor-recent-room",e),localStorage.setItem("refactor-recent-room-name",t)}function F(){return new URLSearchParams(window.location.search).get("room")}function V(){const e=localStorage.getItem("refactor-chat-user");if(e)return JSON.parse(e);const t={username:`Player${Math.floor(Math.random()*900+100)}`};return localStorage.setItem("refactor-chat-user",JSON.stringify(t)),t}function R(e){const t=e.trim().slice(0,M);if(!t)throw new Error("Username is required");const n={username:t};return localStorage.setItem("refactor-chat-user",JSON.stringify(n)),n}function h(e){var t;return(t=B("coop",e))==null?void 0:t.playerId}function ae(e,t=!1){const n=V(),r=y(e),o=!t&&e?`<p class="mt-2 text-sm italic text-black/70">Recent room: <span class="font-bold">${r}</span></p>`:"";return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>
    <h1 class="game-title">WORDLE</h1>
    <section class="room-panel">
      <h2>Co-op</h2>
      <p class="subtitle">${t?"Choose a username to join your teammates.":"Create a room or enter a friend’s room name to join."}</p>
      ${o}
      <div class="room-fields">
        <label>Username
          <input id="username-input" autocomplete="nickname" value="${y(n.username)}"
            placeholder="Username" maxlength="${M}" />
        </label>
        <label>Room name
          <input id="room-id-input" value="${r}" placeholder="Room name" ${t?"readonly":""} />
        </label>
        ${t?"":'<button id="create-room-btn" class="btn bg-black text-pink-300">Create room</button>'}
        <button id="open-room-btn" class="btn bg-black text-pink-300">${t?"Join room":"Join existing room"}</button>
      </div>
      <nav class="room-links">
        <a href="../multiplayer/" class="text-link">← Change mode</a>
        <a href="../multi_player_refactor/" class="text-link">Reset</a>
      </nav>
    </section>
  `}function se(){let e="";for(let t=0;t<6;t++)for(let n=0;n<5;n++)e+=`
        <div
          id="cell-${t}-${n}"
          class="word-row bg-black text-pink-300"
        ></div>
      `;return e}function ie(){return`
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
        ${se()}
      </div>

      <div class="game-keyboard">
        <div class="key-row">
          <kbd data-key="Q" class="${d}">Q</kbd>
          <kbd data-key="W" class="${d}">W</kbd>
          <kbd data-key="E" class="${d}">E</kbd>
          <kbd data-key="R" class="${d}">R</kbd>
          <kbd data-key="T" class="${d}">T</kbd>
          <kbd data-key="Y" class="${d}">Y</kbd>
          <kbd data-key="U" class="${d}">U</kbd>
          <kbd data-key="I" class="${d}">I</kbd>
          <kbd data-key="O" class="${d}">O</kbd>
          <kbd data-key="P" class="${d}">P</kbd>
        </div>
        <div class="key-row">
          <kbd data-key="A" class="${d}">A</kbd>
          <kbd data-key="S" class="${d}">S</kbd>
          <kbd data-key="D" class="${d}">D</kbd>
          <kbd data-key="F" class="${d}">F</kbd>
          <kbd data-key="G" class="${d}">G</kbd>
          <kbd data-key="H" class="${d}">H</kbd>
          <kbd data-key="J" class="${d}">J</kbd>
          <kbd data-key="K" class="${d}">K</kbd>
          <kbd data-key="L" class="${d}">L</kbd>
        </div>
        <div class="key-row">
          <kbd id="enter" class="${K}">Enter</kbd>
          <kbd data-key="Z" class="${d}">Z</kbd>
          <kbd data-key="X" class="${d}">X</kbd>
          <kbd data-key="C" class="${d}">C</kbd>
          <kbd data-key="V" class="${d}">V</kbd>
          <kbd data-key="B" class="${d}">B</kbd>
          <kbd data-key="N" class="${d}">N</kbd>
          <kbd data-key="M" class="${d}">M</kbd>
          <kbd id="backspace" class="${K}">&lBarr;</kbd>
        </div>
      </div>
    </div>

    <section id="gameStatusPanel" class="room-panel">
      <h2 id="gameStatusTitle">Restart game</h2>
      <div id="gameAnswer" hidden></div>
      <p id="restartStatus" role="status"></p>
      <button id="restart-vote-btn" class="room-action btn bg-black text-pink-300" aria-pressed="false" disabled>Vote to restart</button>
      <footer class="room-links">
        <button id="copy-room-link-btn" class="text-link">Copy link</button>
        <button id="update-username-btn" class="text-link">Edit name</button>
        <button id="leave-room-btn" class="text-link">Leave room</button>
      </footer>
    </section>

    <dialog id="gameOverModal" class="modal text-black">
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
  `}function I(e=oe()??"",t=!1){k&&(w==null||w.stop(),u==null||u.stop(),w=u=null,v=null,m=null,k.className="room-entry",k.innerHTML=ae(e,t),ue())}function le(){k&&(k.className="coop-room",k.innerHTML=ie(),ge(),we(),ve())}function ce(e){k&&(k.className="bg-transparent w-full min-h-screen sm:w-3/4 mx-auto p-4 sm:p-6",k.innerHTML=`
    <div class="bg-white/80 border border-red-600 rounded-md p-6 text-center text-black">
      <h1 class="text-xl font-bold text-red-600">Co-op</h1>
      <p class="mt-3">${y(e)}</p>
      <div class="mt-6">
        <a href="../multi_player_refactor/" class="btn bg-black text-pink-300">Back to Co-op</a>
      </div>
    </div>
  `)}function de(e,t){var o,a;const n=m;m=e,J();const r=e.status!==(n==null?void 0:n.status)||((o=e.currentTurn)==null?void 0:o.playerId)!==((a=n==null?void 0:n.currentTurn)==null?void 0:a.playerId)||JSON.stringify(e.players)!==JSON.stringify(n==null?void 0:n.players);r&&Ee(e),e.board.rows.forEach((i,l)=>{const s=(t==null?void 0:t.revealRowIndex)===l;i.cells.forEach((c,p)=>{var N,D;const b=document.getElementById(`cell-${l}-${p}`);if(!b)return;const E=((D=(N=n==null?void 0:n.board.rows[l])==null?void 0:N.cells[p])==null?void 0:D.letter)??"";b.classList.remove("box"),b.dataset.mark=s?"empty":c.status,b.textContent=c.letter||"",c.letter!==E&&c.letter&&(b.classList.add("animate-pulse"),window.setTimeout(()=>b.classList.remove("animate-pulse"),250))})}),(t==null?void 0:t.revealRowIndex)==null&&document.querySelectorAll(".kbd[data-key]").forEach(i=>{i.dataset.mark=e.board.keyboard[i.dataset.key]??"empty"}),(t==null?void 0:t.revealRowIndex)!=null&&($=$.then(()=>be(e,t.revealRowIndex))),ye(e),(r||e.resetConfirmedPlayerIds.join()!==(n==null?void 0:n.resetConfirmedPlayerIds.join()))&&he(e),$e(e)}async function z(e){const t=await fetch(`${O}/api/rooms/${encodeURIComponent(e)}`);if(!t.ok)throw new Error(`Failed to load room snapshot (${t.status})`);return U(await t.json())}async function me(e){const t=new URLSearchParams({roomName:e}),n=await fetch(`${O}/api/rooms/by-name?${t}`);if(!n.ok)throw new Error(`Failed to load room snapshot (${n.status})`);return U(await n.json())}async function T(e,t){const n=await fetch(e,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!n.ok)throw new Error(await n.text()||`Request failed (${n.status})`);const r=await n.json();Z("coop",r.roomId,r),P(r.roomId,r,!0)}function ue(){var e,t;(e=document.getElementById("create-room-btn"))==null||e.addEventListener("click",async()=>{var n,r;try{const o=document.getElementById("username-input"),a=R((o==null?void 0:o.value)??""),i=(r=(n=document.getElementById("room-id-input"))==null?void 0:n.value)==null?void 0:r.trim();if(!i){f("Enter a room name.");return}await T(`${O}/api/rooms`,{roomName:i,hostUsername:a.username})}catch(o){const a=o instanceof Error?o.message:"Unable to create room";if(a.toLowerCase().includes("already exists")||a.includes("(409)")){f("That room already exists, try another name");return}f(a.toLowerCase().includes("room name")?a:"Unable to create room right now.")}}),(t=document.getElementById("open-room-btn"))==null||t.addEventListener("click",async()=>{var n,r;try{const o=document.getElementById("username-input"),a=R((o==null?void 0:o.value)??""),i=(r=(n=document.getElementById("room-id-input"))==null?void 0:n.value)==null?void 0:r.trim(),l=F();if(!i&&!l)throw new Error("Room name is required");const s=i?await me(i):await z(l),c=s.roomId,p=B("coop",c);p&&s.players.some(b=>b.playerId===p.playerId)?P(c,p):await T(`/api/rooms/${c}/join`,{username:a.username})}catch(o){const a=o instanceof Error?o.message:"Unable to open room";if(a.includes("(404)")){f("That room does not exist. Click Create Room instead.");return}if(a.toLowerCase().includes("room is full")){f("That room is full.");return}if(a.toLowerCase().includes("username already exists")){f("That username is already taken in this room.");return}f("Unable to join that room right now.")}})}function f(e){const t=document.getElementById("toastContainer");if(!t)return;const n=document.createElement("div");n.className="alert border border-red-500 bg-white text-red-500 shadow-lg",n.textContent=e,t.appendChild(n),window.setTimeout(()=>{n.remove()},4e3)}function P(e,t,n=!1){window.history.replaceState({},"",`${location.pathname}?room=${encodeURIComponent(e)}`),le(),w=Q("/ws/chat",e,t,n),u=X({path:"/ws/game",roomId:e,member:t,onStatus(r){L=r,document.querySelector("#restart-vote-btn").disabled=!r,document.getElementById("gameConnection").textContent=r?"":"Connecting to room…"},onEnd(r){te("coop",e),history.replaceState({},"",location.pathname),I(),r==="expired"&&f("This room or membership is no longer available.")},onMessage(r){var s;if(r.type==="error"){f(r.message);return}const o=U(r.snapshot);m||q(e,o.roomName);const a=o.players.find(c=>c.playerId===t.playerId),i=(s=m==null?void 0:m.players.find(c=>c.playerId===t.playerId))==null?void 0:s.username;a&&a.username!==i&&R(a.username);const l=fe(m,o);de(o,{revealRowIndex:l}),r.type==="invalidGuess"&&xe(o),r.pointsAwarded>0&&r.scoringUsername&&Re(r.scoringUsername,r.pointsAwarded)}})}function fe(e,t){if(!e)return null;for(let n=0;n<t.board.rows.length;n++){const r=e.board.rows[n],o=t.board.rows[n],a=r.cells.every(s=>s.status==="empty"),i=o.cells.some(s=>s.status!=="empty"),l=o.cells.every((s,c)=>s.letter===r.cells[c].letter);if(a&&i&&l)return n}return null}async function be(e,t){var r,o;const n=e.board.rows[t];for(let a=0;a<n.cells.length;a++){const i=n.cells[a],l=document.getElementById(`cell-${t}-${a}`);if(l){if(l.classList.add("box"),await ke(500),((o=(r=m==null?void 0:m.board.rows[t])==null?void 0:r.cells[a])==null?void 0:o.status)!==i.status)return;l.dataset.mark=i.status,l.classList.remove("box"),pe(i)}}}function pe(e){const t=A(e.letter);!t||e.status==="empty"||(t.dataset.mark=re(t.dataset.mark,e.status))}function ke(e){return new Promise(t=>{window.setTimeout(t,e)})}function ye(e){if(document.querySelectorAll(".current-cell-spinner").forEach(l=>{l.classList.remove("current-cell-spinner")}),document.querySelectorAll(".current-cell-trace").forEach(l=>{l.remove()}),g(e.status))return;const t=e.board.activeRowIndex,n=e.board.rows[t];if(!n)return;const r=n.cells.findIndex(l=>!l.letter),o=r>=0?r:n.cells.length-1,a=document.getElementById(`cell-${t}-${o}`);if(!a)return;a.classList.add("current-cell-spinner");const i=document.createElement("span");i.className="current-cell-trace",i.setAttribute("aria-hidden","true"),i.innerHTML=`
    <svg viewBox="0 0 72 72" preserveAspectRatio="none">
      <rect x="3" y="3" width="66" height="66"></rect>
    </svg>
  `,a.appendChild(i)}function ge(){j||(document.addEventListener("mousedown",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&C()&&t.classList.add("bg-pink-200")}),document.addEventListener("mouseup",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&t.classList.remove("bg-pink-200")}),document.addEventListener("keydown",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!C())return;const n=S(e.key);n&&((r=A(n))==null||r.classList.add("bg-pink-200"))}),document.addEventListener("keyup",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!C())return;const n=S(e.key);n&&((r=A(n))==null||r.classList.remove("bg-pink-200"))}),j=!0)}function we(){H||(document.addEventListener("keydown",e=>{const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]"))return;const n=S(e.key);if(!n)return;const r=t==null?void 0:t.closest("button, a");r&&n==="ENTER"||(r==null||r.blur(),G(n))}),document.addEventListener("click",e=>{var r;const t=e.target;if(!(t!=null&&t.classList.contains("kbd")))return;const n=((r=t.dataset.key)==null?void 0:r.toUpperCase())??(t.id==="enter"?"ENTER":t.id==="backspace"?"BACKSPACE":null);n&&G(n)}),H=!0)}function G(e){if(!L||!C())return;const t=e==="ENTER"?{type:"submit"}:e==="BACKSPACE"?{type:"backspace"}:{type:"append",letter:e};J(),u==null||u.send(t)}function S(e){const t=e.toUpperCase();return t==="BACKSPACE"?"BACKSPACE":t==="ENTER"?"ENTER":t.length===1&&t>="A"&&t<="Z"?t:null}function A(e){return Array.from(document.querySelectorAll(".kbd")).find(t=>{var r;const n=(r=t.dataset.key)==null?void 0:r.toUpperCase();return n?n===e:t.id.toUpperCase()===e})}function J(){document.querySelectorAll(".kbd").forEach(e=>{e.classList.remove("bg-pink-200")})}function ve(){_||(document.addEventListener("click",async e=>{var r,o;const t=e.target;if(!t)return;if(t.id==="copy-room-link-btn"){if(!m)return;const a=`${window.location.origin}/multi_player_refactor/?room=${m.roomId}`;try{await navigator.clipboard.writeText(a),t.textContent="Copied",window.setTimeout(()=>{t.textContent="Copy link"},1200)}catch{window.prompt("Copy this room link",a)}return}if(t.id==="leave-room-btn"){u==null||u.leave();return}if(!m||!u||!L)return;let n;if(t.id==="take-turn-btn")n={type:"takeTurn"};else if(t.id==="update-username-btn"){const a=h(m.roomId),i=(r=m.players.find(s=>s.playerId===a))==null?void 0:r.username,l=(o=window.prompt("Update your username",i))==null?void 0:o.trim().slice(0,M);if(!l)return;n={type:"renameUser",username:l}}else if(t.id==="restart-vote-btn")n={type:"resetVote",confirmed:t.getAttribute("aria-pressed")!=="true"};else if(t.id==="modal-reset-vote-checkbox")n={type:"resetVote",confirmed:t.checked};else return;u.send(n)}),_=!0)}function xe(e){const t=e.board.activeRowIndex;for(let n=0;n<e.wordLength;n++){const r=document.getElementById(`cell-${t}-${n}`);r==null||r.classList.add("animate-wiggle"),window.setTimeout(()=>r==null?void 0:r.classList.remove("animate-wiggle"),1e3)}}function he(e){const t=e.players.filter(c=>c.connected),n=t.filter(c=>e.resetConfirmedPlayerIds.includes(c.playerId)),r=h(e.roomId),o=n.some(c=>c.playerId===r);document.getElementById("gameStatusTitle").textContent=e.status==="COMPLETED"?"Solved!":e.status==="FAILED"?"Out of guesses":"Restart game";const a=document.getElementById("gameAnswer");if(a.hidden=!g(e.status),!a.hidden){a.replaceChildren(x("strong","",e.revealedWord??"Unknown"));for(const c of e.wordDefinition)a.append(x("p","italic",Y(c)));e.wordDefinition.length||a.append(x("p","","Definition unavailable"))}const i=`${n.length} of ${t.length} votes`,l=n.map(c=>c.username).join(", ");document.getElementById("restartStatus").textContent=t.length===1?"Only you are online.":l?`${i} · ${l}`:i;const s=document.getElementById("restart-vote-btn");s.setAttribute("aria-pressed",String(o)),s.textContent=o?"Cancel vote":t.length===1?"Start new puzzle":"Vote to restart"}function g(e){return e==="COMPLETED"||e==="FAILED"}function C(){var t;if(!m)return!1;const e=h(m.roomId);return!!(L&&!g(m.status)&&e&&((t=m.currentTurn)==null?void 0:t.playerId)===e)}function Ee(e){const t=document.getElementById("playerQueue"),n=h(e.roomId),r=[...e.players].sort((s,c)=>s.turnOrder-c.turnOrder),o=g(e.status)?null:e.currentTurn,a=r.filter(s=>s.connected),i=o&&(a.find(s=>s.turnOrder>o.turnOrder)??a[0]),l=r.map(s=>{const c=s.playerId===n,p=s.connected&&s.playerId===(o==null?void 0:o.playerId),b=s.connected?p?c?"Your turn":"Playing":s===i?"Up next":o?"Waiting":"":"Away",E=ne(s,c,b,p);return E.append(x("span","player-score",`${s.gameScore} game · ${s.totalScore} total`)),E});if(t.replaceChildren(...l),o&&!o.connected){const s=x("button","btn bg-black text-pink-300","Take over this turn");s.id="take-turn-btn",t.append(s)}}function Ie(e){const n=[...e.players].sort((o,a)=>a.gameScore-o.gameScore||a.totalScore-o.totalScore||o.turnOrder-a.turnOrder).map((o,a)=>`
    <div class="flex items-center justify-between rounded-md border ${a===0?"border-pink-300 bg-white":"border-black bg-white/70"}">
      <div class="flex items-center gap-3 p-3">
        <span class="text-sm font-bold p-2 ${a===0?"text-pink-300":"text-black"}">#${a+1}</span>
        <span class="font-bold text-black">${y(o.username)}</span>
      </div>
      <div class="p-2 text-right">
        <div class="text-sm font-bold text-black">${o.gameScore} game pts</div>
        <div class="text-xs text-black/70">${o.totalScore} total pts</div>
      </div>
    </div>
  `).join(""),r=document.getElementById("modalScoreList");r&&(r.innerHTML=n)}function Ce(e){const t=e.players.map(r=>`
      <label class="label cursor-default justify-start gap-4">
        <input type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${e.resetConfirmedPlayerIds.includes(r.playerId)?"checked":""} disabled />
        <span class="label-text text-black">${y(r.username)}</span>
      </label>
    `).join(""),n=document.getElementById("modalResetVoteList");n&&(n.innerHTML=t)}function $e(e){const t=document.getElementById("gameOverModal");if(!t)return;const n=document.getElementById("gameOverModalTitle"),r=document.getElementById("gameOverWord"),o=document.getElementById("gameOverDefinition"),a=document.getElementById("modal-reset-vote-checkbox"),i=h(e.roomId);n&&(n.textContent=e.status==="COMPLETED"?"You got it!":e.status==="FAILED"?"Nice try!":"Restart Game"),r&&(r.textContent=e.revealedWord??e.status),o&&(o.innerHTML=e.wordDefinition.length?e.wordDefinition.map(s=>`<span class="italic">${y(Y(s))}</span>`).join(" "):"Definition unavailable"),a&&i&&(a.checked=e.resetConfirmedPlayerIds.includes(i)),Ce(e),Ie(e);const l=`${e.roomId}:${e.status}:${e.revealedWord??""}`;g(e.status)&&l!==v&&($=$.then(async()=>{!t.isConnected||v!==l||(e.status==="COMPLETED"&&Le(),t.open||t.showModal())}),v=l),g(e.status)||(v=null,t.open&&t.close())}function Le(){if(typeof confetti!="function")return;const e=15*1e3,t=Date.now()+e,n={startVelocity:30,spread:360,ticks:60,zIndex:0},r=window.setInterval(()=>{const o=t-Date.now();if(o<=0){window.clearInterval(r);return}const a=50*(o/e);confetti({...n,particleCount:a,origin:{x:W(.1,.3),y:Math.random()-.2}}),confetti({...n,particleCount:a,origin:{x:W(.7,.9),y:Math.random()-.2}})},250)}function W(e,t){return Math.random()*(t-e)+e}function Re(e,t){const n=document.getElementById("toastContainer");if(!n)return;const r=document.createElement("div");r.className="alert border-2 border-pink-300 bg-white text-black shadow-lg",r.innerHTML=`
    <div class="flex items-center">
      <span class="font-bold">${y(e)}&nbsp;</span>
      <span class="text-xl font-extrabold">+</span>
      <span class="text-xl font-extrabold text-green-300">${t}</span>
      <span class="font-bold">&nbsp;points!</span>
    </div>
  `,n.appendChild(r),window.setTimeout(()=>{r.remove()},2600)}function Y(e){const t=e.trim();if(!t)return t;const n=t.endsWith(".")?t:`${t}.`;return`${n.charAt(0).toUpperCase()}${n.slice(1)}`}async function Te(){try{const e=F();if(!e){I();return}const t=B("coop",e);if(t){P(e,t);return}const n=V(),r=await z(e);if(q(e,r.roomName),!r.players.some(a=>a.username.toLowerCase()===n.username.toLowerCase())){await T(`/api/rooms/${r.roomId}/join`,{username:n.username});return}I(r.roomName,!0),f("That room is already using your saved username. Update it to join.")}catch(e){const t=e instanceof Error?e.message:"Unknown error";if(t.includes("(404)")){window.history.replaceState({},"",window.location.pathname),I("",!1),f("That room no longer exists.");return}ce(t)}}Te();
