/* Chess.com live viewer (Life section) */
(function () {
  "use strict";

  function ready(fn){ if(document.readyState!=="loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  ready(function(){
    var C = window.SITE_CONTENT || {};
    var user = (C.meta && C.meta.chessUser) ? String(C.meta.chessUser).trim() : "";
    var grid = document.getElementById("chess-live-grid");
    var sub = document.getElementById("chess-live-sub");
    if (!grid || !sub || !user) return;

    var esc = window.SQ && window.SQ.esc ? window.SQ.esc : function(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); };
    var lastKey = "";
    var boards = {}; // gameUrl -> state

    function gameId(url){ var m = String(url||"").match(/\/(\d+)(?:\?|$)/); return m ? m[1] : ""; }
    function nameFrom(ref){
      if (ref && typeof ref === "object") return ref.username || ref.name || "player";
      var s = String(ref||"");
      if (s.indexOf("http") === 0) return s.split("/").pop() || "player";
      return s || "player";
    }

    /* ---------- Minimal chess (FEN + PGN moves) ---------- */
    function parseFEN(fen){
      var parts = String(fen||"").trim().split(/\s+/);
      var rows = (parts[0]||"").split("/");
      var board = [];
      for (var r=0;r<8;r++){
        var row = [];
        var line = rows[r] || "";
        for (var i=0;i<line.length;i++){
          var ch=line[i];
          if (/[1-8]/.test(ch)) { for (var k=0;k<Number(ch);k++) row.push(""); }
          else row.push(ch);
        }
        while(row.length<8) row.push("");
        board.push(row.slice(0,8));
      }
      return { board:board, turn:parts[1]||"w" };
    }

    var PIECE = {K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
    var PIECE_VAL = {p:1,n:3,b:3,r:5,q:9,k:0};

    function startingCounts(){
      return {w:{p:8,n:2,b:2,r:2,q:1,k:1}, b:{p:8,n:2,b:2,r:2,q:1,k:1}};
    }
    function countFromBoard(board){
      var c={w:{p:0,n:0,b:0,r:0,q:0,k:0}, b:{p:0,n:0,b:0,r:0,q:0,k:0}};
      for(var r=0;r<8;r++) for(var f=0;f<8;f++){
        var p=board[r][f]; if(!p) continue;
        var side = p === p.toUpperCase() ? "w" : "b";
        var t = p.toLowerCase();
        if(c[side][t]!=null) c[side][t]++;
      }
      return c;
    }
    function capturedPieces(board, perspective){
      // perspective 'w' or 'b' = side of the player we show as "captured by you"
      var start = startingCounts();
      var cur = countFromBoard(board);
      var lostByWhite = diffLost(start.w, cur.w); // pieces white lost (captured by black)
      var lostByBlack = diffLost(start.b, cur.b); // pieces black lost (captured by white)
      return { whiteCaptured: lostByBlack, blackCaptured: lostByWhite }; // captured by white / by black
    }
    function diffLost(start, cur){
      var out=[]; ["q","r","b","n","p"].forEach(function(t){
        var n=(start[t]||0)-(cur[t]||0);
        for(var i=0;i<n;i++) out.push(t);
      }); return out;
    }
    function renderCaptured(arr, color){
      // color 'w' or 'b' means pieces are white/black pieces that were captured
      return arr.map(function(t){
        var p = color==="w" ? t.toUpperCase() : t;
        return '<span class="cv-cap">' + (PIECE[p]||"") + '</span>';
      }).join("");
    }
    function materialDiff(board){
      var v=0;
      for(var r=0;r<8;r++) for(var f=0;f<8;f++){
        var p=board[r][f]; if(!p) continue;
        var val=PIECE_VAL[p.toLowerCase()]||0;
        v += (p===p.toUpperCase()?val:-val);
      }
      return v; // + = white ahead
    }

    function parsePGNMoves(pgn){
      if(!pgn) return [];
      var body = String(pgn).replace(/\r/g,"").replace(/\{[^}]*\}/g," ").replace(/\([^)]*\)/g," ");
      // strip headers
      body = body.replace(/^\s*(\[[^\]]*\]\s*)+/g,"");
      // remove result
      body = body.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/,"");
      var tokens = body.trim().split(/\s+/);
      var moves = [];
      for (var i=0;i<tokens.length;i++){
        var t=tokens[i];
        if(!t) continue;
        if(/^\d+\.+$/.test(t)) continue; // move number
        if(/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue;
        moves.push(t);
      }
      return moves;
    }

    /* Use chess.js if available, else show FEN only */
    var ChessCtor = null;
    function ensureChess(){
      if (ChessCtor) return Promise.resolve(ChessCtor);
      if (window.Chess) { ChessCtor = window.Chess; return Promise.resolve(ChessCtor); }
      return new Promise(function(resolve){
        var s=document.createElement("script");
        s.src="https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js";
        s.onload=function(){ ChessCtor = window.Chess || null; resolve(ChessCtor); };
        s.onerror=function(){ resolve(null); };
        document.head.appendChild(s);
      });
    }

    function buildStatesFromPGN(pgn){
      if(!ChessCtor) return null;
      try {
        var chess = new ChessCtor();
        // try loading pgn
        var ok = chess.load_pgn(String(pgn||""), { sloppy: true });
        if(!ok){
          // maybe just moves
          var moves = parsePGNMoves(pgn);
          chess.reset();
          for(var i=0;i<moves.length;i++){ try{ chess.move(moves[i], {sloppy:true}); } catch(e){ break; } }
        }
        var history = chess.history({verbose:true});
        var c = new ChessCtor();
        var states = [c.fen()];
        for(var j=0;j<history.length;j++){ c.move(history[j]); states.push(c.fen()); }
        return states;
      } catch(e){
        return null;
      }
    }

    function squareColor(r,f){ return ((r+f)%2===0) ? "light" : "dark"; }

    function boardHTML(fen, flip){
      var pos = parseFEN(fen);
      var b = pos.board;
      var rows = [];
      for(var vr=0; vr<8; vr++){
        var r = flip ? 7-vr : vr;
        var cells = [];
        for(var vf=0; vf<8; vf++){
          var f = flip ? 7-vf : vf;
          var p = b[r][f];
          var piece = p ? '<span class="cv-piece ' + (p===p.toUpperCase()?'w':'b') + '">' + (PIECE[p]||"") + '</span>' : '';
          var file = "abcdefgh"[f];
          var rank = String(8-r);
          var coord = '';
          if (vf===0) coord += '<span class="cv-coord cv-coord--rank">' + rank + '</span>';
          if (vr===7) coord += '<span class="cv-coord cv-coord--file">' + file + '</span>';
          cells.push('<div class="cv-sq cv-sq--' + squareColor(r,f) + '">' + coord + piece + '</div>');
        }
        rows.push(cells.join(""));
      }
      return '<div class="cv-board">' + rows.join("") + '</div>';
    }

    function clamp(n,a,b){ return Math.max(a, Math.min(b,n)); }

    function evalPercent(scoreCp, mate){
      // scoreCp is from white perspective in centipawns
      var cp = scoreCp;
      if (mate != null) cp = mate > 0 ? 10000 : -10000;
      if (cp == null) cp = 0;
      // map to 0-100 (white side)
      var p = 50 + 50 * (2 / (1 + Math.exp(-cp / 180)) - 1);
      return clamp(p, 2, 98);
    }

    function renderViewer(game, states, idx){
      var id = gameId(game.url);
      var white = nameFrom(game.white);
      var black = nameFrom(game.black);
      var whiteRating = (game.white && game.white.rating) ? String(game.white.rating) : "";
      var blackRating = (game.black && game.black.rating) ? String(game.black.rating) : "";
      var meWhite = white.toLowerCase() === user.toLowerCase();
      var opp = meWhite ? black : white;
      var flip = !meWhite; // show my side at bottom
      var fen = states[idx] || states[states.length-1] || game.fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
      var pos = parseFEN(fen);
      var caps = capturedPieces(pos.board);
      var mat = materialDiff(pos.board); // white ahead
      var whiteCap = caps.whiteCaptured; // captured by white (black pieces)
      var blackCap = caps.blackCaptured; // captured by black (white pieces)
      var topName = flip ? white : black;
      var botName = flip ? black : white;
      var topRating = flip ? whiteRating : blackRating;
      var botRating = flip ? blackRating : whiteRating;
      var topCaps = flip ? renderCaptured(whiteCap, "b") : renderCaptured(blackCap, "w");
      var botCaps = flip ? renderCaptured(blackCap, "w") : renderCaptured(whiteCap, "b");
      var topMat = 0, botMat = 0;
      if (mat !== 0){
        if (mat > 0) { if (flip) topMat = mat; else botMat = mat; }
        else { if (flip) botMat = -mat; else topMat = -mat; }
      }
      var turn = pos.turn === "w" ? "White to move" : "Black to move";
      var tc = (game.time_class || "chess").toUpperCase();
      var ply = idx;
      var total = states.length - 1;
      var evalPct = (game._evalPct != null) ? game._evalPct : 50;
      var evalLabel = game._evalLabel || "0.0";
      var lastMove = (game._lastMove || "—");
      var moveText = "Start position";
      if (ply > 0) {
        var moveSan = (game._sans && game._sans[ply-1]) ? game._sans[ply-1] : "?";
        var moveNo = Math.ceil(ply/2);
        moveText = (ply % 2 === 1 ? (moveNo + ". " + moveSan) : (moveNo + "... " + moveSan));
      }

      return '<article class="chess-card chess-card--viewer">' +
        '<div class="chess-card__top">' +
          '<div>' +
            '<p class="chess-card__name">vs ' + esc(opp) + '</p>' +
            '<p class="chess-card__meta">' + esc(tc) + ' · ' + esc(turn) + ' · move ' + Math.ceil(ply/2) + '/' + Math.ceil(total/2) + '</p>' +
          '</div>' +
          '<span class="chess-card__dot" aria-hidden="true"></span>' +
        '</div>' +
        '<div class="cv">' +
          '<div class="cv__eval" aria-label="Evaluation"><div class="cv__eval-black" style="height:' + (100-evalPct) + '%"></div><span class="cv__eval-label">' + esc(evalLabel) + '</span></div>' +
          '<div class="cv__main">' +
            '<div class="cv__player">' +
              '<span class="cv__player-name">' + esc(topName) + (topRating ? ' <span class="cv__rating">' + esc(topRating) + '</span>' : '') + '</span>' +
              '<span class="cv__caps">' + topCaps + (topMat>0?'<span class="cv__mat">+'+topMat+'</span>':'') + '</span>' +
              '<span class="cv__clock">' + esc(flip ? (game._whiteTime||"") : (game._blackTime||"")) + '</span>' +
            '</div>' +
            '<div class="cv__board-wrap">' + boardHTML(fen, flip) + '</div>' +
            '<div class="cv__player">' +
              '<span class="cv__player-name">' + esc(botName) + (botRating ? ' <span class="cv__rating">' + esc(botRating) + '</span>' : '') + ( (meWhite && !flip) || (!meWhite && flip) ? ' <span class="cv__you">(you)</span>' : '') + '</span>' +
              '<span class="cv__caps">' + botCaps + (botMat>0?'<span class="cv__mat">+'+botMat+'</span>':'') + '</span>' +
              '<span class="cv__clock">' + esc(flip ? (game._blackTime||"") : (game._whiteTime||"")) + '</span>' +
            '</div>' +
            '<div class="cv__controls">' +
              '<button type="button" class="cv__btn" data-cact="start" data-cid="' + esc(id) + '" aria-label="Start">⏮</button>' +
              '<button type="button" class="cv__btn" data-cact="prev" data-cid="' + esc(id) + '" aria-label="Previous">◀</button>' +
              '<button type="button" class="cv__btn cv__btn--main" data-cact="live" data-cid="' + esc(id) + '" aria-label="Live">' + (idx>=total ? 'LIVE' : 'LIVE') + '</button>' +
              '<button type="button" class="cv__btn" data-cact="next" data-cid="' + esc(id) + '" aria-label="Next">▶</button>' +
              '<button type="button" class="cv__btn" data-cact="end" data-cid="' + esc(id) + '" aria-label="End">⏭</button>' +
            '</div>' +
            '<p class="cv__status">' + esc(moveText) + ' · ' + esc(lastMove) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="chess-card__foot">' +
          '<span class="chess-card__meta">' + esc(meWhite ? "You play white" : "You play black") + '</span>' +
          '<a class="chess-card__link" href="' + esc(game.url||"#") + '" target="_blank" rel="noopener noreferrer">Watch on Chess.com ↗</a>' +
        '</div>' +
      '</article>';
    }

    function msToClock(ms){
      if(ms==null || isNaN(ms)) return "";
      var s=Math.max(0, Math.floor(Number(ms)/1000));
      var m=Math.floor(s/60); var sec=s%60;
      var h=Math.floor(m/60); m=m%60;
      if(h>0) return h+":"+String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
      return m+":"+String(sec).padStart(2,"0");
    }

    function mount(){
      var entries = Object.keys(boards).map(function(k){ return boards[k]; }).filter(function(s){ return s && s.game; });
      if(!entries.length){
        grid.innerHTML = '<div class="chess-empty">No live game detected right now. <a class="chess-card__link" href="https://www.chess.com/member/' + esc(user) + '" target="_blank" rel="noopener noreferrer">Open Chess.com ↗</a></div>';
        sub.textContent = "Checks every 5s";
        return;
      }
      var isArchive = entries.some(function(s){ return s.archive; });
      sub.textContent = (isArchive ? "Latest game (no live daily game now) · " : "") + entries.length + " game" + (entries.length===1?"":"s") + " · updates every 5s";
      grid.innerHTML = entries.map(function(s){
        return renderViewer(s.game, s.states, s.idx);
      }).join("");
    }

    // controls
    grid.addEventListener("click", function(e){
      var btn = e.target.closest("[data-cact]");
      if(!btn) return;
      var id = btn.getAttribute("data-cid");
      var act = btn.getAttribute("data-cact");
      var st = null;
      Object.keys(boards).forEach(function(k){ if(gameId(k)===id) st=boards[k]; });
      if(!st) return;
      var max = st.states.length-1;
      if(act==="start") st.idx = 0;
      else if(act==="prev") st.idx = Math.max(0, st.idx-1);
      else if(act==="next") st.idx = Math.min(max, st.idx+1);
      else if(act==="end"||act==="live") st.idx = max;
      mount();
      scheduleEval(st);
    });

    /* ---------- Eval (Stockfish) ---------- */
    var sf = null, sfReady = false, sfQueue = null;
    function initStockfish(){
      if (sf || !window.Worker || window.__sfInit) return;
      window.__sfInit = true;
      try {
        var url = "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js";
        fetch(url).then(function(r){ return r.text(); }).then(function(txt){
          var blob = new Blob([txt], {type:"application/javascript"});
          var wurl = URL.createObjectURL(blob);
          sf = new Worker(wurl);
          sf.onmessage = function(e){
            var line = String(e.data||"");
            if(line.indexOf("uciok")>-1){ sfReady=true; if(sfQueue){ var q=sfQueue; sfQueue=null; runEval(q.state,q.fen); } }
            var m = line.match(/score cp (-?\d+)/);
            var mm = line.match(/score mate (-?\d+)/);
            var turnIsBlack = !!(sfQueue && sfQueue.fen && sfQueue.fen.split(/\s+/)[1] === "b");
            if(m && sfQueue && sfQueue.state){
              var cp = Number(m[1]);
              var whiteCp = turnIsBlack ? -cp : cp; // UCI score is side-to-move perspective
              sfQueue.state.game._evalPct = evalPercent(whiteCp, null);
              sfQueue.state.game._evalLabel = (whiteCp/100).toFixed(1);
              if(whiteCp>0) sfQueue.state.game._evalLabel = "+"+sfQueue.state.game._evalLabel;
            }
            if(mm && sfQueue && sfQueue.state){
              var mate = Number(mm[1]);
              var whiteMate = turnIsBlack ? -mate : mate;
              sfQueue.state.game._evalPct = evalPercent(null, whiteMate);
              sfQueue.state.game._evalLabel = "M"+Math.abs(whiteMate);
              if (whiteMate < 0) sfQueue.state.game._evalLabel = "-M"+Math.abs(whiteMate);
            }
            if(line.indexOf("bestmove")>-1 && sfQueue){ var st=sfQueue.state; sfQueue=null; mount(); }
          };
          sf.postMessage("uci");
        }).catch(function(){ window.__sfInit = false; });
      } catch(e){ sf=null; window.__sfInit=false; }
    }
    function runEval(st, fen){
      if(!sf || !sfReady) return;
      sfQueue = {state:st, fen:fen};
      try {
        sf.postMessage("stop");
        sf.postMessage("position fen " + fen);
        sf.postMessage("go depth 12");
      } catch(e){}
    }
    function scheduleEval(st){
      if(!sf) initStockfish();
      if(!st) return;
      var fen = st.states[st.idx] || st.states[st.states.length-1];
      if(!fen) return;
      if(sfReady) runEval(st, fen);
      else sfQueue = {state:st, fen:fen};
    }

    /* ---------- Fetch / poll ---------- */
    function enrichGame(g){
      var url=g.url||"";
      var pgn = g.pgn || "";
      var states = buildStatesFromPGN(pgn);
      if(!states || !states.length){ states = [g.fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"]; }
      var lastMove = "";
      var sans = [];
      if(ChessCtor && pgn){
        try { var tmp=new ChessCtor(); tmp.load_pgn(pgn,{sloppy:true}); sans = tmp.history(); lastMove = sans.length ? ("Last: " + sans[sans.length-1]) : ""; } catch(e){}
      }
      var whiteTime="", blackTime="";
      try {
        var clk = String(pgn||"").match(/\[%clk\s+([^\]]+)\]/g) || [];
        if(clk.length>=2){
          var last = clk[clk.length-1].match(/\[%clk\s+([^\]]+)\]/)[1];
          var prev = clk[clk.length-2].match(/\[%clk\s+([^\]]+)\]/)[1];
          var histLen = states.length-1;
          if(histLen % 2 === 1){ whiteTime = last; blackTime = prev; } else { blackTime = last; whiteTime = prev; }
        }
      } catch(e){}
      g._lastMove = lastMove;
      g._sans = sans;
      g._whiteTime = whiteTime;
      g._blackTime = blackTime;
      return { url:url, states:states, lastMove:lastMove };
    }

    var lastArchiveFetch = 0;
    var lastArchiveGame = null;
    function fetchLastGame(){
      // cache archive fallback for 60s to avoid rate limits
      if (lastArchiveGame && (Date.now() - lastArchiveFetch) < 60000) {
        return Promise.resolve(lastArchiveGame);
      }
      return fetch("https://api.chess.com/pub/player/" + encodeURIComponent(user) + "/games/archives", { cache: "no-store" })
        .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function(d){
          var arcs = (d && d.archives) ? d.archives : [];
          if(!arcs.length) return null;
          return fetch(arcs[arcs.length-1], { cache:"no-store" }).then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); });
        })
        .then(function(d){
          if(!d) return null;
          var games = (d && d.games) ? d.games : [];
          if(!games.length) return null;
          lastArchiveGame = games[games.length-1];
          lastArchiveFetch = Date.now();
          return lastArchiveGame;
        })
        .catch(function(){ return lastArchiveGame; });
    }

    var loadingArchive = false;
    function fetchGames(){
      var gamesP = fetch("https://api.chess.com/pub/player/" + encodeURIComponent(user) + "/games", { cache: "no-store" })
        .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function(d){ return (d && d.games) ? d.games : []; })
        .catch(function(){ return null; });

      Promise.all([gamesP, ensureChess()]).then(function(res){
        var games = res[0];
        if (games === null) {
          if (!Object.keys(boards).length) {
            grid.innerHTML = '<div class="chess-empty">Could not load games right now. <a class="chess-card__link" href="https://www.chess.com/member/' + esc(user) + '/games" target="_blank" rel="noopener noreferrer">Open Chess.com ↗</a></div>';
            sub.textContent = "Live status unavailable";
          }
          return;
        }

        // if no current daily games, show latest game from archives (and keep it)
        if (!games.length) {
          var hasLiveBoard = Object.keys(boards).some(function(k){ return !boards[k].archive; });
          var hasArchiveBoard = Object.keys(boards).some(function(k){ return boards[k].archive; });
          if (hasArchiveBoard && !hasLiveBoard) {
            // keep showing archive board, refresh occasionally
            if ((Date.now() - lastArchiveFetch) > 60000 && !loadingArchive) {
              loadingArchive = true;
              fetchLastGame().then(function(g){
                loadingArchive = false;
                if(g){ processGames([g], true); }
              }).catch(function(){ loadingArchive = false; });
            }
            return;
          }
          if (!Object.keys(boards).length) {
            if (loadingArchive) return;
            loadingArchive = true;
            sub.textContent = "No live daily game · showing latest game";
            fetchLastGame().then(function(g){
              loadingArchive = false;
              if(!g){ mount(); return; }
              processGames([g], true);
            }).catch(function(){ loadingArchive = false; mount(); });
            return;
          }
          // has live boards but API returned empty now - clear them and show archive
          Object.keys(boards).forEach(function(k){ delete boards[k]; });
          if (loadingArchive) return;
          loadingArchive = true;
          fetchLastGame().then(function(g){
            loadingArchive = false;
            if(!g){ mount(); return; }
            processGames([g], true);
          }).catch(function(){ loadingArchive = false; mount(); });
          return;
        }

        processGames(games, false);
      });
    }

    function processGames(games, isArchive){
      var seen={};
      games.forEach(function(g){
        var url=g.url||""; if(!url) return; seen[url]=true;
        var st = boards[url];
        var info = enrichGame(g);
        var states = info.states;
        if(g._evalPct==null && st && st.game && st.game._evalPct!=null){ g._evalPct=st.game._evalPct; g._evalLabel=st.game._evalLabel; }

        if(!st){
          boards[url] = { game:g, states:states, idx: states.length-1, archive: !!isArchive };
          st = boards[url];
          scheduleEval(st);
        } else {
          var wasAtEnd = st.idx >= st.states.length-1;
          st.game = g;
          st.states = states;
          st.archive = !!isArchive;
          if(wasAtEnd) st.idx = states.length-1;
          if(st.idx > st.states.length-1) st.idx = st.states.length-1;
        }
      });
      if(!isArchive){ Object.keys(boards).forEach(function(k){ if(!seen[k]) delete boards[k]; }); }
      mount();
      Object.keys(boards).forEach(function(k){ scheduleEval(boards[k]); });
    }

    fetchGames();
    setInterval(fetchGames, 5000);
  });
})();
