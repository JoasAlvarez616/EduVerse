import { Engine } from '../../../../src/core/Engine.js';
import { Atomo } from './Atomo.js';
import { MODELOS_ATOMICOS, ETIQUETAS_POR_MODELO } from './datos.js';
import { ModalManager } from '../../../../src/ui/ModalManager.js';

const engine = new Engine();
const atomo = new Atomo();
let ultimoObjetoClickeado = null;

const portal = document.getElementById('portal-lanzamiento');
const btnLanzamiento = document.getElementById('btn-lanzamiento');
const experiencia = document.getElementById('experiencia-3d');

function iniciarAtomo() {
    if (portal) portal.classList.add('oculto');
    if (experiencia) experiencia.classList.add('visible');

    engine.cargarModulo(atomo);
    configurarTimeline();
    actualizarFichaModelo(atomo.modeloActual);

    const originalOnObjectClick = atomo.onObjectClick.bind(atomo);
    atomo.onObjectClick = function (objeto) {
        ultimoObjetoClickeado = objeto;
        originalOnObjectClick(objeto);
    };
}

if (btnLanzamiento) {
    btnLanzamiento.addEventListener('click', iniciarAtomo);
} else {
    iniciarAtomo();
}

function actualizarFichaModelo(modelo) {
    const anioEl = document.getElementById('modelo-anio');
    const cientificoEl = document.getElementById('modelo-cientifico');
    const tituloEl = document.getElementById('modelo-titulo');
    const resumenEl = document.getElementById('modelo-resumen');
    const etiquetasEl = document.getElementById('etiquetas-particulas');

    if (anioEl) anioEl.textContent = modelo.anio;
    if (cientificoEl) cientificoEl.textContent = modelo.cientifico;
    if (tituloEl) tituloEl.textContent = modelo.titulo;
    if (resumenEl) resumenEl.textContent = modelo.resumen;

    if (etiquetasEl) {
        etiquetasEl.innerHTML = '';
        const etiquetas = ETIQUETAS_POR_MODELO[modelo.id] || [];

        etiquetas.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'etiqueta-particula';
            btn.style.setProperty('--tag-color', item.color);
            btn.innerHTML = `<span class="punto"></span><span>${item.texto}</span>`;

            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                ModalManager.mostrar({
                    titulo: item.titulo,
                    descripcion: item.descripcion,
                    datoCurioso: item.datoCurioso || ''
                });
            });

            etiquetasEl.appendChild(btn);
        });
    }
}

function seleccionarModelo(idModelo) {
    const modelo = MODELOS_ATOMICOS.find(m => m.id === idModelo);
    if (!modelo) return;

    cerrarModalYRestaurar();
    atomo.cargarModelo(idModelo);
    actualizarFichaModelo(modelo);

    document.querySelectorAll('.btn-modelo').forEach(btn => {
        btn.classList.toggle('activo', btn.dataset.id === idModelo);
    });
}

function configurarTimeline() {
    const contenedor = document.getElementById('lista-modelos');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    MODELOS_ATOMICOS.forEach(modelo => {
        const btn = document.createElement('button');
        btn.className = 'btn-modelo' + (modelo.id === atomo.modeloActual.id ? ' activo' : '');
        btn.dataset.id = modelo.id;
        btn.innerHTML = `
            <span class="anio">${modelo.anio}</span>
            <span class="nombre">${modelo.cientifico.split(' ').pop()}</span>
        `;

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            seleccionarModelo(modelo.id);
        });

        contenedor.appendChild(btn);
    });
}

// Tooltip flotante
const tooltip = document.createElement('div');
tooltip.style.cssText = `
    position: fixed;
    background: rgba(6, 15, 28, 0.88);
    backdrop-filter: blur(8px);
    color: #5eead4;
    padding: 5px 14px;
    border-radius: 12px;
    font-family: 'Fredoka', sans-serif;
    font-size: 13px;
    font-weight: 500;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.15s;
    border: 1px solid rgba(45, 212, 191, 0.3);
    z-index: 100;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45);
`;
document.body.appendChild(tooltip);

engine.setHoverCallback((nombre, event) => {
    if (nombre) {
        tooltip.textContent = nombre;
        tooltip.style.opacity = '1';
        document.body.style.cursor = 'pointer';
        if (event) {
            tooltip.style.left = (event.clientX + 15) + 'px';
            tooltip.style.top = (event.clientY - 10) + 'px';
        }
    } else {
        tooltip.style.opacity = '0';
        document.body.style.cursor = 'default';
    }
});

function cerrarModalYRestaurar() {
    ModalManager.cerrar();
    if (ultimoObjetoClickeado) {
        engine.reanudarPlaneta(ultimoObjetoClickeado);
        ultimoObjetoClickeado = null;
    }
    engine.camera.position.set(14, 9, 25);
    engine.controls.target.set(0, 0, 0);
    engine.controls.update();
}

document.addEventListener('DOMContentLoaded', () => {
    const btnCerrar = document.getElementById('modal-cerrar');
    const modal = document.getElementById('modal-info');

    if (btnCerrar) btnCerrar.addEventListener('click', cerrarModalYRestaurar);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) cerrarModalYRestaurar();
        });
    }
});

// Navegación con teclado (flechas izquierda/derecha cambian época histórica)
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'Escape') {
        cerrarModalYRestaurar();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idxActual = MODELOS_ATOMICOS.findIndex(m => m.id === atomo.modeloActual.id);
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nuevoIdx = (idxActual + delta + MODELOS_ATOMICOS.length) % MODELOS_ATOMICOS.length;
        seleccionarModelo(MODELOS_ATOMICOS[nuevoIdx].id);
    } else if (e.key === ' ') {
        e.preventDefault();
        atomo.timeScale = atomo.timeScale === 0 ? 1 : 0;
    }
});