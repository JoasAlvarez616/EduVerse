import * as THREE from 'three';
import { Engine } from '../../../../src/core/Engine.js';
import { Geologia } from './Geologia.js';
import { CAPAS_TIERRA } from './datos.js';
import { ModalManager } from '../../../../src/ui/ModalManager.js';

const engine = new Engine();
// Anula por completo el zoom automático de Engine.js para no mover la cámara
engine.zoomAObjeto = () => {};
engine.restaurarZoom = () => {};

const geologia = new Geologia();

const portal = document.getElementById('portal-lanzamiento');
const btnLanzamiento = document.getElementById('btn-lanzamiento');
const experiencia = document.getElementById('experiencia-3d');

function mostrarFichaYCapa(capa) {
    if (!capa) return;

    ModalManager.mostrar({
        titulo: capa.nombre,
        descripcion: capa.descripcion,
        datoCurioso: capa.datoCurioso || ''
    });

    const tituloEl = document.getElementById('geologia-titulo');
    const resumenEl = document.getElementById('geologia-resumen');
    const panelDatos = document.getElementById('datos-cientificos-capa');

    if (tituloEl) tituloEl.textContent = capa.nombre;
    if (resumenEl && capa.resumenCorto) resumenEl.textContent = capa.resumenCorto;

    if (panelDatos && capa.profundidad) {
        panelDatos.classList.remove('oculto');
        const elProf = document.getElementById('dato-profundidad');
        const elTemp = document.getElementById('dato-temperatura');
        const elEst = document.getElementById('dato-estado');
        const elComp = document.getElementById('dato-composicion');

        if (elProf) elProf.textContent = capa.profundidad;
        if (elTemp) elTemp.textContent = capa.temperatura;
        if (elEst) elEst.textContent = capa.estado;
        if (elComp) elComp.textContent = capa.composicion;
    }
}

function configurarClicDirecto3D() {
    const domElement = engine.renderer?.domElement || document.querySelector('canvas');
    if (!domElement || !engine.camera) return;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let inicioX = 0;
    let inicioY = 0;

    domElement.addEventListener('pointerdown', (e) => {
        inicioX = e.clientX;
        inicioY = e.clientY;
    });

    // Se usa 'click' (nunca 'pointerup') para evitar que el clic posterior cierre el modal recién abierto
    domElement.addEventListener('click', (e) => {
        if (Math.hypot(e.clientX - inicioX, e.clientY - inicioY) > 6) return;

        const rect = domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, engine.camera);
        const impactos = raycaster.intersectObjects(geologia.getClickableObjects(), false);

        if (impactos.length > 0 && impactos[0].object?.userData?.nombre) {
            e.stopPropagation();
            mostrarFichaYCapa(impactos[0].object.userData);
        }
    });
}

function iniciarGeologia() {
    if (portal) portal.classList.add('oculto');
    if (experiencia) experiencia.classList.add('visible');

    engine.cargarModulo(geologia);

    // Sobrescribe directamente en la instancia después de cargar el módulo
    geologia.onObjectClick = (objeto) => {
        if (objeto?.userData?.nombre) {
            mostrarFichaYCapa(objeto.userData);
        }
    };

    configurarClicDirecto3D();
    configurarEtiquetasCapas();
    configurarBotonesControl();
}

if (btnLanzamiento) {
    btnLanzamiento.addEventListener('click', iniciarGeologia);
} else {
    iniciarGeologia();
}

function configurarEtiquetasCapas() {
    const contenedor = document.getElementById('etiquetas-capas');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    CAPAS_TIERRA.forEach(capa => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'etiqueta-capa';
        btn.style.setProperty('--tag-color', capa.colorHex);
        btn.innerHTML = `<span class="punto"></span><span>${capa.etiqueta}</span>`;

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            mostrarFichaYCapa(capa);
        });

        contenedor.appendChild(btn);
    });
}

function configurarBotonesControl() {
    const btnSeparar = document.getElementById('btn-separar-capas');
    const textoSeparar = document.getElementById('texto-separar');
    const iconoSeparar = document.getElementById('icono-separar');

    if (btnSeparar) {
        btnSeparar.addEventListener('click', (e) => {
            e.stopPropagation();
            const separadas = geologia.alternarSeparacionCapas();
            btnSeparar.classList.toggle('activo', separadas);
            if (textoSeparar) textoSeparar.textContent = separadas ? 'Unir capas' : 'Separar capas';
            if (iconoSeparar) iconoSeparar.textContent = separadas ? '🌍' : '🧩';
        });
    }

    const btnRotar = document.getElementById('btn-rotar');
    const textoRotar = document.getElementById('texto-rotar');

    if (btnRotar) {
        btnRotar.addEventListener('click', (e) => {
            e.stopPropagation();
            const activa = geologia.alternarRotacion();
            btnRotar.classList.toggle('activo', activa);
            if (textoRotar) textoRotar.textContent = activa ? 'Giro suave' : 'Giro pausado';
        });
    }
}

const tooltip = document.createElement('div');
tooltip.style.cssText = `
    position: fixed;
    background: rgba(12, 10, 9, 0.9);
    backdrop-filter: blur(8px);
    color: #fdba74;
    padding: 5px 14px;
    border-radius: 12px;
    font-family: 'Fredoka', sans-serif;
    font-size: 13px;
    font-weight: 500;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.15s;
    border: 1px solid rgba(251, 146, 60, 0.35);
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

function cerrarModal() {
    ModalManager.cerrar();
}

document.addEventListener('DOMContentLoaded', () => {
    const btnCerrar = document.getElementById('modal-cerrar');
    const modal = document.getElementById('modal-info');

    if (btnCerrar) btnCerrar.addEventListener('click', cerrarModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) cerrarModal();
        });
    }
});

document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'Escape') {
        cerrarModal();
    } else if (e.key === ' ') {
        e.preventDefault();
        document.getElementById('btn-rotar')?.click();
    }
});