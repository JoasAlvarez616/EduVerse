import * as THREE from 'three';

export function crearIluminacionGeologica(scene) {
    const ambiente = new THREE.AmbientLight(0xe2e8f0, 0.72);
    scene.add(ambiente);

    // Luz solar principal
    const solClave = new THREE.DirectionalLight(0xfffbeb, 2.0);
    solClave.position.set(-22, 24, -26);
    scene.add(solClave);

    // Luz cálida interna desde el corte transversal
    const luzMagma = new THREE.PointLight(0xffb703, 2.2, 55);
    luzMagma.position.set(-6, 1.5, -6);
    scene.add(luzMagma);

    // Luz de contorno fría para recortar la silueta del planeta contra el fondo negro
    const contraLuz = new THREE.DirectionalLight(0x38bdf8, 0.85);
    contraLuz.position.set(24, -10, 24);
    scene.add(contraLuz);

    return [ambiente, solClave, luzMagma, contraLuz];
}

export function crearEntornoGeologico(scene) {
    const grupo = new THREE.Group();
    const esMovil = window.innerWidth < 768;

    const canvasEstrella = document.createElement('canvas');
    canvasEstrella.width = 64;
    canvasEstrella.height = 64;
    const ctx = canvasEstrella.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const texEstrella = new THREE.CanvasTexture(canvasEstrella);

    // Campo limpio de estrellas lejanas (sin nebulosa)
    const numEstrellas = esMovil ? 1800 : 3800;
    const geoEstrellas = new THREE.BufferGeometry();
    const posEstrellas = new Float32Array(numEstrellas * 3);
    const colEstrellas = new Float32Array(numEstrellas * 3);

    const paletaEstelar = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xe0f2fe),
        new THREE.Color(0xbae6fd),
        new THREE.Color(0xfef3c7),
        new THREE.Color(0xfde68a)
    ];

    for (let i = 0; i < numEstrellas; i++) {
        const idx = i * 3;
        const radio = 115 + Math.random() * 190;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        posEstrellas[idx] = radio * Math.sin(phi) * Math.cos(theta);
        posEstrellas[idx + 1] = radio * Math.sin(phi) * Math.sin(theta);
        posEstrellas[idx + 2] = radio * Math.cos(phi);

        const c = paletaEstelar[Math.floor(Math.random() * paletaEstelar.length)];
        const brillo = 0.5 + Math.random() * 0.5;
        colEstrellas[idx] = c.r * brillo;
        colEstrellas[idx + 1] = c.g * brillo;
        colEstrellas[idx + 2] = c.b * brillo;
    }

    geoEstrellas.setAttribute('position', new THREE.BufferAttribute(posEstrellas, 3));
    geoEstrellas.setAttribute('color', new THREE.BufferAttribute(colEstrellas, 3));

    const matEstrellas = new THREE.PointsMaterial({
        size: 1.65,
        map: texEstrella,
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const estrellas = new THREE.Points(geoEstrellas, matEstrellas);
    grupo.add(estrellas);

    scene.add(grupo);

    const actualizar = () => {
        estrellas.rotation.y += 0.00018;
    };

    return { grupo, actualizar };
}

// ─── Ruido periódico sin costuras (Tileable fBm) ───
function crearRuidoPeriodico(semilla) {
    const wrap = (v, periodo) => ((v % periodo) + periodo) % periodo;

    const hash = (ix, iy, periodo) => {
        const wx = wrap(ix, periodo);
        const wy = wrap(iy, periodo);
        const n = Math.sin(wx * 127.1 + wy * 311.7 + semilla * 74.7) * 43758.5453123;
        return n - Math.floor(n);
    };

    const noise2D = (x, y, periodo) => {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const fx = x - ix;
        const fy = y - iy;

        const ux = fx * fx * (3.0 - 2.0 * fx);
        const uy = fy * fy * (3.0 - 2.0 * fy);

        const a = hash(ix, iy, periodo);
        const b = hash(ix + 1, iy, periodo);
        const c = hash(ix, iy + 1, periodo);
        const d = hash(ix + 1, iy + 1, periodo);

        return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };

    return (u, v, baseFreq = 6, octavas = 4) => {
        let valor = 0;
        let amplitud = 0.5;
        let freq = baseFreq;
        let maxAmp = 0;

        for (let o = 0; o < octavas; o++) {
            valor += noise2D(u * freq, v * freq, freq) * amplitud;
            maxAmp += amplitud;
            amplitud *= 0.5;
            freq *= 2;
        }
        return valor / maxAmp;
    };
}

function mezclarColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    return [
        c1[0] + (c2[0] - c1[0]) * k,
        c1[1] + (c2[1] - c1[1]) * k,
        c1[2] + (c2[2] - c1[2]) * k
    ];
}

