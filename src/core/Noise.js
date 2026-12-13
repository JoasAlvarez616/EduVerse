// src/core/noise.js
// ═══════════════════════════════════════════════════════
// 🎲 VALUE NOISE 3D — sin dependencias, determinista
// ═══════════════════════════════════════════════════════

const _hash = (i, j, k) => {
    let n = i * 374761393 + j * 668265263 + k * 1274126177;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
};

export function noise3D(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = x - ix, fy = y - iy, fz = z - iz;

    // Interpolación suave (smoothstep)
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);

    const c000 = _hash(ix, iy, iz);
    const c100 = _hash(ix + 1, iy, iz);
    const c010 = _hash(ix, iy + 1, iz);
    const c110 = _hash(ix + 1, iy + 1, iz);
    const c001 = _hash(ix, iy, iz + 1);
    const c101 = _hash(ix + 1, iy, iz + 1);
    const c011 = _hash(ix, iy + 1, iz + 1);
    const c111 = _hash(ix + 1, iy + 1, iz + 1);

    const x00 = c000 * (1 - ux) + c100 * ux;
    const x10 = c010 * (1 - ux) + c110 * ux;
    const x01 = c001 * (1 - ux) + c101 * ux;
    const x11 = c011 * (1 - ux) + c111 * ux;

    const y0 = x00 * (1 - uy) + x10 * uy;
    const y1 = x01 * (1 - uy) + x11 * uy;

    return y0 * (1 - uz) + y1 * uz;
}

// Ruido fractal con varias octavas (más detalle natural)
export function fbm(x, y, z, octavas = 3) {
    let valor = 0, amplitud = 0.5, frecuencia = 1;
    for (let i = 0; i < octavas; i++) {
        valor += noise3D(x * frecuencia, y * frecuencia, z * frecuencia) * amplitud;
        frecuencia *= 2.03;
        amplitud *= 0.5;
    }
    return valor;
}

// Aleatorio con semilla determinista (para reproducibilidad)
export function randSemilla(semilla) {
    let s = semilla * 9301 + 49297;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}