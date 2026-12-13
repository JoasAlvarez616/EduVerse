import * as THREE from 'three';

export function crearIluminacionCuantica(scene) {
    const ambiente = new THREE.AmbientLight(0x38bdf8, 0.55);
    scene.add(ambiente);

    const clave = new THREE.DirectionalLight(0xffffff, 1.35);
    clave.position.set(22, 28, 32);
    scene.add(clave);

    const rellenoTeal = new THREE.DirectionalLight(0x2dd4bf, 0.45);
    rellenoTeal.position.set(-24, -10, 20);
    scene.add(rellenoTeal);

    const contraLuzVioleta = new THREE.DirectionalLight(0x818cf8, 0.5);
    contraLuzVioleta.position.set(-18, 16, -28);
    scene.add(contraLuzVioleta);

    return [ambiente, clave, rellenoTeal, contraLuzVioleta];
}

export function crearEntornoCuantico(scene) {
    // Niebla profunda de laboratorio subatómico (elimina sensación de espacio abierto)
    scene.fog = new THREE.FogExp2(0x040914, 0.014);

    const grupoEntorno = new THREE.Group();

    // 1. Mallas ondulatorias cuánticas (suelo y techo)
    const crearMallaOndulatoria = (posY, colorHex, opacidad) => {
        const geo = new THREE.PlaneGeometry(96, 96, 36, 36);
        geo.rotateX(-Math.PI / 2);

        const pos = geo.attributes.position;
        const baseY = new Float32Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
            baseY[i] = pos.getY(i);
        }
        geo.userData.baseY = baseY;

        const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            wireframe: true,
            transparent: true,
            opacity: opacidad,
            depthWrite: false
        });

        const malla = new THREE.Mesh(geo, mat);
        malla.position.y = posY;
        return malla;
    };

    const mallaInferior = crearMallaOndulatoria(-14, 0x2dd4bf, 0.14);
    const mallaSuperior = crearMallaOndulatoria(16, 0x6366f1, 0.09);
    grupoEntorno.add(mallaInferior, mallaSuperior);

    // 2. Anillos holográficos de medición en el plano base
    [7, 13, 20].forEach((radio, idx) => {
        const puntos = [];
        const seg = 96;
        for (let i = 0; i <= seg; i++) {
            const a = (i / seg) * Math.PI * 2;
            puntos.push(new THREE.Vector3(Math.cos(a) * radio, -13.8, Math.sin(a) * radio));
        }
        const geoAnillo = new THREE.BufferGeometry().setFromPoints(puntos);
        const matAnillo = new THREE.LineBasicMaterial({
            color: idx === 1 ? 0x2dd4bf : 0x38bdf8,
            transparent: true,
            opacity: 0.22 - idx * 0.04,
            depthWrite: false
        });
        grupoEntorno.add(new THREE.Line(geoAnillo, matAnillo));
    });

    // 3. Partículas bokeh suaves de campo energético (pocas, grandes y difusas, no estrellas)
    const cantidadBokeh = 260;
    const geoBokeh = new THREE.BufferGeometry();
    const posBokeh = new Float32Array(cantidadBokeh * 3);
    const colBokeh = new Float32Array(cantidadBokeh * 3);

    const tonos = [
        new THREE.Color(0x2dd4bf),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0xa78bfa)
    ];

    for (let i = 0; i < cantidadBokeh; i++) {
        const idx = i * 3;
        posBokeh[idx] = (Math.random() - 0.5) * 75;
        posBokeh[idx + 1] = -12 + Math.random() * 26;
        posBokeh[idx + 2] = (Math.random() - 0.5) * 75;

        const c = tonos[i % tonos.length];
        colBokeh[idx] = c.r;
        colBokeh[idx + 1] = c.g;
        colBokeh[idx + 2] = c.b;
    }

    geoBokeh.setAttribute('position', new THREE.BufferAttribute(posBokeh, 3));
    geoBokeh.setAttribute('color', new THREE.BufferAttribute(colBokeh, 3));

    const canvasBokeh = document.createElement('canvas');
    canvasBokeh.width = 64;
    canvasBokeh.height = 64;
    const ctx = canvasBokeh.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.15)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const matBokeh = new THREE.PointsMaterial({
        size: 2.2,
        map: new THREE.CanvasTexture(canvasBokeh),
        vertexColors: true,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const campoBokeh = new THREE.Points(geoBokeh, matBokeh);
    grupoEntorno.add(campoBokeh);

    scene.add(grupoEntorno);

    // Función de animación de onda cuántica
    const actualizarOndas = (tiempo) => {
        [mallaInferior, mallaSuperior].forEach((malla, mIdx) => {
            const pos = malla.geometry.attributes.position;
            const dir = mIdx === 0 ? 1 : -1;
            for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const z = pos.getZ(i);
                const dist = Math.sqrt(x * x + z * z);
                const onda = Math.sin(dist * 0.28 - tiempo * 1.4 * dir) * 0.65;
                pos.setY(i, onda);
            }
            pos.needsUpdate = true;
        });
        campoBokeh.rotation.y += 0.0005;
    };

    return { grupoEntorno, actualizarOndas };
}

export function crearTexturaGlow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(45, 212, 191, 0.85)');
    grad.addColorStop(0.6, 'rgba(45, 212, 191, 0.25)');
    grad.addColorStop(1, 'rgba(45, 212, 191, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
}