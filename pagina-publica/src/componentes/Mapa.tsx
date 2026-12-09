import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CENTRO } from '../datos/sitio';

/* Mapa del pie de página (Leaflet + OpenStreetMap), con el marcador del centro,
   un cartel con los datos y el botón "Cómo llegar".
   Para cambiar la ubicación: CENTRO.mapa en datos/sitio.ts. */
const urlComoLlegar = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CENTRO.mapa.direccion)}`;
const botonComoLlegar = `<a class="mapa-boton" href="${urlComoLlegar}" target="_blank" rel="noopener"><i class="bi bi-sign-turn-right-fill"></i> Cómo llegar</a>`;

export default function Mapa() {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elemento = contenedor.current;
    if (!elemento) return undefined;
    const mapa = L.map(elemento, {
      center: CENTRO.mapa.coordenadas,
      zoom: CENTRO.mapa.zoom,
      scrollWheelZoom: false,        // no atrapa la rueda del mouse al bajar por la página
      dragging: !L.Browser.mobile,   // en celulares se puede seguir bajando por la página
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(mapa);

    const icono = L.divIcon({
      className: 'mapa-marcador',
      html: '<div class="mapa-pin"><img src="logoNUEVO.png" alt=""></div>',
      iconSize: [46, 56], iconAnchor: [23, 56], popupAnchor: [0, -52], tooltipAnchor: [0, 6],
    });

    L.marker(CENTRO.mapa.coordenadas, { icon: icono, title: CENTRO.nombre })
      .addTo(mapa)
      .bindTooltip(CENTRO.nombre, { permanent: true, direction: 'bottom', className: 'mapa-etiqueta' })
      .bindPopup(`
        <div class="mapa-cartel">
          <strong>${CENTRO.nombre}</strong>
          <span><i class="bi bi-geo-alt-fill"></i> ${CENTRO.mapa.direccion}</span>
          <a href="tel:${CENTRO.telefonoLink}"><i class="bi bi-telephone-fill"></i> ${CENTRO.telefono}</a>
          ${botonComoLlegar}
        </div>`);

    // Botón fijo "Cómo llegar" en la esquina (se oculta con el cartel abierto)
    const control = new L.Control({ position: 'topright' });
    control.onAdd = () => {
      const div = L.DomUtil.create('div');
      div.innerHTML = botonComoLlegar;
      L.DomEvent.disableClickPropagation(div);
      return div;
    };
    control.addTo(mapa);
    mapa.on('popupopen', () => elemento.classList.add('cartel-abierto'));
    mapa.on('popupclose', () => elemento.classList.remove('cartel-abierto'));

    // La rueda del mouse solo hace zoom después de hacer clic en el mapa
    mapa.on('click', () => mapa.scrollWheelZoom.enable());
    elemento.addEventListener('mouseleave', () => mapa.scrollWheelZoom.disable());

    return () => { mapa.remove(); };
  }, []);

  return <div ref={contenedor} role="region" aria-label="Mapa de ubicación del Centro Médico Palacio" className="relative z-0 h-[250px] w-full overflow-hidden rounded-[10px] bg-[#1a2a44]" />;
}
