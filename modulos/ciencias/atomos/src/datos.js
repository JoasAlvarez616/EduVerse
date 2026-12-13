export const INFO_PARTICULAS = {
    proton: {
        nombre: 'Protón (+)',
        tamano: 0.72,
        color: 0xf43f5e,
        emisivo: 0x4c0519,
        descripcion: 'Son las bolitas rojas con carga positiva (+) que viven en el centro del átomo. ¡Son como la tarjeta de identidad del átomo: según cuántos protones tenga, será oxígeno, hierro u oro!',
        datoCurioso: 'Si un átomo tiene 1 solo protón es Hidrógeno, pero si logras juntar 79 protones... ¡tienes un átomo de Oro puro!'
    },
    neutron: {
        nombre: 'Neutrón (0)',
        tamano: 0.72,
        color: 0x3b82f6,
        emisivo: 0x1d4ed8,
        descripcion: 'Son las bolitas azules que acompañan a los protones en el centro del átomo. No tienen carga eléctrica (son neutros) y ayudan a que el núcleo se mantenga bien unido.',
        datoCurioso: 'Como los protones tienen carga positiva y se empujan entre sí, los neutrones funcionan como un pegamento invisible para que el centro no se desarme.'
    },
    electron: {
        nombre: 'Electrón (-)',
        tamano: 0.42,
        color: 0x2dd4bf,
        emisivo: 0x0f766e,
        descripcion: 'Son partículas súper rápidas y diminutas con carga negativa (-) que giran alrededor del centro. ¡Gracias a ellas los átomos se dan la mano para formar el agua, el aire y todo lo que tocas!',
        datoCurioso: 'Un electrón es tan liviano que necesitarías casi 2,000 electrones para igualar el peso de un solo protón.'
    },
    nube: {
        nombre: 'Nube de Electrones (-)',
        tamano: 4.8,
        color: 0xa78bfa,
        emisivo: 0x5b21b6,
        descripcion: 'En vez de girar en caminos fijos, los electrones se mueven tan rápido alrededor del núcleo que forman una nube mágica (zonas verdes y moradas) donde es más probable encontrarlos.',
        datoCurioso: 'Las zonas verdes cercanas al centro se llaman orbitales "s" (redondos) y los lóbulos morados se llaman orbitales "p" (en forma de mancuerna).'
    }
};

export const ETIQUETAS_POR_MODELO = {
    dalton: [
        {
            texto: 'Esfera indivisible',
            color: '#f59e0b',
            titulo: 'Átomo Indivisible (1803)',
            descripcion: 'En este primer modelo todavía no se conocían protones, neutrones ni electrones: el átomo era una sola pieza maciza.',
            datoCurioso: 'Dalton usaba círculos de madera con distintos símbolos para representar cada elemento.'
        }
    ],
    thomson: [
        {
            texto: 'Esfera positiva (+)',
            color: '#f43f5e',
            titulo: 'Masa Positiva (1904)',
            descripcion: 'Thomson imaginó que casi todo el átomo era una esfera suave cargada de electricidad positiva.',
            datoCurioso: 'Aún no existían los protones como bolitas separadas ni los neutrones.'
        },
        {
            texto: 'Electrón (-)',
            color: '#2dd4bf',
            titulo: INFO_PARTICULAS.electron.nombre,
            descripcion: INFO_PARTICULAS.electron.descripcion,
            datoCurioso: INFO_PARTICULAS.electron.datoCurioso
        }
    ],
    rutherford: [
        {
            texto: 'Protón (+)',
            color: '#f43f5e',
            titulo: INFO_PARTICULAS.proton.nombre,
            descripcion: INFO_PARTICULAS.proton.descripcion,
            datoCurioso: 'En 1911 aún no se descubría el neutrón (apareció en 1932), por eso el núcleo solo muestra carga positiva.'
        },
        {
            texto: 'Electrón (-)',
            color: '#2dd4bf',
            titulo: INFO_PARTICULAS.electron.nombre,
            descripcion: INFO_PARTICULAS.electron.descripcion,
            datoCurioso: INFO_PARTICULAS.electron.datoCurioso
        }
    ],
    bohr: [
        {
            texto: 'Protón (+)',
            color: '#f43f5e',
            titulo: INFO_PARTICULAS.proton.nombre,
            descripcion: INFO_PARTICULAS.proton.descripcion,
            datoCurioso: 'En 1913 el neutrón todavía no se había descubierto, así que el núcleo de Sodio muestra sus 11 protones.'
        },
        {
            texto: 'Electrón (-)',
            color: '#2dd4bf',
            titulo: INFO_PARTICULAS.electron.nombre,
            descripcion: INFO_PARTICULAS.electron.descripcion,
            datoCurioso: INFO_PARTICULAS.electron.datoCurioso
        }
    ],
    schrodinger: [
        {
            texto: 'Protón (+)',
            color: '#f43f5e',
            titulo: INFO_PARTICULAS.proton.nombre,
            descripcion: INFO_PARTICULAS.proton.descripcion,
            datoCurioso: INFO_PARTICULAS.proton.datoCurioso
        },
        {
            texto: 'Neutrón (0)',
            color: '#3b82f6',
            titulo: INFO_PARTICULAS.neutron.nombre,
            descripcion: INFO_PARTICULAS.neutron.descripcion,
            datoCurioso: INFO_PARTICULAS.neutron.datoCurioso
        },
        {
            texto: 'Nube de electrones (-)',
            color: '#a78bfa',
            titulo: INFO_PARTICULAS.nube.nombre,
            descripcion: INFO_PARTICULAS.nube.descripcion,
            datoCurioso: INFO_PARTICULAS.nube.datoCurioso
        }
    ]
};