export function crearTexturasCapaGeologica(tipo) {
    const size = 384;
    const canvasColor = document.createElement('canvas');
    canvasColor.width = size;
    canvasColor.height = size;
    const ctx = canvasColor.getContext('2d');
    const imgColor = ctx.createImageData(size, size);

    const canvasEmissive = document.createElement('canvas');
    canvasEmissive.width = size;
    canvasEmissive.height = size;
    const ctxEmissive = canvasEmissive.getContext('2d');
    const imgEmissive = ctxEmissive.createImageData(size, size);

    const canvasBump = document.createElement('canvas');
    canvasBump.width = size;
    canvasBump.height = size;
    const ctxBump = canvasBump.getContext('2d');
    const imgBump = ctxBump.createImageData(size, size);

    const semillas = { corteza: 11, manto: 29, 'nucleo-externo': 53, 'nucleo-interno': 89 };
    const fbm = crearRuidoPeriodico(semillas[tipo] || 17);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const u = x / size;
            const v = y / size;

            let rgb = [150, 140, 130];
            let emi = [0, 0, 0];
            let altura = 0.5;

            if (tipo === 'corteza') {
                const grano = fbm(u, v, 14, 4);
                const veta = Math.abs(fbm(u + 0.35, v + 0.65, 8, 3) - 0.5) * 2;
                const mezcla = grano * 0.72 + (1 - veta) * 0.28;

                rgb = mezclarColor([118, 86, 68], [218, 192, 166], mezcla);
                altura = 0.2 + mezcla * 0.8;
            } else if (tipo === 'manto') {
                const flujo = fbm(u, v, 4, 4);
                const celula = fbm(u + flujo * 0.28, v - flujo * 0.28, 6, 4);
                const detalle = fbm(u * 2, v * 2, 12, 3);

                const distGrieta = Math.abs(celula - 0.5);
                const canalLava = Math.pow(Math.max(0, 1 - distGrieta * 6.8), 1.65);
                const calorSecundario = Math.pow(Math.max(0, 1 - distGrieta * 3.4), 2.0) * 0.55;
                const intensidadLava = Math.min(1, canalLava + calorSecundario * detalle);

                const rocaCaliente = mezclarColor([155, 36, 16], [234, 88, 12], celula);
                const lavaColor = mezclarColor([251, 146, 36], [254, 249, 195], canalLava);

                rgb = mezclarColor(rocaCaliente, lavaColor, intensidadLava);
                emi = mezclarColor([45, 10, 2], [255, 200, 65], Math.pow(intensidadLava, 1.2));
                altura = 0.25 + (1 - canalLava) * 0.55 + detalle * 0.2;
            } else if (tipo === 'nucleo-externo') {
                const remolino1 = fbm(u, v, 4, 4);
                const remolino2 = fbm(u + remolino1 * 0.4, v - remolino1 * 0.3, 8, 3);
                const corriente = remolino1 * 0.52 + remolino2 * 0.48;
                const cresta = Math.pow(Math.max(0, corriente - 0.35) / 0.65, 1.25);

                const metalBase = mezclarColor([217, 119, 6], [250, 204, 21], corriente);
                const metalIncandescente = [254, 252, 232];

                rgb = mezclarColor(metalBase, metalIncandescente, cresta * 0.92);
                emi = mezclarColor([120, 60, 6], [255, 235, 130], cresta);
                altura = 0.35 + corriente * 0.5;
            } else {
                const cristal = fbm(u, v, 14, 4);
                rgb = mezclarColor([250, 204, 21], [255, 255, 240], cristal);
                emi = mezclarColor([220, 145, 20], [255, 250, 205], cristal);
                altura = 0.35 + cristal * 0.65;
            }

            imgColor.data[idx] = Math.round(rgb[0]);
            imgColor.data[idx + 1] = Math.round(rgb[1]);
            imgColor.data[idx + 2] = Math.round(rgb[2]);
            imgColor.data[idx + 3] = 255;

            imgEmissive.data[idx] = Math.round(emi[0]);
            imgEmissive.data[idx + 1] = Math.round(emi[1]);
            imgEmissive.data[idx + 2] = Math.round(emi[2]);
            imgEmissive.data[idx + 3] = 255;

            const bVal = Math.round(Math.max(0, Math.min(255, altura * 255)));
            imgBump.data[idx] = bVal;
            imgBump.data[idx + 1] = bVal;
            imgBump.data[idx + 2] = bVal;
            imgBump.data[idx + 3] = 255;
        }
    }

    ctx.putImageData(imgColor, 0, 0);
    ctxEmissive.putImageData(imgEmissive, 0, 0);
    ctxBump.putImageData(imgBump, 0, 0);

    const configurarTex = (canvas, esSRGB) => {
        const tex = new THREE.CanvasTexture(canvas);
        if (esSRGB) tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
    };

    return {
        map: configurarTex(canvasColor, true),
        emissiveMap: configurarTex(canvasEmissive, true),
        bumpMap: configurarTex(canvasBump, false)
    };
}

export function crearTexturaGlow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.32, 'rgba(254, 240, 138, 0.72)');
    grad.addColorStop(0.65, 'rgba(251, 146, 60, 0.24)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
}