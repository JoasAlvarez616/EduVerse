// src/core/organico.js
// ═══════════════════════════════════════════════════════
// 🌿 DEFORMADOR ORGÁNICO — rompe la perfección geométrica
// ═══════════════════════════════════════════════════════
import * as THREE from 'three';
import { fbm } from './Noise.js';

/**
 * Deforma una geometría desplazando sus vértices a lo largo de su normal.
 * @param {THREE.BufferGeometry} geometry
 * @param {number} amplitud  Intensidad del desplazamiento (0.01 - 0.2)
 * @param {number} escala    Frecuencia del ruido (1.5 - 8.0)
 * @param {number} semilla   Offset aleatorio para variar entre organelos
 */
export function hacerOrganico(geometry, amplitud = 0.08, escala = 2.5, semilla = 0) {
    const pos = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    if (!pos || !normal) return geometry;

    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        n.fromBufferAttribute(normal, i);

        const r = fbm(
            v.x * escala + semilla,
            v.y * escala + semilla * 1.3,
            v.z * escala + semilla * 0.7,
            3
        );

        const desplazamiento = (r - 0.5) * 2 * amplitud;
        v.addScaledVector(n, desplazamiento);
        pos.setXYZ(i, v.x, v.y, v.z);
    }

    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    return geometry;
}

/**
 * Crea un Shape 2D orgánico con ondulaciones múltiples.
 */
export function crearShapeOrganico(radio, opciones = {}) {
    const {
        picos = 5,
        amplitud = 0.04,
        numPts = 180,
        semilla = 0,
        estirarX = 1,
        estirarY = 1
    } = opciones;

    const shape = new THREE.Shape();
    for (let i = 0; i <= numPts; i++) {
        const a = (i / numPts) * Math.PI * 2;
        const ond = 1
            + Math.sin(a * picos + semilla) * amplitud
            + Math.cos(a * (picos * 0.6) + semilla * 2.1) * amplitud * 0.6
            + Math.sin(a * (picos * 1.4) + semilla * 0.5) * amplitud * 0.3;
        const x = Math.cos(a) * radio * ond * estirarX;
        const y = Math.sin(a) * radio * ond * estirarY;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
}

/**
 * Crea una geometría de tubo curvado (para cromatina, crestas, etc.)
 */
export function crearTuboCurvado(puntos, radio = 0.02, segmentos = 20) {
    const curva = new THREE.CatmullRomCurve3(puntos);
    return new THREE.TubeGeometry(curva, segmentos, radio, 6, false);
}