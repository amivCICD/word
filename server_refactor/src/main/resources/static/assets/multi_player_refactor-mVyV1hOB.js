import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css              *//* empty css             *//* empty css                    */import{g as A,c as X,a as Z,r as ee,b as te,f as ne}from"./chat-DDIxGSnK.js";const M="",y=document.getElementById("app"),c="kbd kbd-xl text-pink-200 bg-black",D="kbd text-pink-200 bg-black",B=15;let v=null,f=null,E=!1,j=!1,K=!1,m=null,$=Promise.resolve(),H=!1,x=null,C=null,G=[];function O(e){return{...e,players:e.players.map(t=>({...t,gameScore:typeof t.gameScore=="number"?t.gameScore:0,totalScore:typeof t.totalScore=="number"?t.totalScore:0})),currentTurn:e.currentTurn?{...e.currentTurn,gameScore:typeof e.currentTurn.gameScore=="number"?e.currentTurn.gameScore:0,totalScore:typeof e.currentTurn.totalScore=="number"?e.currentTurn.totalScore:0}:null}}function k(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}function re(){return localStorage.getItem("refactor-recent-room-name")}function z(e,t){localStorage.setItem("refactor-recent-room",e),localStorage.setItem("refactor-recent-room-name",t)}function F(){return new URLSearchParams(window.location.search).get("room")}function V(){const e=localStorage.getItem("refactor-chat-user");if(e)return JSON.parse(e);const t={username:`Player${Math.floor(Math.random()*900+100)}`};return localStorage.setItem("refactor-chat-user",JSON.stringify(t)),t}function L(e){const t=e.trim().slice(0,B);if(!t)throw new Error("Username is required");const n={username:t};return localStorage.setItem("refactor-chat-user",JSON.stringify(n)),n}function I(e){var t;return(t=A("coop",e))==null?void 0:t.playerId}function ae(e,t=!1){const n=V(),r=k(e),o=!t&&e?`<p class="mt-2 text-sm italic text-black/70">Recent room: <span class="font-bold">${r}</span></p>`:"";return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>
    <h1 class="game-title">WORDLE</h1>
    <section class="room-panel">
      <h2>Co-op</h2>
      <p class="subtitle">${t?"Choose a username to join your teammates.":"Create a room or enter a friend’s room name to join."}</p>
      ${o}
      <div class="room-fields">
        <label>Username
          <input id="username-input" autocomplete="nickname" value="${k(n.username)}"
            placeholder="Username" maxlength="${B}" />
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
  `}function oe(){let e="";for(let t=0;t<6;t++)for(let n=0;n<5;n++)e+=`
        <div
          id="cell-${t}-${n}"
          class="word-row bg-black text-pink-300"
        ></div>
      `;return e}function se(){return`
    <div id="toastContainer" class="toast toast-top toast-center z-50"></div>

    <header class="room-header">
      <h1 class="game-title">WORDLE</h1>
    </header>

    ${te}
    <div id="gameConnection" role="status" class="bg-white text-black text-center"></div>

    <section class="coop-players">
      <h2 class="italic font-bold">Players</h2>
      <div id="playerQueue" class="flex flex-col gap-2"></div>
    </section>

    <div class="game-play">
      <div id="mainTainer" class="game-board">
        ${oe()}
      </div>

      <div class="game-keyboard">
        <div class="key-row">
          <kbd data-key="Q" class="${c}">Q</kbd>
          <kbd data-key="W" class="${c}">W</kbd>
          <kbd data-key="E" class="${c}">E</kbd>
          <kbd data-key="R" class="${c}">R</kbd>
          <kbd data-key="T" class="${c}">T</kbd>
          <kbd data-key="Y" class="${c}">Y</kbd>
          <kbd data-key="U" class="${c}">U</kbd>
          <kbd data-key="I" class="${c}">I</kbd>
          <kbd data-key="O" class="${c}">O</kbd>
          <kbd data-key="P" class="${c}">P</kbd>
        </div>
        <div class="key-row">
          <kbd data-key="A" class="${c}">A</kbd>
          <kbd data-key="S" class="${c}">S</kbd>
          <kbd data-key="D" class="${c}">D</kbd>
          <kbd data-key="F" class="${c}">F</kbd>
          <kbd data-key="G" class="${c}">G</kbd>
          <kbd data-key="H" class="${c}">H</kbd>
          <kbd data-key="J" class="${c}">J</kbd>
          <kbd data-key="K" class="${c}">K</kbd>
          <kbd data-key="L" class="${c}">L</kbd>
        </div>
        <div class="key-row">
          <kbd id="enter" class="${D}">Enter</kbd>
          <kbd data-key="Z" class="${c}">Z</kbd>
          <kbd data-key="X" class="${c}">X</kbd>
          <kbd data-key="C" class="${c}">C</kbd>
          <kbd data-key="V" class="${c}">V</kbd>
          <kbd data-key="B" class="${c}">B</kbd>
          <kbd data-key="N" class="${c}">N</kbd>
          <kbd data-key="M" class="${c}">M</kbd>
          <kbd id="backspace" class="${D}">&lBarr;</kbd>
        </div>
      </div>
    </div>

    <div id="gameStatusPanel" class="mt-4 mb-24 bg-white/80 border border-black rounded-md p-4 text-black lg:w-1/2 mx-auto"></div>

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
  `}function w(e=re()??"",t=!1){y&&(v==null||v.stop(),f==null||f.stop(),v=f=null,x=null,m=null,y.className="room-entry",y.innerHTML=ae(e,t),me())}function ie(){y&&(y.className="coop-room",y.innerHTML=se(),ye(),ge(),ve())}function le(e){y&&(y.className="bg-transparent w-full min-h-screen sm:w-3/4 mx-auto p-4 sm:p-6",y.innerHTML=`
    <div class="bg-white/80 border border-red-600 rounded-md p-6 text-center text-black">
      <h1 class="text-xl font-bold text-red-600">Co-op</h1>
      <p class="mt-3">${k(e)}</p>
      <div class="mt-6">
        <a href="../multi_player_refactor/" class="btn bg-black text-pink-300">Back to Co-op</a>
      </div>
    </div>
  `)}function ce(e,t){const n=m;m=e,J(),he(e),e.board.rows.forEach((r,o)=>{const a=(t==null?void 0:t.revealRowIndex)===o;r.cells.forEach((l,i)=>{var s,u;const d=document.getElementById(`cell-${o}-${i}`);if(!d)return;const b=((u=(s=n==null?void 0:n.board.rows[o])==null?void 0:s.cells[i])==null?void 0:u.letter)??"";d.classList.remove("box"),d.dataset.mark=a?"empty":l.status,d.textContent=l.letter||"",l.letter!==b&&l.letter&&(d.classList.add("animate-pulse"),window.setTimeout(()=>d.classList.remove("animate-pulse"),250))})}),(t==null?void 0:t.revealRowIndex)==null&&document.querySelectorAll(".kbd[data-key]").forEach(r=>{r.dataset.mark=e.board.keyboard[r.dataset.key]??"empty"}),(t==null?void 0:t.revealRowIndex)!=null&&($=$.then(()=>be(e,t.revealRowIndex))),ke(e),we(e),Ee(e)}async function W(e){const t=await fetch(`${M}/api/rooms/${encodeURIComponent(e)}`);if(!t.ok)throw new Error(`Failed to load room snapshot (${t.status})`);return O(await t.json())}async function de(e){const t=new URLSearchParams({roomName:e}),n=await fetch(`${M}/api/rooms/by-name?${t}`);if(!n.ok)throw new Error(`Failed to load room snapshot (${n.status})`);return O(await n.json())}async function T(e,t){const n=await fetch(e,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!n.ok)throw new Error(await n.text()||`Request failed (${n.status})`);const r=await n.json();ee("coop",r.roomId,r),P(r.roomId,r,!0)}function me(){var e,t;(e=document.getElementById("create-room-btn"))==null||e.addEventListener("click",async()=>{var n,r;try{const o=document.getElementById("username-input"),a=L((o==null?void 0:o.value)??""),l=(r=(n=document.getElementById("room-id-input"))==null?void 0:n.value)==null?void 0:r.trim();if(!l){p("Enter a room name.");return}await T(`${M}/api/rooms`,{roomName:l,hostUsername:a.username})}catch(o){const a=o instanceof Error?o.message:"Unable to create room";if(a.toLowerCase().includes("already exists")||a.includes("(409)")){p("That room already exists, try another name");return}p(a.toLowerCase().includes("room name")?a:"Unable to create room right now.")}}),(t=document.getElementById("open-room-btn"))==null||t.addEventListener("click",async()=>{var n,r;try{const o=document.getElementById("username-input"),a=L((o==null?void 0:o.value)??""),l=(r=(n=document.getElementById("room-id-input"))==null?void 0:n.value)==null?void 0:r.trim(),i=F();if(!l&&!i)throw new Error("Room name is required");const d=l?await de(l):await W(i),b=d.roomId,s=A("coop",b);s&&d.players.some(u=>u.playerId===s.playerId)?P(b,s):await T(`/api/rooms/${b}/join`,{username:a.username})}catch(o){const a=o instanceof Error?o.message:"Unable to open room";if(a.includes("(404)")){p("That room does not exist. Click Create Room instead.");return}if(a.toLowerCase().includes("room is full")){p("That room is full.");return}if(a.toLowerCase().includes("username already exists")){p("That username is already taken in this room.");return}p("Unable to join that room right now.")}})}function p(e){const t=document.getElementById("toastContainer");if(!t)return;const n=document.createElement("div");n.className="alert border border-red-500 bg-white text-red-500 shadow-lg",n.textContent=e,t.appendChild(n),window.setTimeout(()=>{n.remove()},4e3)}function P(e,t,n=!1){window.history.replaceState({},"",`${location.pathname}?room=${encodeURIComponent(e)}`),ie(),v=X("/ws/chat",e,t,n),f=Z({path:"/ws/game",roomId:e,member:t,onStatus(r){E=r,document.getElementById("gameConnection").textContent=r?"":"Connecting to room…"},onEnd(r){ne("coop",e),history.replaceState({},"",location.pathname),w(),r==="expired"&&p("This room or membership is no longer available.")},onMessage(r){var d;if(r.type==="error"){p(r.message);return}const o=O(r.snapshot);m||z(e,o.roomName);const a=o.players.find(b=>b.playerId===t.playerId),l=(d=m==null?void 0:m.players.find(b=>b.playerId===t.playerId))==null?void 0:d.username;a&&a.username!==l&&L(a.username);const i=ue(m,o);ce(o,{revealRowIndex:i}),r.type==="invalidGuess"&&xe(o),r.pointsAwarded>0&&r.scoringUsername&&Ce(r.scoringUsername,r.pointsAwarded)}})}function ue(e,t){if(!e)return null;for(let n=0;n<t.board.rows.length;n++){const r=e.board.rows[n],o=t.board.rows[n],a=r.cells.every(d=>d.status==="empty"),l=o.cells.some(d=>d.status!=="empty"),i=o.cells.every((d,b)=>d.letter===r.cells[b].letter);if(a&&l&&i)return n}return null}async function be(e,t){var r,o;const n=e.board.rows[t];for(let a=0;a<n.cells.length;a++){const l=n.cells[a],i=document.getElementById(`cell-${t}-${a}`);if(i){if(i.classList.add("box"),await pe(500),((o=(r=m==null?void 0:m.board.rows[t])==null?void 0:r.cells[a])==null?void 0:o.status)!==l.status)return;i.dataset.mark=l.status,i.classList.remove("box"),fe(l)}}}function fe(e){const t=S(e.letter);t&&(t.dataset.mark=e.status)}function pe(e){return new Promise(t=>{window.setTimeout(t,e)})}function ke(e){if(document.querySelectorAll(".current-cell-spinner").forEach(i=>{i.classList.remove("current-cell-spinner")}),document.querySelectorAll(".current-cell-trace").forEach(i=>{i.remove()}),g(e.status))return;const t=e.board.activeRowIndex,n=e.board.rows[t];if(!n)return;const r=n.cells.findIndex(i=>!i.letter),o=r>=0?r:n.cells.length-1,a=document.getElementById(`cell-${t}-${o}`);if(!a)return;a.classList.add("current-cell-spinner");const l=document.createElement("span");l.className="current-cell-trace",l.setAttribute("aria-hidden","true"),l.innerHTML=`
    <svg viewBox="0 0 72 72" preserveAspectRatio="none">
      <rect x="3" y="3" width="66" height="66"></rect>
    </svg>
  `,a.appendChild(l)}function ye(){j||(document.addEventListener("mousedown",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&h()&&t.classList.add("bg-pink-200")}),document.addEventListener("mouseup",e=>{const t=e.target;t!=null&&t.classList.contains("kbd")&&t.classList.remove("bg-pink-200")}),document.addEventListener("keydown",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!h())return;const n=R(e.key);n&&((r=S(n))==null||r.classList.add("bg-pink-200"))}),document.addEventListener("keyup",e=>{var r;const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]")||!h())return;const n=R(e.key);n&&((r=S(n))==null||r.classList.remove("bg-pink-200"))}),j=!0)}function ge(){K||(document.addEventListener("keydown",e=>{const t=e.target;if(e.ctrlKey||e.altKey||e.metaKey||t!=null&&t.closest("input, textarea, #chatBar, [contenteditable]"))return;const n=R(e.key);n&&_(n)}),document.addEventListener("click",e=>{var r;const t=e.target;if(!(t!=null&&t.classList.contains("kbd")))return;const n=((r=t.dataset.key)==null?void 0:r.toUpperCase())??(t.id==="enter"?"ENTER":t.id==="backspace"?"BACKSPACE":null);n&&_(n)}),K=!0)}function _(e){if(!E||!h())return;const t=e==="ENTER"?{type:"submit"}:e==="BACKSPACE"?{type:"backspace"}:{type:"append",letter:e};J(),f==null||f.send(t)}function R(e){const t=e.toUpperCase();return t==="BACKSPACE"?"BACKSPACE":t==="ENTER"?"ENTER":t.length===1&&t>="A"&&t<="Z"?t:null}function S(e){return Array.from(document.querySelectorAll(".kbd")).find(t=>{var r;const n=(r=t.dataset.key)==null?void 0:r.toUpperCase();return n?n===e:t.id.toUpperCase()===e})}function J(){document.querySelectorAll(".kbd").forEach(e=>{e.classList.remove("bg-pink-200")})}function ve(){H||(document.addEventListener("click",async e=>{var r,o;const t=e.target;if(!t)return;if(t.id==="copy-room-link-btn"){if(!m)return;const a=`${window.location.origin}/multi_player_refactor/?room=${m.roomId}`;try{await navigator.clipboard.writeText(a);const l=t.textContent;t.textContent="Copied",window.setTimeout(()=>{t.textContent=l??"Copy Room Link"},1200)}catch{window.prompt("Copy this room link",a)}return}if(t.id==="leave-room-btn"){f==null||f.leave();return}if(!m||!f||!E)return;let n;if(t.id==="take-turn-btn")n={type:"takeTurn"};else if(t.id==="update-username-btn"){const a=I(m.roomId),l=(r=m.players.find(d=>d.playerId===a))==null?void 0:r.username,i=(o=window.prompt("Update your username",l))==null?void 0:o.trim().slice(0,B);if(!i)return;n={type:"renameUser",username:i}}else if(t.id==="inline-reset-vote-checkbox"||t.id==="modal-reset-vote-checkbox")n={type:"resetVote",confirmed:t.checked};else return;f.send(n)}),H=!0)}function xe(e){const t=e.board.activeRowIndex;for(let n=0;n<e.wordLength;n++){const r=document.getElementById(`cell-${t}-${n}`);r==null||r.classList.add("animate-wiggle"),window.setTimeout(()=>r==null?void 0:r.classList.remove("animate-wiggle"),1e3)}}function we(e){const t=document.getElementById("gameStatusPanel");if(!t)return;const n=e.players.filter(s=>e.resetConfirmedPlayerIds.includes(s.playerId)).map(s=>k(s.username)),r=I(e.roomId),o=r?e.resetConfirmedPlayerIds.includes(r):!1,a=g(e.status),l=e.status==="COMPLETED"?"Solved!":e.status==="FAILED"?"Out Of Guesses":"Restart Game",i=e.status==="COMPLETED"?"The puzzle was solved.":e.status==="FAILED"?"The room ran out of rows.":"",d=a&&e.wordDefinition.length?e.wordDefinition.map(s=>`<span class="italic">${k(Q(s))}</span>`).join("<br>"):"",b=n.length?n.join(", "):"No confirmations yet";t.innerHTML=`
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex min-w-0 flex-1 flex-col gap-3">
        <div class="text-xl font-bold">${l}</div>
        ${i?`<div>${i}</div>`:""}
        ${a?`<div><span class="font-bold">Word:</span> ${e.revealedWord??"Unknown"}</div>`:""}
        ${a?`<div><div class="font-bold">Definition</div><div>${d||"Definition unavailable"}</div></div>`:""}
        <div>
          <div class="font-bold">Vote To Restart Game</div>
          <div>${b}</div>
          <div id="inlineResetVoteList" class="mt-2 flex flex-col gap-1"></div>
        </div>
        <div class="flex flex-col sm:flex-row gap-3">
          <label class="label cursor-pointer justify-start gap-4">
            <input id="inline-reset-vote-checkbox" type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${o?"checked":""} />
            <span class="label-text text-black">Vote To Restart Game</span>
          </label>
        </div>
      </div>
      <div class="flex flex-col gap-2 sm:ml-auto sm:w-auto sm:items-end justify-center">
        <button id="copy-room-link-btn" class="btn btn-static btn-sm bg-white px-3 text-black border border-black">Copy Room Link</button>
        <button id="update-username-btn" class="btn btn-static btn-sm bg-white px-3 text-black border border-black">Update Username</button>
        <button id="leave-room-btn" class="btn btn-static btn-sm bg-black text-pink-300">Leave Room</button>
      </div>
    </div>
  `,Y(e)}function g(e){return e==="COMPLETED"||e==="FAILED"}function h(){var t;if(!m)return!1;const e=I(m.roomId);return!!(E&&!g(m.status)&&e&&((t=m.currentTurn)==null?void 0:t.playerId)===e)}function he(e){var b;const t=document.getElementById("playerQueue");if(!t)return;const n=[...e.players].sort((s,u)=>s.turnOrder-u.turnOrder),r=C,o=n.findIndex(s=>{var u;return s.playerId===((u=e.currentTurn)==null?void 0:u.playerId)}),a=n.filter(s=>s.connected),l=a.find(s=>s.turnOrder>o)??a[0];t.innerHTML=n.map(s=>{var N;const u=((N=e.currentTurn)==null?void 0:N.playerId)===s.playerId,U=s.connected?u?"Current":s===l?"Next":"":"Away";return`
      <div data-player-pill="${s.playerId}" class="flex items-center justify-between gap-2 rounded-md border overflow-hidden ${u?"border-pink-300 bg-white shadow-sm opacity-100":"border-black bg-white/70 opacity-70"}">
        <span class="min-w-0 truncate font-bold text-lg ${u?"text-pink-300":"text-black"}">${k(s.username)}</span>
        <div class="flex shrink-0 items-center gap-2">
          <span class="text-xs font-bold text-black">${s.gameScore} game • ${s.totalScore} total</span>
          ${U?`<span class="turn-label rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] ${u?"bg-pink-100 text-black":" text-black"}">${U}</span>`:""}
        </div>
      </div>
    `}).join(""),e.currentTurn&&!e.currentTurn.connected&&!g(e.status)&&t.insertAdjacentHTML("beforeend",'<button id="take-turn-btn" class="btn bg-black text-pink-300">Take over this turn</button>');const i=((b=e.currentTurn)==null?void 0:b.playerId)??null;if(!(n.map(s=>s.playerId).join("|")!==G.join("|"))&&i&&r&&i!==r){const s=document.querySelector(`[data-player-pill="${r}"]`),u=document.querySelector(`[data-player-pill="${i}"]`);s==null||s.animate([{opacity:1,transform:"scale(1)",filter:"brightness(1)"},{opacity:.7,transform:"scale(1)",filter:"brightness(0.98)"}],{duration:1500,easing:"cubic-bezier(0.22, 1, 0.36, 1)"}),u==null||u.animate([{opacity:.7,transform:"scale(1)",filter:"brightness(0.98)"},{opacity:1,transform:"scale(1)",filter:"brightness(1)"}],{duration:1500,easing:"cubic-bezier(0.22, 1, 0.36, 1)"})}if(i&&i!==C){const s=document.querySelector(`[data-player-pill="${i}"]`);s==null||s.animate([{opacity:.3,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],{duration:1500,easing:"cubic-bezier(0.22, 1, 0.36, 1)"})}C=i,G=n.map(s=>s.playerId)}function $e(e){const n=[...e.players].sort((o,a)=>a.gameScore-o.gameScore||a.totalScore-o.totalScore||o.turnOrder-a.turnOrder).map((o,a)=>`
    <div class="flex items-center justify-between rounded-md border ${a===0?"border-pink-300 bg-white":"border-black bg-white/70"}">
      <div class="flex items-center gap-3 p-3">
        <span class="text-sm font-bold p-2 ${a===0?"text-pink-300":"text-black"}">#${a+1}</span>
        <span class="font-bold text-black">${k(o.username)}</span>
      </div>
      <div class="p-2 text-right">
        <div class="text-sm font-bold text-black">${o.gameScore} game pts</div>
        <div class="text-xs text-black/70">${o.totalScore} total pts</div>
      </div>
    </div>
  `).join(""),r=document.getElementById("modalScoreList");r&&(r.innerHTML=n)}function Y(e){const t=e.players.map(o=>`
      <label class="label cursor-default justify-start gap-4">
        <input type="checkbox" class="checkbox border-pink-300 bg-white [--chkbg:theme(colors.pink.300)] [--chkfg:black]" ${e.resetConfirmedPlayerIds.includes(o.playerId)?"checked":""} disabled />
        <span class="label-text text-black">${k(o.username)}</span>
      </label>
    `).join(""),n=document.getElementById("inlineResetVoteList");n&&(n.innerHTML=t);const r=document.getElementById("modalResetVoteList");r&&(r.innerHTML=t)}function Ee(e){const t=document.getElementById("gameOverModal");if(!t)return;const n=document.getElementById("gameOverModalTitle"),r=document.getElementById("gameOverWord"),o=document.getElementById("gameOverDefinition"),a=document.getElementById("modal-reset-vote-checkbox"),l=I(e.roomId);n&&(n.textContent=e.status==="COMPLETED"?"You got it!":e.status==="FAILED"?"Nice try!":"Restart Game"),r&&(r.textContent=e.revealedWord??e.status),o&&(o.innerHTML=e.wordDefinition.length?e.wordDefinition.map(d=>`<span class="italic">${k(Q(d))}</span>`).join(" "):"Definition unavailable"),a&&l&&(a.checked=e.resetConfirmedPlayerIds.includes(l)),Y(e),$e(e);const i=`${e.roomId}:${e.status}:${e.revealedWord??""}`;g(e.status)&&i!==x&&($=$.then(async()=>{!t.isConnected||x!==i||(e.status==="COMPLETED"&&Ie(),t.open||t.showModal())}),x=i),g(e.status)||(x=null,t.open&&t.close())}function Ie(){if(typeof confetti!="function")return;const e=15*1e3,t=Date.now()+e,n={startVelocity:30,spread:360,ticks:60,zIndex:0},r=window.setInterval(()=>{const o=t-Date.now();if(o<=0){window.clearInterval(r);return}const a=50*(o/e);confetti({...n,particleCount:a,origin:{x:q(.1,.3),y:Math.random()-.2}}),confetti({...n,particleCount:a,origin:{x:q(.7,.9),y:Math.random()-.2}})},250)}function q(e,t){return Math.random()*(t-e)+e}function Ce(e,t){const n=document.getElementById("toastContainer");if(!n)return;const r=document.createElement("div");r.className="alert border-2 border-pink-300 bg-white text-black shadow-lg",r.innerHTML=`
    <div class="flex items-center">
      <span class="font-bold">${k(e)}&nbsp;</span>
      <span class="text-xl font-extrabold">+</span>
      <span class="text-xl font-extrabold text-green-300">${t}</span>
      <span class="font-bold">&nbsp;points!</span>
    </div>
  `,n.appendChild(r),window.setTimeout(()=>{r.remove()},2600)}function Q(e){const t=e.trim();if(!t)return t;const n=t.endsWith(".")?t:`${t}.`;return`${n.charAt(0).toUpperCase()}${n.slice(1)}`}async function Le(){try{const e=F();if(!e){w();return}const t=A("coop",e);if(t){P(e,t);return}const n=V(),r=await W(e);if(z(e,r.roomName),!r.players.some(a=>a.username.toLowerCase()===n.username.toLowerCase())){await T(`/api/rooms/${r.roomId}/join`,{username:n.username});return}w(r.roomName,!0),p("That room is already using your saved username. Update it to join.")}catch(e){const t=e instanceof Error?e.message:"Unknown error";if(t.includes("(404)")){window.history.replaceState({},"",window.location.pathname),w("",!1),p("That room no longer exists.");return}le(t)}}Le();