export const MODELOS_ATOMICOS = [
    {
        id: 'dalton',
        anio: '1803',
        cientifico: 'John Dalton',
        titulo: 'La Canica Indivisible',
        resumen: 'Todo lo que existe está hecho de bolitas diminutas y macizas llamadas átomos, ¡como piezas de Lego invisibles que no se pueden partir!',
        detalleModal: {
            nombre: 'Modelo de Dalton (1803)',
            tamano: 4.2,
            descripcion: 'John Dalton imaginó que toda la materia estaba hecha de esferas sólidas, lisas e indivisibles, como diminutas bolas de billar. Al juntar diferentes bolitas se formaban todas las cosas del universo.',
            datoCurioso: 'La palabra «átomo» viene del griego y significa «que no se puede cortar». En 1803 todavía nadie sabía que había piezas más pequeñas adentro.'
        }
    },
    {
        id: 'thomson',
        anio: '1904',
        cientifico: 'J.J. Thomson',
        titulo: 'El Pastel con Pasas',
        resumen: '¡Sorpresa! El átomo sí tenía piezas adentro: una esfera positiva con electrones negativos girando adentro como pasas en un pastel.',
        detalleModal: {
            nombre: 'Modelo de Thomson (1904)',
            tamano: 5.2,
            descripcion: 'J.J. Thomson descubrió unas partículas diminutas con carga negativa: los electrones. Imaginó el átomo como una esfera suave con carga positiva y los electrones girando adentro en anillos ordenados.',
            datoCurioso: 'Le pusieron el apodo de «budín de pasas» porque recordaba a un postre inglés lleno de frutas repartidas por dentro.'
        }
    },
    {
        id: 'rutherford',
        anio: '1911',
        cientifico: 'Ernest Rutherford',
        titulo: 'El Corazón Secreto',
        resumen: 'El átomo está casi vacío por dentro: tiene un corazón muy pequeño y duro en el centro (el núcleo) con electrones girando alrededor.',
        detalleModal: {
            nombre: 'Núcleo de Rutherford (1911)',
            tamano: 1.5,
            descripcion: 'Ernest Rutherford lanzó rayos invisibles contra una lámina de oro muy delgada. Casi todos pasaron de largo, pero algunos rebotaron. Así descubrió que casi todo el peso del átomo está en un núcleo diminuto en el centro.',
            datoCurioso: 'Si un átomo fuera del tamaño de una cancha de fútbol, su núcleo sería apenas del tamaño de una canica puesta en el centro.'
        }
    },
    {
        id: 'bohr',
        anio: '1913',
        cientifico: 'Niels Bohr',
        titulo: 'Pistas de Carreras',
        resumen: 'Los electrones no giran por cualquier lado: viajan en caminos circulares ordenados llamados capas o niveles de energía.',
        detalleModal: {
            nombre: 'Capas de Bohr (1913)',
            tamano: 1.6,
            descripcion: 'Niels Bohr descubrió que los electrones giran en pistas circulares fijas alrededor del núcleo, como planetas alrededor del Sol. En este ejemplo del Sodio ves 3 capas: 2 electrones en la primera, 8 en la segunda y 1 en la última.',
            datoCurioso: 'Cuando un electrón salta de una pista a otra, libera un destello de luz. ¡Así se producen los colores de los fuegos artificiales!'
        }
    },
    {
        id: 'schrodinger',
        anio: '1926',
        cientifico: 'Erwin Schrödinger',
        titulo: 'La Nube Mágica',
        resumen: 'Los electrones se mueven tan rápido que no siguen una línea fija; forman una nube tridimensional alrededor del núcleo.',
        detalleModal: {
            nombre: 'Nube Cuántica (1926)',
            tamano: 4.8,
            descripcion: 'Erwin Schrödinger descubrió que los electrones son tan veloces y diminutos que no podemos dibujarles un camino exacto. En cambio, forman nubes de distintas formas (esferas y lóbulos) donde es más probable encontrarlos.',
            datoCurioso: '¡Este es el modelo que usan los científicos hoy en día! Además, aquí el núcleo ya tiene tanto protones como neutrones.'
        }
    }
];