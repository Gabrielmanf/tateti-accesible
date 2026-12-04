// Sintetizador de audio con Web Audio API para simular tonos limpios estilo Windows
let audioCtx = null;

function obtenerAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function reproducirSonido(tipo) {
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  const agora = ctx.currentTime;

  if (tipo === 'clic') {
    // Tono corto y sutil al marcar casilla
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, agora); // La4
    gain.gain.setValueAtTime(0.15, agora);
    gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(agora);
    osc.stop(agora + 0.08);
  } else if (tipo === 'ganar') {
    // Acorde alegre estilo Windows (tada / notification)
    const frecuencias = [523.25, 659.25, 783.99, 1046.50]; // Do, Mi, Sol, Do (octava superior)
    frecuencias.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, agora + i * 0.08);
      gain.gain.setValueAtTime(0.2, agora + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + i * 0.08 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(agora + i * 0.08);
      osc.stop(agora + i * 0.08 + 0.3);
    });
  } else if (tipo === 'empate') {
    // Tono descendente sutil
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, agora);
    osc.frequency.linearRampToValueAtTime(150, agora + 0.25);
    gain.gain.setValueAtTime(0.1, agora);
    gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(agora);
    osc.stop(agora + 0.25);
  }
}
const estadoEl = document.getElementById('estado');
const celdas = Array.from(document.querySelectorAll('[role="gridcell"]'));
const textoModoEl = document.getElementById('texto-modo');
const btnCpu = document.getElementById('modo-cpu');
const btn2p = document.getElementById('modo-2p');
const btnReiniciar = document.getElementById('reiniciar');

const COMBINACIONES_GANADORAS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

let tablero = Array(9).fill('');
let turno = 'X';
let juegoActivo = true;
let contraCpu = false;

function etiquetaCelda(index, valor) {
  const fila = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  return `Fila ${fila}, Columna ${col}: ${valor || 'vacía'}`;
}

function verificarResultado() {
  for (const [a, b, c] of COMBINACIONES_GANADORAS) {
    if (tablero[a] && tablero[a] === tablero[b] && tablero[a] === tablero[c]) {
      return tablero[a];
    }
  }
  return tablero.includes('') ? null : 'empate';
}

function finalizarJuego(resultado) {
  juegoActivo = false;
  celdas.forEach((celda) => celda.setAttribute('aria-disabled', 'true'));
  
  if (resultado === 'empate') {
    estadoEl.textContent = '¡Empate!';
    reproducirSonido('empate');
  } else {
    estadoEl.textContent = `¡Ganó ${resultado}!`;
    reproducirSonido('ganar');
  }
}

function realizarJugada(index) {
  if (!juegoActivo || tablero[index] !== '') return;

  tablero[index] = turno;
  const celda = celdas[index];
  celda.textContent = turno;
  celda.setAttribute('aria-label', etiquetaCelda(index, turno));
  celda.setAttribute('aria-disabled', 'true');
  reproducirSonido('clic');

  const resultado = verificarResultado();
  if (resultado) {
    finalizarJuego(resultado);
    return;
  }

  const casillasVacias = tablero.filter(v => v === '').length;
  const textoVacias = casillasVacias === 1 ? 'Queda 1 casilla vacía' : `Quedan ${casillasVacias} casillas vacías`;

  turno = turno === 'X' ? 'O' : 'X';
  estadoEl.textContent = `Turno de ${turno}. ${textoVacias}.`;

  if (contraCpu && turno === 'O' && juegoActivo) {
    setTimeout(jugadaCpu, 300);
  }
}

function jugadaCpu() {
  const libres = tablero
    .map((v, i) => (v === '' ? i : null))
    .filter((i) => i !== null);
  if (!libres.length || !juegoActivo) return;

  const eleccion = libres[Math.floor(Math.random() * libres.length)];
  realizarJugada(eleccion);
}

function moverFoco(nuevoIndex) {
  celdas.forEach((c, i) => (c.tabIndex = i === nuevoIndex ? 0 : -1));
  celdas[nuevoIndex].focus();
}

celdas.forEach((celda, index) => {
  celda.addEventListener('click', () => realizarJugada(index));

  celda.addEventListener('keydown', (e) => {
    const fila = Math.floor(index / 3);
    const col = index % 3;
    let destino = null;

    if (e.key === 'ArrowRight') destino = fila * 3 + ((col + 1) % 3);
    if (e.key === 'ArrowLeft') destino = fila * 3 + ((col + 2) % 3);
    if (e.key === 'ArrowDown') destino = ((fila + 1) % 3) * 3 + col;
    if (e.key === 'ArrowUp') destino = ((fila + 2) % 3) * 3 + col;

    if (destino !== null) {
      e.preventDefault();
      moverFoco(destino);
    }
  });
});

function reiniciar() {
  tablero = Array(9).fill('');
  turno = 'X';
  juegoActivo = true;
  estadoEl.textContent = 'Turno de X. Partida nueva.';

  celdas.forEach((celda, i) => {
    celda.textContent = '';
    celda.disabled = false;
    celda.removeAttribute('aria-disabled');
    celda.tabIndex = i === 0 ? 0 : -1;
    celda.setAttribute('aria-label', etiquetaCelda(i, ''));
  });
}

btnCpu.addEventListener('click', () => {
  contraCpu = true;
  btnCpu.setAttribute('aria-pressed', 'true');
  btn2p.setAttribute('aria-pressed', 'false');
  if (textoModoEl) {
    textoModoEl.textContent = 'Modo actual: Contra la computadora';
  }
  reiniciar();
});

btn2p.addEventListener('click', () => {
  contraCpu = false;
  btn2p.setAttribute('aria-pressed', 'true');
  btnCpu.setAttribute('aria-pressed', 'false');
  if (textoModoEl) {
    textoModoEl.textContent = 'Modo actual: Dos jugadores en el mismo teclado';
  }
  reiniciar();
});

btnReiniciar.addEventListener('click', reiniciar);