/* Chess.com live/current games (Life section) */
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

    function gameId(url){ var m = String(url||"").match(/\/(\d+)(?:\?|$)/); return m ? m[1] : ""; }
    function nameFrom(ref){ return String(ref||"").split("/").pop() || "player"; }

    function render(games, online){
      var key = JSON.stringify({ g: games.map(function(g){ return g.url + "|" + g.last_activity; }), o: !!online });
      if (key === lastKey) return;
      lastKey = key;

      var status = online ? "Online now on Chess.com" : "Not playing right now";
      if (games.length) {
        sub.textContent = games.length + " game" + (games.length===1?"":"s") + " in progress · updates every 5s";
      } else {
        sub.textContent = status + " · checks every 5s";
      }

      if (!games.length) {
        grid.innerHTML =
          '<div class="chess-empty">' +
            '<p style="margin:0 0 10px 0;">' + (online ? 'Online now. No public daily game board available at the moment.' : 'No live game detected right now.') + '</p>' +
            '<a class="chess-card__link" href="https://www.chess.com/member/' + esc(user) + '" target="_blank" rel="noopener noreferrer">Open Chess.com profile ↗</a>' +
            ' <span style="color:#555"> · </span> ' +
            '<a class="chess-card__link" href="https://www.chess.com/member/' + esc(user) + '/games" target="_blank" rel="noopener noreferrer">Watch games ↗</a>' +
          '</div>';
        return;
      }

      grid.innerHTML = games.map(function(g){
        var id = gameId(g.url);
        var white = nameFrom(g.white);
        var black = nameFrom(g.black);
        var meWhite = white.toLowerCase() === user.toLowerCase();
        var opp = meWhite ? black : white;
        var turn = (g.turn === "white" && meWhite) || (g.turn === "black" && !meWhite) ? "Your move" : "Their move";
        var tc = (g.time_class || "chess").toUpperCase();
        var board = id ? '<div class="chess-card__board"><iframe title="Chess game" loading="lazy" src="https://www.chess.com/emboard?id=' + esc(id) + '"></iframe></div>' : '';
        return '<article class="chess-card">' +
          '<div class="chess-card__top">' +
            '<div>' +
              '<p class="chess-card__name">vs ' + esc(opp) + '</p>' +
              '<p class="chess-card__meta">' + esc(tc) + ' · ' + esc(turn) + '</p>' +
            '</div>' +
            '<span class="chess-card__dot" aria-hidden="true"></span>' +
          '</div>' +
          board +
          '<div class="chess-card__foot">' +
            '<span class="chess-card__meta">' + esc(meWhite ? "You play white" : "You play black") + '</span>' +
            '<a class="chess-card__link" href="' + esc(g.url) + '" target="_blank" rel="noopener noreferrer">Watch on Chess.com ↗</a>' +
          '</div>' +
        '</article>';
      }).join("");
    }

    function fetchGames(){
      var gamesP = fetch("https://api.chess.com/pub/player/" + encodeURIComponent(user) + "/games", { cache: "no-store" })
        .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function(d){ return (d && d.games) ? d.games : []; })
        .catch(function(){ return null; });

      var profileP = fetch("https://api.chess.com/pub/player/" + encodeURIComponent(user), { cache: "no-store" })
        .then(function(r){ if(!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function(p){
          var last = Number(p && p.last_online || 0) * 1000;
          return last && (Date.now() - last) < 5 * 60 * 1000;
        })
        .catch(function(){ return false; });

      Promise.all([gamesP, profileP]).then(function(res){
        var games = res[0];
        var online = !!res[1];
        if (games === null) {
          if (!lastKey) {
            grid.innerHTML = '<div class="chess-empty">Could not load live games right now. <a class="chess-card__link" href="https://www.chess.com/member/' + esc(user) + '" target="_blank" rel="noopener noreferrer">Open Chess.com ↗</a></div>';
            sub.textContent = "Live status unavailable";
          }
          return;
        }
        render(games, online);
      });
    }

    fetchGames();
    setInterval(fetchGames, 5000);
  });
})();
