// Brinca POA — snippet Tailwind (v3)
module.exports = { theme: { extend: {
  colors:{ cream:'#FFF8E7', parkgreen:'#22C55E', lime:'#8AC926', sunyellow:'#FFB703', sunorange:'#FF8500', skyblue:'#00BBF9', coral:'#FF5A76', pink:'#F15BB5', purple:'#9B5DE5', ink:'#1E1B4B', muted:'#6B7280' },
  fontFamily:{ display:['Fredoka','sans-serif'], sans:['"Plus Jakarta Sans"','sans-serif'] },
  borderRadius:{ card:'26px', input:'16px' },
  boxShadow:{ card:'0 12px 30px -10px rgba(155,93,229,.22),0 6px 16px -6px rgba(241,91,181,.16)', float:'0 20px 42px -12px rgba(155,93,229,.35)' },
  keyframes:{ floatSlow:{'0%,100%':{transform:'translateY(0) rotate(-2deg)'},'50%':{transform:'translateY(-9px) rotate(2deg)'}} },
  animation:{ floatSlow:'floatSlow 4s ease-in-out infinite' }
}}};
