import { useEffect, useRef, useState } from 'react';

// Devuelve [ref, visto]: "visto" pasa a true la primera vez que el elemento entra en pantalla
export function useAlVerse({ threshold = 0.15, rootMargin = '0px 0px -50px 0px' } = {}) {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) {
        setVisto(true);
        observador.disconnect();
      }
    }, { threshold, rootMargin });
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [threshold, rootMargin]);

  return [ref, visto];
}

// Hace aparecer su contenido (de abajo hacia arriba) cuando entra en pantalla.
// "retraso" en segundos, para que las tarjetas aparezcan una tras otra.
export default function Revelar({ as: Etiqueta = 'div', retraso = 0, className = '', children, ...resto }) {
  const [ref, visto] = useAlVerse();
  return (
    <Etiqueta
      ref={ref}
      style={{ transitionDelay: `${retraso}s` }}
      className={`transition-[opacity,transform] duration-800 ease-out ${visto ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className}`}
      {...resto}
    >
      {children}
    </Etiqueta>
  );
}
